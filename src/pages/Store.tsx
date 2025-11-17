import { useState, useMemo, useEffect } from "react";
import { useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { SEOHead } from "@/components/SEOHead";
import { EmptyState } from "@/components/ui/empty-state";
import { Package } from "lucide-react";
import { StoreHeader } from "@/components/store/StoreHeader";
import { CategorySidebar } from "@/components/store/CategorySidebar";
import { SearchModal } from "@/components/store/SearchModal";
import { BannerCarousel } from "@/components/store/BannerCarousel";
import TrustSeals from "@/components/store/TrustSeals";
import FeaturedProducts from "@/components/store/FeaturedProducts";
import ProductGrid from "@/components/store/ProductGrid";
import WhatsAppButton from "@/components/store/WhatsAppButton";
import { ProductDetailsDialog } from "@/components/store/ProductDetailsDialog";
import { CartSidebar } from "@/components/store/CartSidebar";
import { OrderSuccessModal } from "@/components/store/OrderSuccessModal";
import { toast } from "sonner";
import { LoadingProductCard } from "@/components/ui/loading-skeleton";

const Store = () => {
  const { slug } = useParams();
  
  // UI States
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedProduct, setSelectedProduct] = useState<any>(null);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isSearchModalOpen, setIsSearchModalOpen] = useState(false);
  const [isOrderSuccessOpen, setIsOrderSuccessOpen] = useState(false);
  
  // Filter States
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [genderFilters, setGenderFilters] = useState<string[]>([]);
  
  // Cart and Order States
  const [cartItems, setCartItems] = useState<any[]>([]);
  const [orderData, setOrderData] = useState<any>(null);

  // Fetch store data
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

  // Load GTM and Facebook Pixel
  useEffect(() => {
    if (!store) return;

    // Google Tag Manager
    if (store.google_tag_manager_id) {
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

    // Facebook Pixel
    if (store.facebook_pixel_id) {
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
    enabled: !!store?.id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("products")
        .select("*, product_images(*), product_categories(*)")
        .eq("store_id", store!.id)
        .eq("is_active", true)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  // Fetch categories with hierarchy
  const { data: categories } = useQuery({
    queryKey: ["store-categories", store?.id],
    enabled: !!store?.id,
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

  // Cart handlers
  const handleAddToCart = (product: any, quantity: number) => {
    const existing = cartItems.find((item) => item.product.id === product.id);
    if (existing) {
      setCartItems(
        cartItems.map((item) =>
          item.product.id === product.id
            ? { ...item, quantity: item.quantity + quantity }
            : item
        )
      );
    } else {
      setCartItems([...cartItems, { product, quantity }]);
    }
    toast.success("Produto adicionado ao carrinho!", {
      position: "bottom-left",
      duration: 2000,
    });
    setSelectedProduct(null);
    setIsCartOpen(true);
  };

  const handleToggleGender = (gender: string) => {
    setGenderFilters((prev) =>
      prev.includes(gender)
        ? prev.filter((g) => g !== gender)
        : [...prev, gender]
    );
  };

  const cartCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);

  const hasFilters = searchQuery || selectedCategory || genderFilters.length > 0;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/30 to-indigo-50/20">
      <SEOHead
        title={store?.name || "Loja"}
        description={`Confira os produtos de ${store?.name || "nossa loja"}. Compre online com entrega rápida e segura.`}
        image={store?.logo_url}
        type="website"
      />

      <StoreHeader
        store={store}
        cartCount={cartCount}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onMenuClick={() => setIsSidebarOpen(true)}
        onCartClick={() => setIsCartOpen(true)}
        onSearchClick={() => setIsSearchModalOpen(true)}
      />

      <CategorySidebar
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
        store={store}
        categories={categories?.tree || []}
        selectedCategory={selectedCategory}
        onSelectCategory={setSelectedCategory}
        genderFilters={genderFilters}
        onToggleGender={handleToggleGender}
      />

      <SearchModal
        isOpen={isSearchModalOpen}
        onClose={() => setIsSearchModalOpen(false)}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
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
              onAddToCart={handleAddToCart}
            />

            <ProductGrid
              products={regularProducts}
              store={store}
              showTitle={featuredProducts.length > 0}
              onProductClick={setSelectedProduct}
              onAddToCart={handleAddToCart}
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

      <WhatsAppButton storeWhatsapp={store?.whatsapp} storeName={store?.name} />

      <ProductDetailsDialog
        product={selectedProduct}
        open={!!selectedProduct}
        onOpenChange={(open) => !open && setSelectedProduct(null)}
        onAddToCart={handleAddToCart}
      />

      <CartSidebar
        open={isCartOpen}
        onOpenChange={setIsCartOpen}
        items={cartItems}
        storeId={store?.id}
        storeSlug={slug}
        onUpdateQuantity={(id, q) =>
          setCartItems(cartItems.map((i) => (i.product.id === id ? { ...i, quantity: q } : i)))
        }
        onRemoveItem={(id) => setCartItems(cartItems.filter((i) => i.product.id !== id))}
        onCheckout={async (data) => {
          setOrderData(data);
          setCartItems([]);
          setIsCartOpen(false);
          setIsOrderSuccessOpen(true);
        }}
        storeWhatsapp={store?.whatsapp}
      />

      <OrderSuccessModal
        open={isOrderSuccessOpen}
        onClose={() => setIsOrderSuccessOpen(false)}
        orderData={orderData}
        store={store}
      />
    </div>
  );
};

export default Store;
