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
import { Store as StoreIcon, TrendingUp, Clock } from "lucide-react";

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

    // Filter out blocked stores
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

  // When "all" is selected, show all stores; otherwise this page just shows all stores
  // Category-specific filtering now happens on the dedicated category page
  const filteredStores = useMemo(() => {
    // On the city page, we always show all stores (category navigation goes to dedicated page)
    return stores;
  }, [stores]);

  // Get segment counts for the carousel
  const segmentCounts = useMemo(() => {
    const counts: Record<string, number> = { all: stores.length };
    stores.forEach((s) => {
      if (s.business_segment) {
        counts[s.business_segment] = (counts[s.business_segment] || 0) + 1;
      }
    });
    return counts;
  }, [stores]);

  // Navigate to category page
  const handleNavigateToCategory = (categorySlug: string) => {
    navigate(`/${citySlug}/categoria/${categorySlug}`);
  };

  // Separate featured and recent stores
  const featuredStores = useMemo(() => {
    return filteredStores.slice(0, 4);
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
        <div className="container py-6 pb-24 md:pb-6">
          <Skeleton className="h-10 w-full max-w-md mb-6" />
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="space-y-2">
                <Skeleton className="aspect-[16/10] w-full rounded-xl" />
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-4 w-1/2" />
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
      
      <main className="container py-4 pb-24 md:pb-8 space-y-5 sm:space-y-8">
        {/* Category Carousel - Now navigates to dedicated category pages */}
        <section className="bg-card rounded-2xl p-3 sm:p-5 shadow-sm border border-border/30">
          <CategoryCarousel
            selectedSegment={selectedSegment}
            onSelectSegment={setSelectedSegment}
            counts={segmentCounts}
            citySlug={citySlug}
            onNavigateToCategory={handleNavigateToCategory}
          />
        </section>

        {/* Geo-Targeted Banner Carousel */}
        <GeoBannerCarousel 
          citySlug={citySlug} 
          cityState={city?.state || undefined}
        />

        {/* Promo Section */}
        {city && selectedSegment === "all" && (
          <PromoSection 
            cityName={city.name} 
            citySlug={citySlug || ""} 
            maxItems={8}
          />
        )}

        {/* New Products Section */}
        {city && selectedSegment === "all" && (
          <NewProductsSection
            cityName={city.name}
            citySlug={citySlug || ""}
            maxItems={8}
          />
        )}

        {/* Featured Stores */}
        {featuredStores.length > 0 && selectedSegment === "all" && (
          <section>
            <div className="flex items-center gap-3 mb-4 sm:mb-6">
              <div className="p-2.5 sm:p-3 bg-gradient-to-br from-yellow-100 to-amber-100 dark:from-yellow-900/30 dark:to-amber-900/30 rounded-xl shadow-sm">
                <TrendingUp className="h-5 w-5 sm:h-6 sm:w-6 text-yellow-600 dark:text-yellow-400" />
              </div>
              <div>
                <h2 className="text-base sm:text-xl font-bold">Destaques</h2>
                <p className="text-xs sm:text-sm text-muted-foreground">Lojas mais populares</p>
              </div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4 lg:gap-5">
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
          <section>
            <div className="flex items-center gap-3 mb-4 sm:mb-6">
              <div className="p-2.5 sm:p-3 bg-gradient-to-br from-green-100 to-emerald-100 dark:from-green-900/30 dark:to-emerald-900/30 rounded-xl shadow-sm">
                <Clock className="h-5 w-5 sm:h-6 sm:w-6 text-green-600 dark:text-green-400" />
              </div>
              <div>
                <h2 className="text-base sm:text-xl font-bold">Novidades</h2>
                <p className="text-xs sm:text-sm text-muted-foreground">Lojas recém chegadas</p>
              </div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4 lg:gap-5">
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

        {/* Divider when showing all sections */}
        {selectedSegment === "all" && filteredStores.length > 4 && (
          <div className="border-t border-border/50" />
        )}

        {/* All Stores */}
        <section>
          <div className="flex items-center gap-3 mb-4 sm:mb-6">
            <div className="p-2.5 sm:p-3 bg-gradient-to-br from-primary/10 to-primary/20 rounded-xl shadow-sm">
              <StoreIcon className="h-5 w-5 sm:h-6 sm:w-6 text-primary" />
            </div>
            <div>
              <h2 className="text-base sm:text-xl font-bold">
                Todas as lojas em {city?.name}
              </h2>
              <p className="text-xs sm:text-sm text-muted-foreground">
                {filteredStores.length} {filteredStores.length === 1 ? "loja disponível" : "lojas disponíveis"}
              </p>
            </div>
          </div>

          {filteredStores.length > 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4 lg:gap-5">
              {filteredStores.map((store) => (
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
          ) : (
            <div className="text-center py-16 bg-muted/20 rounded-2xl border border-dashed border-border">
              <StoreIcon className="h-14 w-14 text-muted-foreground/50 mx-auto mb-4" />
              <p className="text-muted-foreground font-medium">
                Nenhuma loja encontrada em {city?.name}
              </p>
              <p className="text-sm text-muted-foreground/70 mt-1">
                Novas lojas serão adicionadas em breve
              </p>
            </div>
          )}
        </section>
      </main>

      {/* Mobile Bottom Navigation */}
      <BottomNavigation />

      {/* Global Popup for Marketplace */}
      <GlobalPopup position="marketplace" />
    </>
  );
}