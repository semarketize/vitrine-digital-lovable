import { useEffect, useState } from "react";
import { useParams, Navigate, Link } from "react-router-dom";
import { Flame, ArrowLeft, SlidersHorizontal } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { SEOHead } from "@/components/SEOHead";
import { MarketplaceHeader } from "@/components/marketplace/MarketplaceHeader";
import { MarketplaceProductCard } from "@/components/marketplace/MarketplaceProductCard";
import { PageBanner } from "@/components/marketplace/PageBanner";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useMarketplace } from "@/contexts/MarketplaceContext";
import { MarketplaceFooter } from "@/components/marketplace/MarketplaceFooter";
import { BottomNavigation } from "@/components/marketplace/BottomNavigation";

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
  discount_percent: number;
}

interface City {
  id: string;
  name: string;
  slug: string;
}

type SortOption = "newest" | "discount" | "price_asc" | "price_desc";

export default function MarketplacePromotions() {
  const { city: citySlug } = useParams<{ city: string }>();
  const { updateSelectedCity } = useMarketplace();
  const [city, setCity] = useState<City | null>(null);
  const [products, setProducts] = useState<PromoProduct[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [sortBy, setSortBy] = useState<SortOption>("discount");

  useEffect(() => {
    if (citySlug) {
      loadCityAndProducts(citySlug);
    }
  }, [citySlug]);

  async function loadCityAndProducts(slug: string) {
    setIsLoading(true);

    // Load city info
    const { data: cityData, error: cityError } = await supabase
      .from("marketplace_cities")
      .select("id, name, slug")
      .eq("slug", slug)
      .eq("is_active", true)
      .gt("stores_count", 0)
      .maybeSingle();

    if (cityError || !cityData) {
      setNotFound(true);
      setIsLoading(false);
      return;
    }

    setCity(cityData);
    updateSelectedCity(cityData.name, cityData.slug);

    // First get stores with published profiles
    const { data: storesData } = await supabase
      .from("stores")
      .select(`
        id,
        marketplace_business_profiles(is_published)
      `)
      .eq("city", cityData.name)
      .eq("is_marketplace_visible", true)
      .or("is_blocked.is.null,is_blocked.eq.false");

    // Filter: include ONLY stores with published marketplace profiles
    const visibleStoreIds = (storesData || [])
      .filter((s: any) => {
        const profile = s.marketplace_business_profiles;
        // Handle profile as array (Supabase returns array for to-many relationships)
        const profileArray = Array.isArray(profile) ? profile : (profile ? [profile] : []);
        return profileArray.length > 0 && profileArray[0]?.is_published === true;
      })
      .map((s: any) => s.id);

    if (visibleStoreIds.length === 0) {
      setProducts([]);
      setIsLoading(false);
      return;
    }

    // Load promo products (only from published stores)
    const { data, error } = await supabase
      .from("products")
      .select(`
        id,
        name,
        current_price,
        original_price,
        discount_active,
        created_at,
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
      .in("store_id", visibleStoreIds)
      .not("original_price", "is", null);

    if (error) {
      if (import.meta.env.DEV) {
        console.error("Error loading promo products:", error);
      }
    } else {
      const formattedProducts: PromoProduct[] = (data || [])
        .map((p: any) => {
          const discountPercent = p.original_price && p.original_price > p.current_price
            ? Math.round(((p.original_price - p.current_price) / p.original_price) * 100)
            : 0;

          return {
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
            discount_percent: discountPercent,
          };
        })
        .filter((p) => p.discount_percent > 0);

      setProducts(formattedProducts);
    }

    setIsLoading(false);
  }

  const sortedProducts = [...products].sort((a, b) => {
    switch (sortBy) {
      case "discount":
        return b.discount_percent - a.discount_percent;
      case "price_asc":
        return a.current_price - b.current_price;
      case "price_desc":
        return b.current_price - a.current_price;
      case "newest":
      default:
        return 0; // Already sorted by newest from query
    }
  });

  if (notFound) {
    return <Navigate to="/" replace />;
  }

  return (
    <>
      <SEOHead
        title={`Promoções em ${city?.name || "..."} - Vitrine Digital`}
        description={`Encontre as melhores ofertas e descontos em ${city?.name}. Produtos com até 70% de desconto!`}
      />

      <MarketplaceHeader />

      <main className="container py-6 pb-24 md:pb-6">
        {/* Breadcrumb */}
        <div className="mb-6">
          <Link
            to={`/${citySlug}`}
            className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-primary transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            Voltar para {city?.name}
          </Link>
        </div>

        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-primary/10 rounded-xl">
              <Flame className="h-6 w-6 text-primary" />
            </div>
            <div>
              <h1 className="text-2xl font-bold">
                Promoções
              </h1>
              <p className="text-muted-foreground">
                Aproveite as melhores ofertas em {city?.name}
              </p>
            </div>
          </div>

          {/* Sort */}
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="h-4 w-4 text-muted-foreground" />
            <Select value={sortBy} onValueChange={(v) => setSortBy(v as SortOption)}>
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="Ordenar por" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="discount">Maior desconto</SelectItem>
                <SelectItem value="price_asc">Menor preço</SelectItem>
                <SelectItem value="price_desc">Maior preço</SelectItem>
                <SelectItem value="newest">Mais recentes</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Page Banner */}
        <PageBanner 
          placement="promotions" 
          citySlug={citySlug}
          className="mb-6"
        />

        {/* Products Grid */}
        {isLoading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
            {Array.from({ length: 10 }).map((_, i) => (
              <div key={i} className="space-y-2">
                <Skeleton className="aspect-square w-full rounded-xl" />
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-4 w-1/2" />
              </div>
            ))}
          </div>
        ) : sortedProducts.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 md:gap-4">
            {sortedProducts.map((product) => (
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
                citySlug={citySlug || ""}
                categoryName={product.category_name || undefined}
              />
            ))}
          </div>
        ) : (
          <div className="text-center py-16">
            <div className="p-4 bg-muted rounded-full w-fit mx-auto mb-4">
              <Flame className="h-8 w-8 text-muted-foreground" />
            </div>
            <h3 className="text-lg font-medium mb-2">Nenhuma promoção disponível</h3>
            <p className="text-muted-foreground mb-4">
              No momento não há produtos em promoção em {city?.name}.
            </p>
            <Link to={`/${citySlug}`}>
              <Button>Ver todas as lojas</Button>
            </Link>
          </div>
        )}
      </main>

      {/* Marketplace Footer */}
      <div className="hidden md:block">
        <MarketplaceFooter />
      </div>

      <BottomNavigation />
    </>
  );
}
