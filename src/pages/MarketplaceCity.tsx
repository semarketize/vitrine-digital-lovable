import { useEffect, useState, useMemo } from "react";
import { useParams, Navigate, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { SEOHead } from "@/components/SEOHead";
import { MarketplaceHeader } from "@/components/marketplace/MarketplaceHeader";
import { MarketplaceStoreCard } from "@/components/marketplace/MarketplaceStoreCard";
import { PromoSection } from "@/components/marketplace/PromoSection";
import { NewProductsSection } from "@/components/marketplace/NewProductsSection";
import { CategoryCarousel } from "@/components/marketplace/CategoryCarousel";
import { GeoBannerCarousel } from "@/components/marketplace/GeoBannerCarousel";
import { BottomNavigation } from "@/components/marketplace/BottomNavigation";
import { GlobalPopup } from "@/components/marketing/GlobalPopup";
import { Skeleton } from "@/components/ui/skeleton";
import { useMarketplace } from "@/contexts/MarketplaceContext";
import { Store as StoreIcon, TrendingUp, Clock, Sparkles, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";

interface Store {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  logo_url: string | null;
  business_segment: string | null;
  city: string;
  created_at: string | null;
}

interface City {
  id: string;
  name: string;
  slug: string;
  state: string | null;
  stores_count: number;
}

export default function MarketplaceCity() {
  const { city: citySlug } = useParams<{ city: string }>();
  const navigate = useNavigate();
  const { updateSelectedCity } = useMarketplace();
  const [city, setCity] = useState<City | null>(null);
  const [stores, setStores] = useState<Store[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [selectedSegment, setSelectedSegment] = useState("all");

  useEffect(() => {
    if (citySlug) {
      loadCityAndStores(citySlug);
    }
  }, [citySlug]);

  async function loadCityAndStores(slug: string) {
    setIsLoading(true);
    
    const { data: cityData, error: cityError } = await supabase
      .from("marketplace_cities")
      .select("*")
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

    const { data: storesData, error: storesError } = await supabase
      .from("stores")
      .select("id, slug, name, description, logo_url, business_segment, city, created_at")
      .eq("city", cityData.name)
      .eq("is_blocked", false)
      .order("created_at", { ascending: false });

    if (!storesError) {
      setStores(storesData || []);
    }

    setIsLoading(false);
  }

  const filteredStores = useMemo(() => {
    return stores;
  }, [stores]);

  const segmentCounts = useMemo(() => {
    const counts: Record<string, number> = { all: stores.length };
    stores.forEach((s) => {
      if (s.business_segment) {
        counts[s.business_segment] = (counts[s.business_segment] || 0) + 1;
      }
    });
    return counts;
  }, [stores]);

  const handleNavigateToCategory = (categorySlug: string) => {
    navigate(`/${citySlug}/categoria/${categorySlug}`);
  };

  const featuredStores = useMemo(() => {
    return filteredStores.slice(0, 6);
  }, [filteredStores]);

  const recentStores = useMemo(() => {
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    return filteredStores.filter(
      (s) => s.created_at && new Date(s.created_at) > thirtyDaysAgo
    );
  }, [filteredStores]);

  if (notFound) {
    return <Navigate to="/" replace />;
  }

  if (isLoading) {
    return (
      <>
        <MarketplaceHeader />
        <div className="container py-4 pb-24 md:pb-6 space-y-6">
          {/* Category skeleton */}
          <div className="flex gap-3 overflow-hidden pb-2">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="flex flex-col items-center gap-2 min-w-[72px]">
                <Skeleton className="w-14 h-14 rounded-full" />
                <Skeleton className="w-12 h-3" />
              </div>
            ))}
          </div>
          
          {/* Store cards skeleton */}
          <div className="space-y-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="flex gap-4 p-4 rounded-xl border">
                <Skeleton className="w-20 h-20 rounded-full flex-shrink-0" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-5 w-3/4" />
                  <Skeleton className="h-4 w-1/2" />
                  <Skeleton className="h-3 w-1/3" />
                </div>
              </div>
            ))}
          </div>
        </div>
        <BottomNavigation />
      </>
    );
  }

  return (
    <>
      <SEOHead
        title={`Lojas em ${city?.name} - Vitrine Digital`}
        description={`Encontre ${stores.length} lojas em ${city?.name}. Promoções, restaurantes, mercados e muito mais.`}
      />
      
      <MarketplaceHeader />
      
      <main className="min-h-screen bg-muted/30 pb-24 md:pb-8">
        {/* Category Carousel */}
        <section className="bg-background py-3 sm:py-4 border-b border-border/30">
          <div className="container">
            <CategoryCarousel
              selectedSegment={selectedSegment}
              onSelectSegment={setSelectedSegment}
              counts={segmentCounts}
              citySlug={citySlug}
              onNavigateToCategory={handleNavigateToCategory}
            />
          </div>
        </section>

        {/* Geo-Targeted Banner Carousel */}
        <section className="container py-4">
          <GeoBannerCarousel 
            citySlug={citySlug} 
            cityState={city?.state || undefined}
          />
        </section>

        {/* Promo Section - with subtle background */}
        {city && selectedSegment === "all" && (
          <section className="bg-gradient-to-b from-destructive/5 to-transparent py-4 sm:py-6">
            <div className="container">
              <PromoSection 
                cityName={city.name} 
                citySlug={citySlug || ""} 
                maxItems={8}
              />
            </div>
          </section>
        )}

        {/* New Products Section */}
        {city && selectedSegment === "all" && (
          <section className="container py-4 sm:py-6">
            <NewProductsSection
              cityName={city.name}
              citySlug={citySlug || ""}
              maxItems={8}
            />
          </section>
        )}

        {/* Featured Stores - Horizontal layout */}
        {featuredStores.length > 0 && selectedSegment === "all" && (
          <section className="container py-4 sm:py-6">
            <div className="flex items-center justify-between mb-4 sm:mb-5">
              <div className="flex items-center gap-3">
                <div className="p-2 sm:p-2.5 bg-gradient-to-br from-yellow-100 to-amber-100 dark:from-yellow-900/30 dark:to-amber-900/30 rounded-xl">
                  <TrendingUp className="h-4 w-4 sm:h-5 sm:w-5 text-yellow-600 dark:text-yellow-400" />
                </div>
                <div>
                  <h2 className="text-base sm:text-lg font-bold">Lojas em Destaque</h2>
                  <p className="text-xs sm:text-sm text-muted-foreground hidden sm:block">As mais populares da região</p>
                </div>
              </div>
            </div>
            
            <div className="space-y-2 sm:space-y-3">
              {featuredStores.map((store) => (
                <MarketplaceStoreCard
                  key={store.id}
                  slug={store.slug}
                  name={store.name}
                  description={store.description || undefined}
                  logo_url={store.logo_url || undefined}
                  business_segment={store.business_segment || undefined}
                  city={store.city}
                  citySlug={citySlug || ""}
                />
              ))}
            </div>
          </section>
        )}

        {/* Recent Stores */}
        {recentStores.length > 0 && selectedSegment === "all" && (
          <section className="container py-4 sm:py-6">
            <div className="flex items-center justify-between mb-4 sm:mb-5">
              <div className="flex items-center gap-3">
                <div className="p-2 sm:p-2.5 bg-gradient-to-br from-green-100 to-emerald-100 dark:from-green-900/30 dark:to-emerald-900/30 rounded-xl">
                  <Sparkles className="h-4 w-4 sm:h-5 sm:w-5 text-green-600 dark:text-green-400" />
                </div>
                <div>
                  <h2 className="text-base sm:text-lg font-bold">Novidades na Cidade</h2>
                  <p className="text-xs sm:text-sm text-muted-foreground hidden sm:block">Lojas recém-chegadas</p>
                </div>
              </div>
            </div>
            
            <div className="space-y-2 sm:space-y-3">
              {recentStores.slice(0, 4).map((store) => (
                <MarketplaceStoreCard
                  key={store.id}
                  slug={store.slug}
                  name={store.name}
                  description={store.description || undefined}
                  logo_url={store.logo_url || undefined}
                  business_segment={store.business_segment || undefined}
                  city={store.city}
                  citySlug={citySlug || ""}
                  isNew
                />
              ))}
            </div>
          </section>
        )}

        {/* All Stores Section */}
        {filteredStores.length > 6 && (
          <section className="container py-4 sm:py-6">
            <div className="flex items-center justify-between mb-4 sm:mb-5">
              <div className="flex items-center gap-3">
                <div className="p-2 sm:p-2.5 bg-gradient-to-br from-primary/10 to-primary/20 rounded-xl">
                  <StoreIcon className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />
                </div>
                <div>
                  <h2 className="text-base sm:text-lg font-bold">
                    Todas as Lojas
                  </h2>
                  <p className="text-xs sm:text-sm text-muted-foreground">
                    {filteredStores.length} lojas em {city?.name}
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-2 sm:space-y-3">
              {filteredStores.slice(6).map((store) => (
                <MarketplaceStoreCard
                  key={store.id}
                  slug={store.slug}
                  name={store.name}
                  description={store.description || undefined}
                  logo_url={store.logo_url || undefined}
                  business_segment={store.business_segment || undefined}
                  city={store.city}
                  citySlug={citySlug || ""}
                />
              ))}
            </div>
          </section>
        )}

        {/* Empty state */}
        {filteredStores.length === 0 && (
          <section className="container py-8">
            <div className="text-center py-16 bg-background rounded-2xl border border-dashed border-border">
              <StoreIcon className="h-14 w-14 text-muted-foreground/50 mx-auto mb-4" />
              <p className="text-muted-foreground font-medium">
                Nenhuma loja encontrada em {city?.name}
              </p>
              <p className="text-sm text-muted-foreground/70 mt-1">
                Novas lojas serão adicionadas em breve
              </p>
            </div>
          </section>
        )}
      </main>

      <BottomNavigation />
      <GlobalPopup position="marketplace" />
    </>
  );
}
