import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Link } from "react-router-dom";
import { Flame, ArrowRight, Sparkles } from "lucide-react";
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

  if (isLoading) {
    return (
      <section className="py-6">
        <div className="flex items-center gap-2 mb-4">
          <Skeleton className="h-6 w-6 rounded-full" />
          <Skeleton className="h-6 w-40" />
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="space-y-2">
              <Skeleton className="aspect-square w-full rounded-xl" />
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-4 w-1/2" />
            </div>
          ))}
        </div>
      </section>
    );
  }

  if (products.length === 0) {
    return null;
  }

  const navigate = useNavigate();

  return (
    <section className="space-y-4">
      {/* Section Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2.5 sm:p-3 bg-gradient-to-br from-destructive/20 to-orange-500/20 rounded-xl shadow-sm">
            <Flame className="h-5 w-5 sm:h-6 sm:w-6 text-destructive" />
          </div>
          <div>
            <h2 className="text-base sm:text-xl font-bold flex items-center gap-1.5">
              Ofertas do Dia
              <Sparkles className="h-4 w-4 sm:h-5 sm:w-5 text-yellow-500" />
            </h2>
            <p className="text-xs sm:text-sm text-muted-foreground">
              Os melhores descontos
            </p>
          </div>
        </div>
        <Button 
          variant="ghost" 
          size="sm" 
          className="text-primary gap-1"
          onClick={() => navigate(`/${citySlug}/promocoes`)}
        >
          Ver mais
          <ArrowRight className="h-4 w-4" />
        </Button>
      </div>

      {/* Products Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4 lg:gap-5">
        {products.map((product) => (
          <MarketplaceProductCard
            key={product.id}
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
        ))}
      </div>
    </section>
  );
}
