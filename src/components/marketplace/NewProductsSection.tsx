import { useEffect, useState, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { MarketplaceProductCard } from "./MarketplaceProductCard";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Sparkles, ChevronLeft, ChevronRight } from "lucide-react";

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
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    loadNewProducts();
  }, [cityName]);

  async function loadNewProducts() {
    setIsLoading(true);
    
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

  const scroll = (direction: "left" | "right") => {
    if (scrollRef.current) {
      const scrollAmount = 280;
      scrollRef.current.scrollBy({
        left: direction === "left" ? -scrollAmount : scrollAmount,
        behavior: "smooth",
      });
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <Skeleton className="h-10 w-10 rounded-xl" />
          <div className="space-y-1">
            <Skeleton className="h-5 w-32" />
            <Skeleton className="h-3 w-24" />
          </div>
        </div>
        <div className="flex gap-3 overflow-hidden">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="min-w-[160px] space-y-2">
              <Skeleton className="aspect-square w-full rounded-xl" />
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-5 w-1/2" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (products.length === 0) {
    return null;
  }

  return (
    <div className="space-y-4">
      {/* Section Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2 sm:p-2.5 bg-gradient-to-br from-blue-100 to-indigo-100 dark:from-blue-900/30 dark:to-indigo-900/30 rounded-xl">
            <Sparkles className="h-4 w-4 sm:h-5 sm:w-5 text-blue-600 dark:text-blue-400" />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-bold">Recém-Adicionados</h2>
            <p className="text-xs sm:text-sm text-muted-foreground">Novos produtos das lojas</p>
          </div>
        </div>
        
        {/* Scroll buttons - Desktop */}
        <div className="hidden sm:flex items-center gap-1">
          <Button
            variant="outline"
            size="icon"
            className="h-8 w-8 rounded-full"
            onClick={() => scroll("left")}
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button
            variant="outline"
            size="icon"
            className="h-8 w-8 rounded-full"
            onClick={() => scroll("right")}
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Products Carousel */}
      <div className="relative group">
        <div
          ref={scrollRef}
          className="flex gap-3 overflow-x-auto scrollbar-hide pb-2 -mx-1 px-1"
          style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
        >
          {products.map((product) => (
            <div key={product.id} className="min-w-[150px] sm:min-w-[180px] max-w-[180px] flex-shrink-0">
              <MarketplaceProductCard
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
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
