import { useState, useMemo, useEffect } from "react";
import { useParams, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { SEOHead } from "@/components/SEOHead";
import { EmptyState } from "@/components/ui/empty-state";
import { Package, StoreIcon } from "lucide-react";
import { StoreLayout } from "@/components/store/StoreLayout";
import { BannerCarousel } from "@/components/store/BannerCarousel";
import TrustSeals from "@/components/store/TrustSeals";
import FeaturedProducts from "@/components/store/FeaturedProducts";
import ProductGrid from "@/components/store/ProductGrid";
import { ProductDetailsDialog } from "@/components/store/ProductDetailsDialog";
import { LoadingProductCard } from "@/components/ui/loading-skeleton";
import { Card, CardContent } from "@/components/ui/card";

const Store = () => {
  const { slug } = useParams();
  const [searchParams] = useSearchParams();
  
  // UI States
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedProduct, setSelectedProduct] = useState<any>(null);
  
  // Filter States
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [genderFilters, setGenderFilters] = useState<string[]>([]);

  // Read category from URL on mount
  useEffect(() => {
    const categoryFromUrl = searchParams.get("category");
    if (categoryFromUrl) {
      setSelectedCategory(categoryFromUrl);
    }
  }, [searchParams]);

  // Fetch store data - owner can always see their store
  const { data: store, isLoading: isLoadingStore } = useQuery({
    queryKey: ["store", slug],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("stores")
        .select("*")
        .eq("slug", slug)
        .single();
      if (error) throw error;
      return data;
    },
  });

  // Validation patterns for tracking IDs (security: prevent XSS injection)
  const isValidGtmId = (id: string) => /^GTM-[A-Z0-9]+$/.test(id);
  const isValidPixelId = (id: string) => /^\d+$/.test(id);

  // Load GTM and Facebook Pixel
  useEffect(() => {
    if (!store) return;

    // Google Tag Manager - only load if ID matches expected format
    if (store.google_tag_manager_id && isValidGtmId(store.google_tag_manager_id)) {
      const script = document.createElement('script');
      script.innerHTML = `
        (function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
        new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
        j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
        'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
        })(window,document,'script','dataLayer','${store.google_tag_manager_id}');
      `;
      document.head.appendChild(script);
    }

    // Facebook Pixel - only load if ID is numeric
    if (store.facebook_pixel_id && isValidPixelId(store.facebook_pixel_id)) {
      const script = document.createElement('script');
      script.innerHTML = `
        !function(f,b,e,v,n,t,s)
        {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
        n.callMethod.apply(n,arguments):n.queue.push(arguments)};
        if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
        n.queue=[];t=b.createElement(e);t.async=!0;
        t.src=v;s=b.getElementsByTagName(e)[0];
        s.parentNode.insertBefore(t,s)}(window, document,'script',
        'https://connect.facebook.net/en_US/fbevents.js');
        fbq('init', '${store.facebook_pixel_id}');
        fbq('track', 'PageView');
      `;
      document.head.appendChild(script);
    }
  }, [store]);

  // Fetch products
  const { data: products, isLoading: isLoadingProducts } = useQuery({
    queryKey: ["store-products", store?.id],
    enabled: !!store?.id && !store?.is_blocked,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("products")
        .select("*, product_images(*), product_categories(*)")
        .eq("store_id", store!.id)
        .eq("is_active", true)
        .not("current_price", "is", null)
        .gte("current_price", 0)
        .order("created_at", { ascending: false });
      if (error) throw error;
      
      // Validação adicional no client
      const validProducts = (data || []).filter(p => {
        const isValid = typeof p.current_price === 'number' && !isNaN(p.current_price);
        if (!isValid) {
          console.warn('Produto inválido filtrado:', p.id, p.name);
        }
        return isValid;
      });
      
      return validProducts;
    },
  });

  // Fetch categories with hierarchy
  const { data: categories } = useQuery({
    queryKey: ["store-categories", store?.id],
    enabled: !!store?.id && !store?.is_blocked,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("product_categories")
        .select("id, name, order_position, parent_category_id, level")
        .eq("store_id", store!.id)
        .order("level")
        .order("order_position", { ascending: true });
      
      if (error) throw error;
      
      // Build hierarchy tree
      const categoryMap = new Map();
      const rootCategories: any[] = [];
      
      data?.forEach(cat => {
        categoryMap.set(cat.id, { ...cat, subcategories: [] });
      });
      
      data?.forEach(cat => {
        if (cat.parent_category_id) {
          const parent = categoryMap.get(cat.parent_category_id);
          if (parent) {
            parent.subcategories.push(categoryMap.get(cat.id));
          }
        } else {
          rootCategories.push(categoryMap.get(cat.id));
        }
      });
      
      return { flat: data || [], tree: rootCategories, map: categoryMap };
    },
  });

  // Helper function to check if a category is a subcategory of another
  const isSubcategoryOf = (categoryId: string, parentId: string, map: Map<string, any>): boolean => {
    let current = map.get(categoryId);
    while (current?.parent_category_id) {
      if (current.parent_category_id === parentId) return true;
      current = map.get(current.parent_category_id);
    }
    return false;
  };

  // Filter products
  const filteredProducts = useMemo(() => {
    let filtered = products || [];

    // Search filter
    if (searchQuery) {
      filtered = filtered.filter((p) =>
        p.name.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    // Category filter (includes subcategories)
    if (selectedCategory && categories?.map) {
      filtered = filtered.filter((p) => {
        if (!p.category_id) return false;
        // Check if product's category is the selected category OR a subcategory of it
        return p.category_id === selectedCategory || 
               isSubcategoryOf(p.category_id, selectedCategory, categories.map);
      });
    }

    // Gender filter
    if (genderFilters.length > 0 && store?.enable_gender_filter) {
      filtered = filtered.filter((p) => genderFilters.includes(p.gender));
    }

    return filtered;
  }, [products, searchQuery, selectedCategory, genderFilters, store?.enable_gender_filter, categories]);

  // Separate featured and regular products
  const featuredProducts = filteredProducts.filter((p) => p.is_featured);
  const regularProducts = filteredProducts.filter((p) => !p.is_featured);

  const handleToggleGender = (gender: string) => {
    setGenderFilters((prev) =>
      prev.includes(gender)
        ? prev.filter((g) => g !== gender)
        : [...prev, gender]
    );
  };

  const hasFilters = searchQuery || selectedCategory || genderFilters.length > 0;

  // Show blocked store message
  if (store?.is_blocked) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50/50 p-4">
        <SEOHead
          title="Loja Indisponível"
          description="Esta loja está temporariamente indisponível."
        />
        <Card className="max-w-md w-full">
          <CardContent className="text-center py-12">
            <div className="mx-auto w-16 h-16 rounded-full bg-muted flex items-center justify-center mb-4">
              <StoreIcon className="w-8 h-8 text-muted-foreground" />
            </div>
            <h2 className="text-xl font-bold mb-2">Loja Temporariamente Indisponível</h2>
            <p className="text-muted-foreground">
              Esta loja está temporariamente fora do ar. Por favor, tente novamente mais tarde.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <StoreLayout
      store={store}
      categories={categories?.tree || []}
      selectedCategory={selectedCategory}
      onSelectCategory={setSelectedCategory}
      genderFilters={genderFilters}
      onToggleGender={handleToggleGender}
    >
      <SEOHead
        title={store?.name || "Loja"}
        description={`Confira os produtos de ${store?.name || "nossa loja"}. Compre online com entrega rápida e segura.`}
        image={store?.logo_url}
        type="website"
      />

      {/* Banner em largura total */}
      {store?.id && (
        <div className="w-full px-3 sm:px-4 lg:px-8 pt-4 sm:pt-6 lg:pt-8">
          <BannerCarousel storeId={store.id} />
        </div>
      )}

      <main className="container-mobile max-w-7xl mx-auto px-3 sm:px-4 lg:px-8 py-4 sm:py-6 lg:py-8">
        <TrustSeals store={store} />

        {isLoadingProducts ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4 lg:gap-6">
            {Array.from({ length: 8 }).map((_, i) => (
              <LoadingProductCard key={i} />
            ))}
          </div>
        ) : filteredProducts.length > 0 ? (
          <>
            <FeaturedProducts
              products={featuredProducts}
              store={store}
              onProductClick={setSelectedProduct}
            />

            <ProductGrid
              products={regularProducts}
              store={store}
              showTitle={featuredProducts.length > 0}
              onProductClick={setSelectedProduct}
            />
          </>
        ) : (
          <EmptyState
            icon={Package}
            title="Nenhum produto encontrado"
            description={
              hasFilters
                ? "Tente ajustar sua busca ou filtros para encontrar produtos."
                : "Esta loja ainda não possui produtos cadastrados."
            }
          />
        )}
      </main>

      <ProductDetailsDialog
        product={selectedProduct}
        open={!!selectedProduct}
        onOpenChange={(open) => !open && setSelectedProduct(null)}
      />
    </StoreLayout>
  );
};

export default Store;