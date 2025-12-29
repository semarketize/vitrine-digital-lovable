import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { EmptyState } from "@/components/ui/empty-state";
import { Package } from "lucide-react";
import { BannerCarousel } from "@/components/store/BannerCarousel";
import TrustSeals from "@/components/store/TrustSeals";
import FeaturedProducts from "@/components/store/FeaturedProducts";
import ProductGrid from "@/components/store/ProductGrid";
import { ProductDetailsDialog } from "@/components/store/ProductDetailsDialog";
import { LoadingProductCard } from "@/components/ui/loading-skeleton";
import { StoreHeader } from "@/components/store/StoreHeader";

interface StorePreviewContentProps {
  storeId: string;
  store: any;
}

export function StorePreviewContent({ storeId, store }: StorePreviewContentProps) {
  const [selectedProduct, setSelectedProduct] = useState<any>(null);
  const [searchQuery, setSearchQuery] = useState("");

  // Fetch products
  const { data: products, isLoading: isLoadingProducts } = useQuery({
    queryKey: ["preview-store-products", storeId],
    enabled: !!storeId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("products")
        .select("*, product_images(*), product_categories(*), product_category_relations(category_id)")
        .eq("store_id", storeId)
        .eq("is_active", true)
        .not("current_price", "is", null)
        .gte("current_price", 0)
        .order("created_at", { ascending: false });
      if (error) throw error;
      
      const validProducts = (data || []).filter(p => {
        return typeof p.current_price === 'number' && !isNaN(p.current_price);
      });
      
      return validProducts;
    },
  });

  // Fetch categories
  const { data: categories } = useQuery({
    queryKey: ["preview-store-categories", storeId],
    enabled: !!storeId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("product_categories")
        .select("id, name, order_position, parent_category_id, level")
        .eq("store_id", storeId)
        .order("level")
        .order("order_position", { ascending: true });
      
      if (error) throw error;
      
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

  const featuredProducts = useMemo(() => {
    return (products || []).filter((p) => p.is_featured);
  }, [products]);

  const regularProducts = useMemo(() => {
    return (products || []).filter((p) => !p.is_featured);
  }, [products]);

  return (
    <div className="min-h-full bg-background">
      {/* Store Header */}
      <StoreHeader 
        store={store} 
        cartCount={0}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onMenuClick={() => {}}
        onCartClick={() => {}}
        onSearchClick={() => {}}
      />

      {/* Banner */}
      {storeId && (
        <div className="w-full px-3 sm:px-4 lg:px-8 pt-4 sm:pt-6 lg:pt-8">
          <BannerCarousel storeId={storeId} />
        </div>
      )}

      <main className="max-w-7xl mx-auto px-3 sm:px-4 lg:px-8 py-4 sm:py-6 lg:py-8">
        <TrustSeals store={store} />

        {isLoadingProducts ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4 lg:gap-6">
            {Array.from({ length: 8 }).map((_, i) => (
              <LoadingProductCard key={i} />
            ))}
          </div>
        ) : (products || []).length > 0 ? (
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
            title="Nenhum produto cadastrado"
            description="Adicione produtos à sua loja para visualizá-los aqui."
          />
        )}
      </main>

      <ProductDetailsDialog
        product={selectedProduct}
        open={!!selectedProduct}
        onOpenChange={(open) => !open && setSelectedProduct(null)}
      />
    </div>
  );
}
