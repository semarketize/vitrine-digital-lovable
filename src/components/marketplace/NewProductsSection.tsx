import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { MarketplaceProductCard } from "./MarketplaceProductCard";
import { Skeleton } from "@/components/ui/skeleton";
import { Sparkles } from "lucide-react";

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
      const formattedProducts = data.map((p: any) => ({
        id: p.id,
        name: p.name,
        current_price: p.current_price,
        original_price: p.original_price,
        discount_active: p.discount_active,
        store: p.store,
        images: p.images || [],
      }));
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
    <section>
      <div className="flex items-center gap-2 mb-4">
        <div className="p-2 bg-blue-100 dark:bg-blue-900/30 rounded-full">
          <Sparkles className="h-4 w-4 text-blue-600 dark:text-blue-400" />
        </div>
        <div>
          <h2 className="text-lg font-bold">Novidades</h2>
          <p className="text-xs text-muted-foreground">Produtos recém-adicionados</p>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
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
