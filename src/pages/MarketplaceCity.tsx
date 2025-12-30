import { useMemo, lazy, Suspense, useCallback } from "react";
import { useParams, Navigate, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { SEOHead } from "@/components/SEOHead";
import { MarketplaceHeader } from "@/components/marketplace/MarketplaceHeader";
import { PromoSection } from "@/components/marketplace/PromoSection";
import { CategoryCarousel } from "@/components/marketplace/CategoryCarousel";
import { GeoBannerCarousel } from "@/components/marketplace/GeoBannerCarousel";
import { BottomNavigation } from "@/components/marketplace/BottomNavigation";
import { FeaturedBannersCarousel } from "@/components/marketplace/FeaturedBannersCarousel";
import { FeaturedStoresSection } from "@/components/marketplace/FeaturedStoresSection";
import { NewStoresSection } from "@/components/marketplace/NewStoresSection";
import { Skeleton } from "@/components/ui/skeleton";
import { useMarketplace } from "@/contexts/MarketplaceContext";
import { useUnifiedAuth } from "@/hooks/useUnifiedAuth";
import { useEffect, useState } from "react";

// Lazy load sections less critical for initial render
const CouponCarousel = lazy(() => import("@/components/marketplace/CouponCarousel").then(m => ({ default: m.CouponCarousel })));
const OtherStoresSection = lazy(() => import("@/components/marketplace/OtherStoresSection").then(m => ({ default: m.OtherStoresSection })));
const TrendingProductsSection = lazy(() => import("@/components/marketplace/TrendingProductsSection").then(m => ({ default: m.TrendingProductsSection })));

// Lazy load GlobalPopup
const GlobalPopup = lazy(() => import("@/components/marketing/GlobalPopup").then(m => ({ default: m.GlobalPopup })));

// Lazy load recommendations
const RecentlyViewed = lazy(() => import("@/components/store/RecentlyViewed").then(m => ({ default: m.RecentlyViewed })));
const BasedOnFavorites = lazy(() => import("@/components/store/BasedOnFavorites").then(m => ({ default: m.BasedOnFavorites })));

interface Store {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  logo_url: string | null;
  business_segment: string | null;
  city: string;
  created_at: string | null;
  store_rating_average: number | null;
  store_rating_count: number | null;
}

interface City {
  id: string;
  name: string;
  slug: string;
  state: string | null;
  stores_count: number;
}

function MarketplaceCityContent() {
  const { city: citySlug } = useParams<{ city: string }>();
  const navigate = useNavigate();
  const { updateSelectedCity } = useMarketplace();
  const { isAuthenticated } = useUnifiedAuth();
  const [selectedSegment, setSelectedSegment] = useState("all");

  // Fetch city data with React Query
  const { 
    data: city, 
    isLoading: isCityLoading, 
    isError: isCityError 
  } = useQuery({
    queryKey: ["marketplace-city", citySlug],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("marketplace_cities")
        .select("*")
        .eq("slug", citySlug)
        .eq("is_active", true)
        .gt("stores_count", 0)
        .maybeSingle();

      if (error) throw error;
      return data as City | null;
    },
    enabled: !!citySlug,
    staleTime: 1000 * 60 * 10, // 10 minutes cache
  });

  // Fetch stores only when we have city data
  const { data: stores = [], isLoading: isStoresLoading } = useQuery({
    queryKey: ["marketplace-city-stores", city?.name],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("stores_public")
        .select(`
          id, slug, name, description, logo_url, business_segment, city, created_at,
          store_rating_average, store_rating_count,
          marketplace_store_profiles!inner(is_published)
        `)
        .eq("city", city!.name)
        .eq("marketplace_store_profiles.is_published", true)
        .order("created_at", { ascending: false });

      if (error) throw error;
      return (data || []) as Store[];
    },
    enabled: !!city?.name,
    staleTime: 1000 * 60 * 5, // 5 minutes cache
  });

  // Update context when city loads
  useEffect(() => {
    if (city) {
      updateSelectedCity(city.name, city.slug);
    }
  }, [city, updateSelectedCity]);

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
  const handleNavigateToCategory = useCallback((categorySlug: string) => {
    navigate(`/${citySlug}/categoria/${categorySlug}`);
  }, [citySlug, navigate]);

  if (isCityError || (city === null && !isCityLoading)) {
    return <Navigate to="/" replace />;
  }

  const isLoading = isCityLoading || isStoresLoading;

  if (isLoading) {
    return (
      <>
        <MarketplaceHeader />
        <div className="container py-4 pb-24 md:pb-6 space-y-6 overflow-x-hidden">
          {/* Category skeleton - seamless */}
          <div className="flex gap-4 overflow-hidden px-1">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="flex flex-col items-center gap-2 min-w-[72px]">
                <Skeleton className="w-14 h-14 rounded-full" />
                <Skeleton className="w-12 h-3" />
              </div>
            ))}
          </div>
          
          {/* Banner skeleton */}
          <Skeleton className="h-40 w-full rounded-2xl" />
          
          {/* Sections skeleton */}
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <Skeleton className="h-12 w-12 rounded-xl" />
              <div>
                <Skeleton className="h-5 w-32" />
                <Skeleton className="h-4 w-24 mt-1" />
              </div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="aspect-square rounded-xl" />
              ))}
            </div>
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
        description={`Encontre ${stores.length} lojas em ${city?.name}. Promoções, cupons, restaurantes, mercados e muito mais.`}
      />
      
      <MarketplaceHeader />
      
      <main className="container py-4 pb-24 md:pb-8 space-y-5 sm:space-y-6 overflow-x-hidden">
        {/* Category Carousel - Seamless integration with header */}
        <div className="-mt-4 pt-2">
          <CategoryCarousel
            selectedSegment={selectedSegment}
            onSelectSegment={setSelectedSegment}
            counts={segmentCounts}
            citySlug={citySlug}
            onNavigateToCategory={handleNavigateToCategory}
          />
        </div>

        {/* Geo-Targeted Banner Carousel */}
        <GeoBannerCarousel 
          citySlug={citySlug} 
          cityState={city?.state || undefined}
        />

        {/* Featured Stores - "Vitrines Famosas" (curated by super admin) */}
        {city && (
          <FeaturedStoresSection
            cityName={city.name}
            citySlug={citySlug || ""}
            maxItems={6}
          />
        )}

        {/* Featured Banners Carousel (no title) */}
        <FeaturedBannersCarousel />

        {/* Trending Products - "Em Alta" */}
        {city && (
          <Suspense fallback={<Skeleton className="h-64 w-full rounded-xl" />}>
            <TrendingProductsSection
              cityName={city.name}
              citySlug={citySlug || ""}
              maxItems={8}
            />
          </Suspense>
        )}

        {/* New Stores Section - "Novas Vitrines na sua Cidade" */}
        {city && stores.length > 0 && (
          <NewStoresSection
            stores={stores}
            citySlug={citySlug || ""}
            cityName={city.name}
          />
        )}

        {/* Promo Section - "Ofertas Especiais" */}
        {city && (
          <PromoSection 
            cityName={city.name} 
            citySlug={citySlug || ""} 
            maxItems={8}
          />
        )}

        {/* Coupon Carousel - Lazy loaded */}
        {city && (
          <Suspense fallback={<Skeleton className="h-32 w-full rounded-xl" />}>
            <CouponCarousel
              cityName={city.name}
              citySlug={citySlug || ""}
              maxItems={6}
            />
          </Suspense>
        )}


        {/* Other Stores - Lazy loaded */}
        {city && (
          <Suspense fallback={<Skeleton className="h-48 w-full rounded-xl" />}>
            <OtherStoresSection
              stores={stores}
              citySlug={citySlug || ""}
              cityName={city.name}
              initialCount={14}
            />
          </Suspense>
        )}

        {/* Personalized Recommendations - only for authenticated users */}
        {isAuthenticated && (
          <>
            <Suspense fallback={<Skeleton className="h-48 w-full rounded-xl" />}>
              <RecentlyViewed limit={8} className="mt-6" />
            </Suspense>
            <Suspense fallback={<Skeleton className="h-48 w-full rounded-xl" />}>
              <BasedOnFavorites limit={8} className="mt-6" />
            </Suspense>
          </>
        )}
      </main>

      {/* Mobile Bottom Navigation */}
      <BottomNavigation />

      {/* Global Popup for Marketplace */}
      <Suspense fallback={null}>
        <GlobalPopup position="marketplace" />
      </Suspense>
    </>
  );
}

export default MarketplaceCityContent;
