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
import { MarketplaceFooter } from "@/components/marketplace/MarketplaceFooter";
import { AllStoresSection } from "@/components/marketplace/AllStoresSection";
import { Skeleton } from "@/components/ui/skeleton";
import { useMarketplace } from "@/contexts/MarketplaceContext";
import { useUnifiedAuth } from "@/hooks/useUnifiedAuth";
import { useContentPreferences } from "@/hooks/useContentPreferences";
import { useEffect, useState } from "react";
import { QueryErrorState } from "@/components/marketplace/shared/QueryErrorState";
import { InterestOnboardingModal } from "@/components/marketplace/InterestOnboardingModal";

// Lazy load sections less critical for initial render
const CouponCarousel = lazy(() => import("@/components/marketplace/CouponCarousel").then(m => ({ default: m.CouponCarousel })));

// Lazy load GlobalPopup
const GlobalPopup = lazy(() => import("@/components/marketing/GlobalPopup").then(m => ({ default: m.GlobalPopup })));

// Lazy load recommendations
const RecentlyViewed = lazy(() => import("@/components/store/RecentlyViewed").then(m => ({ default: m.RecentlyViewed })));
const BasedOnFavorites = lazy(() => import("@/components/store/BasedOnFavorites").then(m => ({ default: m.BasedOnFavorites })));

// Lazy load personalized section
const PersonalizedSection = lazy(() => import("@/components/marketplace/PersonalizedSection").then(m => ({ default: m.PersonalizedSection })));

interface MarketplaceListing {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  logo_url: string | null;
  business_segment: string | null;
  city: string;
  state: string | null;
  neighborhood: string | null;
  created_at: string | null;
  store_rating_average: number | null;
  store_rating_count: number | null;
  listing_type: 'store' | 'business';
  is_published: boolean;
  banner_url: string | null;
  whatsapp?: string | null;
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
  const { updateSelectedCity, hasUserSetLocation } = useMarketplace();
  const { isAuthenticated } = useUnifiedAuth();
  const { shouldShowOnboarding, savePreferences, skipOnboarding } = useContentPreferences();
  const [selectedSegment, setSelectedSegment] = useState("all");

  // Fetch marketplace categories for onboarding modal
  const { data: marketplaceCategories = [] } = useQuery({
    queryKey: ["marketplace-categories-onboarding"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("marketplace_categories")
        .select("id, name, label, icon, color, image_url")
        .eq("is_active", true)
        .is("parent_category_id", null)
        .order("order_position", { ascending: true })
        .limit(12);

      if (error) throw error;
      return data || [];
    },
    staleTime: 1000 * 60 * 30,
    enabled: shouldShowOnboarding,
  });

  // Fetch city data with React Query
  const { 
    data: city, 
    isLoading: isCityLoading, 
    isError: isCityError,
    refetch: refetchCity,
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
    staleTime: 1000 * 60 * 10,
    retry: 2,
  });

  // Fetch all marketplace listings (PRO stores + basic businesses)
  const { 
    data: listings = [], 
    isLoading: isListingsLoading, 
    isError: isListingsError,
    refetch: refetchListings,
  } = useQuery({
    queryKey: ["marketplace-city-listings", city?.name],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("marketplace_listings_public")
        .select("*")
        .eq("city", city!.name)
        .order("created_at", { ascending: false });
      
      if (error) throw error;
      return (data || []) as unknown as MarketplaceListing[];
    },
    enabled: !!city?.name,
    staleTime: 1000 * 60 * 5,
    retry: 2,
  });

  // Update context when city loads
  useEffect(() => {
    if (city) {
      updateSelectedCity(city.name, city.slug);
    }
  }, [city, updateSelectedCity]);

  // Get segment counts for the carousel
  const segmentCounts = useMemo(() => {
    const counts: Record<string, number> = { all: listings.length };
    listings.forEach((s) => {
      if (s.business_segment) {
        counts[s.business_segment] = (counts[s.business_segment] || 0) + 1;
      }
    });
    return counts;
  }, [listings]);

  // Navigate to category page
  const handleNavigateToCategory = useCallback((categorySlug: string) => {
    navigate(`/${citySlug}/categoria/${categorySlug}`);
  }, [citySlug, navigate]);

  // City loading error - show error state with retry
  if (isCityError) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-background via-slate-50/30 to-background">
        <MarketplaceHeader />
        <main className="container py-12">
          <QueryErrorState
            title="Erro ao carregar cidade"
            description="Não foi possível carregar os dados desta cidade. Verifique sua conexão e tente novamente."
            onRetry={() => refetchCity()}
          />
        </main>
        <BottomNavigation />
      </div>
    );
  }

  // City not found (not an error, just doesn't exist)
  if (city === null && !isCityLoading) {
    return <Navigate to="/" replace />;
  }

  const isLoading = isCityLoading || isListingsLoading;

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
    <div className="min-h-screen bg-gradient-to-b from-background via-slate-50/30 to-background dark:from-background dark:via-slate-900/20 dark:to-background flex flex-col">
      <SEOHead
        title={`Lojas em ${city?.name} - Vitrine Digital`}
        description={`Encontre ${listings.length} lojas em ${city?.name}. Promoções, cupons, restaurantes, mercados e muito mais.`}
      />
      
      <MarketplaceHeader />
      
      <main className="container py-6 pb-24 md:pb-8 space-y-6 sm:space-y-8 overflow-x-hidden">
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

        {/* Coupon Carousel - "Cupons de Desconto" */}
        {city && (
          <Suspense fallback={<Skeleton className="h-32 w-full rounded-xl" />}>
            <CouponCarousel
              cityName={city.name}
              citySlug={citySlug || ""}
              maxItems={6}
            />
          </Suspense>
        )}

        {/* Personalized Section - "Para Você" - based on onboarding preferences */}
        {city && isAuthenticated && (
          <Suspense fallback={<Skeleton className="h-48 w-full rounded-xl" />}>
            <PersonalizedSection
              cityName={city.name}
              citySlug={citySlug || ""}
              maxItems={12}
            />
          </Suspense>
        )}

        {/* Promo Section - "Ofertas Especiais" */}
        {city && (
          <PromoSection 
            cityName={city.name} 
            citySlug={citySlug || ""} 
            maxItems={8}
          />
        )}

        {/* Featured Banners Carousel */}
        <FeaturedBannersCarousel 
          citySlug={citySlug}
          cityState={city?.state || undefined}
        />

        {/* All Listings Section - "Vitrines Famosas" with lazy loading */}
        {city && listings.length > 0 && (
          <AllStoresSection
            listings={listings}
            citySlug={citySlug || ""}
            cityName={city.name}
            batchSize={6}
          />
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

      {/* Marketplace Footer */}
      <div className="hidden md:block">
        <MarketplaceFooter />
      </div>

      {/* Mobile Bottom Navigation */}
      <BottomNavigation />

      {/* Global Popup for Marketplace */}
      <Suspense fallback={null}>
        <GlobalPopup position="marketplace" />
      </Suspense>

      {/* Interest Onboarding Modal - only show after user actively sets location */}
      <InterestOnboardingModal
        open={shouldShowOnboarding && hasUserSetLocation}
        categories={marketplaceCategories}
        onComplete={savePreferences}
        onSkip={skipOnboarding}
      />
    </div>
  );
}

export default MarketplaceCityContent;
