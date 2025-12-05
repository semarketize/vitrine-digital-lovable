import { useEffect, useState, useMemo } from "react";
import { useParams, Navigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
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

interface MarketplaceCategory {
  id: string;
  name: string;
  parent_category_id: string | null;
  level: number;
}

export default function MarketplaceCity() {
  const { city: citySlug } = useParams<{ city: string }>();
  const { setSelectedCity } = useMarketplace();
  const [city, setCity] = useState<City | null>(null);
  const [stores, setStores] = useState<Store[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [selectedSegment, setSelectedSegment] = useState("all");
  const [selectedSubcategory, setSelectedSubcategory] = useState<string | null>(null);

  // Fetch marketplace categories for hierarchical filtering
  const { data: categories = [] } = useQuery({
    queryKey: ["marketplace-categories-filter"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("marketplace_categories")
        .select("id, name, parent_category_id, level")
        .eq("is_active", true);
      if (error) throw error;
      return data as MarketplaceCategory[];
    },
    staleTime: 1000 * 60 * 5,
  });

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
    setSelectedCity(cityData.name, cityData.slug);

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

  // Filter stores by segment and subcategory (hierarchical)
  const filteredStores = useMemo(() => {
    if (selectedSegment === "all") return stores;

    // If subcategory is selected, filter by subcategory only
    if (selectedSubcategory) {
      return stores.filter((s) => s.business_segment === selectedSubcategory);
    }

    // Find selected main category
    const selectedCategory = categories.find((c) => c.name === selectedSegment);
    
    if (selectedCategory && selectedCategory.level === 0) {
      // Get all subcategory names under this main category
      const childNames = categories
        .filter((c) => c.parent_category_id === selectedCategory.id)
        .map((c) => c.name);
      
      // Include stores with main category or any subcategory
      const validSegments = [selectedSegment, ...childNames];
      return stores.filter((s) => validSegments.includes(s.business_segment || ""));
    }

    // Direct match for subcategory or category without children
    return stores.filter((s) => s.business_segment === selectedSegment);
  }, [stores, selectedSegment, selectedSubcategory, categories]);

  // Get segment counts
  const segmentCounts = useMemo(() => {
    const counts: Record<string, number> = { all: stores.length };
    stores.forEach((s) => {
      if (s.business_segment) {
        counts[s.business_segment] = (counts[s.business_segment] || 0) + 1;
      }
    });
    return counts;
  }, [stores]);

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
      
      <main className="container py-4 pb-24 md:pb-6 space-y-6">
        {/* Category Carousel */}
        <section className="bg-card rounded-xl p-4 shadow-sm">
          <CategoryCarousel
            selectedSegment={selectedSegment}
            onSelectSegment={(segment) => {
              setSelectedSegment(segment);
              setSelectedSubcategory(null);
            }}
            counts={segmentCounts}
            selectedSubcategory={selectedSubcategory}
            onSelectSubcategory={setSelectedSubcategory}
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
            <div className="flex items-center gap-2 mb-4">
              <div className="p-2 bg-yellow-100 dark:bg-yellow-900/30 rounded-full">
                <TrendingUp className="h-4 w-4 text-yellow-600 dark:text-yellow-400" />
              </div>
              <h2 className="text-lg font-bold">Destaques</h2>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 md:gap-4">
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
            <div className="flex items-center gap-2 mb-4">
              <div className="p-2 bg-green-100 dark:bg-green-900/30 rounded-full">
                <Clock className="h-4 w-4 text-green-600 dark:text-green-400" />
              </div>
              <h2 className="text-lg font-bold">Novidades</h2>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 md:gap-4">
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
          <div className="border-t border-border" />
        )}

        {/* All Stores */}
        <section>
          <div className="flex items-center gap-2 mb-4">
            <div className="p-2 bg-primary/10 rounded-full">
              <StoreIcon className="h-4 w-4 text-primary" />
            </div>
            <div>
              <h2 className="text-lg font-bold">
                {selectedSegment === "all" 
                  ? `Todas as lojas em ${city?.name}`
                  : `${selectedSegment} em ${city?.name}`
                }
              </h2>
              <p className="text-xs text-muted-foreground">
                {filteredStores.length} {filteredStores.length === 1 ? "loja" : "lojas"}
              </p>
            </div>
          </div>

          {filteredStores.length > 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 md:gap-4">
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
            <div className="text-center py-12 bg-muted/30 rounded-xl">
              <StoreIcon className="h-12 w-12 text-muted-foreground mx-auto mb-3" />
              <p className="text-muted-foreground">
                Nenhuma loja de "{selectedSegment}" encontrada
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