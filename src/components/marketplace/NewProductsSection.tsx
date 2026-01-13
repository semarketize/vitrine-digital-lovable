import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { MarketplaceProductCard } from "./MarketplaceProductCard";
import { Skeleton } from "@/components/ui/skeleton";
import { Sparkles } from "lucide-react";
import { sortProductImages } from "@/lib/productUtils";
import { QueryErrorState } from "./shared/QueryErrorState";
import { SectionHeader } from "./shared/SectionHeader";

interface Product {
  id: string;
  name: string;
  current_price: number;
  original_price: number | null;
  discount_active: boolean;
  store: {
    slug: string;
    name: string;
    city: string;
  };
  images: { image_url: string }[];
}

interface NewProductsSectionProps {
  cityName: string;
  citySlug: string;
  maxItems?: number;
}

export function NewProductsSection({ cityName, citySlug, maxItems = 8 }: NewProductsSectionProps) {
  const [products, setProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    loadNewProducts();
  }, [cityName]);

  async function loadNewProducts() {
    setIsLoading(true);
    setHasError(false);
    
    try {
      // First get stores with published profiles
      const { data: storesData } = await supabase
        .from("stores")
        .select(`
          id,
          marketplace_business_profiles(is_published)
        `)
        .eq("city", cityName)
        .eq("is_marketplace_visible", true)
        .or("is_blocked.is.null,is_blocked.eq.false");

      // Filter: include ONLY stores with published marketplace profiles
      const visibleStoreIds = (storesData || [])
        .filter((s: any) => {
          const profile = s.marketplace_business_profiles;
          // marketplace_business_profiles é um array (relacionamento não one-to-one)
          return Array.isArray(profile) && profile.length > 0 && profile[0].is_published === true;
        })
        .map((s: any) => s.id);

      if (visibleStoreIds.length === 0) {
        setProducts([]);
        setIsLoading(false);
        return;
      }

      // Get products from last 30 days
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

      const { data, error } = await supabase
        .from("products")
        .select(`
          id,
          name,
          current_price,
          original_price,
          discount_active,
          created_at,
          store:stores!inner(slug, name, city),
          images:product_images(image_url)
        `)
        .eq("is_active", true)
        .in("store_id", visibleStoreIds)
        .gte("created_at", thirtyDaysAgo.toISOString())
        .order("created_at", { ascending: false })
        .limit(maxItems);

      if (error) {
        console.error("Error loading new products:", error);
        setHasError(true);
        return;
      }

      const formattedProducts = (data || []).map((p: any) => {
        const sortedImages = sortProductImages(p.images || []);
        return {
          id: p.id,
          name: p.name,
          current_price: p.current_price,
          original_price: p.original_price,
          discount_active: p.discount_active,
          store: p.store,
          images: sortedImages,
        };
      });
      setProducts(formattedProducts);
    } catch (err) {
      console.error("Error loading new products:", err);
      setHasError(true);
    } finally {
      setIsLoading(false);
    }
  }

  if (isLoading) {
    return (
      <section>
        <div className="flex items-center gap-2 mb-4">
          <Skeleton className="h-8 w-8 rounded-full" />
          <Skeleton className="h-6 w-32" />
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="aspect-square rounded-xl" />
          ))}
        </div>
      </section>
    );
  }

  if (hasError) {
    return (
      <section className="py-4 sm:py-6">
        <SectionHeader
          icon={Sparkles}
          iconBgColor="from-blue-100 to-indigo-100 dark:from-blue-900/30 dark:to-indigo-900/30"
          iconColor="text-blue-600 dark:text-blue-400"
          title="Novidades"
          subtitle="Produtos recém-adicionados"
        />
        <QueryErrorState
          variant="minimal"
          title="Erro ao carregar novidades"
          onRetry={loadNewProducts}
          className="mt-4"
        />
      </section>
    );
  }

  if (products.length === 0) {
    return null;
  }

  return (
    <section className="py-4 sm:py-6">
      <div className="mb-4 sm:mb-6">
        <SectionHeader
          icon={Sparkles}
          iconBgColor="from-blue-100 to-indigo-100 dark:from-blue-900/30 dark:to-indigo-900/30"
          iconColor="text-blue-600 dark:text-blue-400"
          title="Novidades"
          subtitle="Produtos recém-adicionados"
        />
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4 lg:gap-5">
        {products.map((product) => (
          <MarketplaceProductCard
            key={product.id}
            productId={product.id}
            productName={product.name}
            currentPrice={product.current_price}
            originalPrice={product.original_price ?? undefined}
            discountActive={product.discount_active}
            productImage={product.images[0]?.image_url}
            storeSlug={product.store.slug}
            storeName={product.store.name}
            citySlug={citySlug}
            isNew
          />
        ))}
      </div>
    </section>
  );
}
