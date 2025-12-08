import { useEffect, useState, useRef } from "react";
import { Link } from "react-router-dom";
import { Flame, ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { MarketplaceProductCard } from "./MarketplaceProductCard";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

interface PromoProduct {
  id: string;
  name: string;
  current_price: number;
  original_price: number | null;
  discount_active: boolean | null;
  image_url: string | null;
  category_name: string | null;
  store_id: string;
  store_name: string;
  store_slug: string;
  store_logo: string | null;
}

interface PromoSectionProps {
  cityName: string;
  citySlug: string;
  maxItems?: number;
}

export function PromoSection({ cityName, citySlug, maxItems = 8 }: PromoSectionProps) {
  const [products, setProducts] = useState<PromoProduct[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    loadPromoProducts();
  }, [cityName]);

  async function loadPromoProducts() {
    setIsLoading(true);

    const { data, error } = await supabase
      .from("products")
      .select(`
        id,
        name,
        current_price,
        original_price,
        discount_active,
        product_images (image_url, order_position),
        product_categories (name),
        stores!inner (
          id,
          name,
          slug,
          logo_url,
          city
        )
      `)
      .eq("is_active", true)
      .eq("discount_active", true)
      .eq("stores.city", cityName)
      .not("original_price", "is", null)
      .order("created_at", { ascending: false })
      .limit(maxItems);

    if (error) {
      console.error("Error loading promo products:", error);
      setIsLoading(false);
      return;
    }

    const formattedProducts: PromoProduct[] = (data || []).map((p: any) => ({
      id: p.id,
      name: p.name,
      current_price: p.current_price,
      original_price: p.original_price,
      discount_active: p.discount_active,
      image_url: p.product_images?.[0]?.image_url || null,
      category_name: p.product_categories?.name || null,
      store_id: p.stores.id,
      store_name: p.stores.name,
      store_slug: p.stores.slug,
      store_logo: p.stores.logo_url,
    }));

    setProducts(formattedProducts);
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
          <div className="p-2 sm:p-2.5 bg-gradient-to-br from-destructive/20 to-orange-500/20 rounded-xl">
            <Flame className="h-4 w-4 sm:h-5 sm:w-5 text-destructive" />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-bold flex items-center gap-1.5">
              Ofertas Imperdíveis
            </h2>
            <p className="text-xs sm:text-sm text-muted-foreground">
              Descontos especiais em {cityName}
            </p>
          </div>
        </div>
        
        <div className="flex items-center gap-2">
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
          
          <Link to={`/${citySlug}/promocoes`}>
            <Button variant="ghost" size="sm" className="text-primary hover:text-primary rounded-full px-3 gap-1">
              Ver todas
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </Link>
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
                productImage={product.image_url || undefined}
                currentPrice={product.current_price}
                originalPrice={product.original_price || undefined}
                discountActive={product.discount_active || false}
                storeName={product.store_name}
                storeSlug={product.store_slug}
                storeLogo={product.store_logo || undefined}
                citySlug={citySlug}
                categoryName={product.category_name || undefined}
              />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
