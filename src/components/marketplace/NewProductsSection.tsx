import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { MarketplaceProductCard } from "./MarketplaceProductCard";
import { Skeleton } from "@/components/ui/skeleton";
import { Sparkles } from "lucide-react";
import { sortProductImages } from "@/lib/productUtils";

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

  useEffect(() => {
    loadNewProducts();
  }, [cityName]);

  async function loadNewProducts() {
    setIsLoading(true);
    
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
      .eq("stores.city", cityName)
      .gte("created_at", thirtyDaysAgo.toISOString())
      .order("created_at", { ascending: false })
      .limit(maxItems);

    if (!error && data) {
      const formattedProducts = data.map((p: any) => {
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
    }

    setIsLoading(false);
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

  if (products.length === 0) {
    return null;
  }

  return (
    <section className="py-4 sm:py-6">
      <div className="flex items-center gap-3 mb-4 sm:mb-6">
        <div className="p-2.5 sm:p-3 bg-gradient-to-br from-blue-100 to-indigo-100 dark:from-blue-900/30 dark:to-indigo-900/30 rounded-xl shadow-sm">
          <Sparkles className="h-5 w-5 sm:h-6 sm:w-6 text-blue-600 dark:text-blue-400" />
        </div>
        <div>
          <h2 className="text-base sm:text-xl font-bold">Novidades</h2>
          <p className="text-xs sm:text-sm text-muted-foreground">Produtos recém-adicionados</p>
        </div>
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
