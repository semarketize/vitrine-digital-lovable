import { memo, useMemo, useState, useRef, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { FeaturedStoreCard } from "./FeaturedStoreCard";
import { SectionHeader } from "./shared";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Loader2, Store, ArrowLeft } from "lucide-react";
import { SectionSegmentFilter } from "./SectionSegmentFilter";
import { motion } from "framer-motion";
import { useContentPreferences } from "@/hooks/useContentPreferences";
import { mapCategoryIdsToSegments, isPreferredSegment } from "@/lib/categoryMapping";

interface MarketplaceListing {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  logo_url: string | null;
  business_segment: string | null;
  city: string;
  state: string | null;
  created_at: string | null;
  store_rating_average: number | null;
  store_rating_count: number | null;
  listing_type: 'store' | 'business';
  is_published: boolean;
  banner_url: string | null;
}

interface AllStoresSectionProps {
  listings: MarketplaceListing[];
  citySlug: string;
  cityName: string;
  batchSize?: number;
}

// Calculate popularity score for sorting
const calculatePopularityScore = (listing: MarketplaceListing): number => {
  const rating = listing.store_rating_average || 0;
  const reviewCount = listing.store_rating_count || 0;
  return rating * 2 + Math.log(reviewCount + 1) * 1.5;
};

// Check if listing is new (created within last 30 days)
const isNewListing = (createdAt: string | null): boolean => {
  if (!createdAt) return false;
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
  return new Date(createdAt) >= thirtyDaysAgo;
};

export const AllStoresSection = memo(function AllStoresSection({
  listings,
  citySlug,
  cityName,
  batchSize = 6,
}: AllStoresSectionProps) {
  const [visibleCount, setVisibleCount] = useState(batchSize);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [selectedSegment, setSelectedSegment] = useState("all");
  const loadMoreRef = useRef<HTMLDivElement>(null);
  const { preferences } = useContentPreferences();

  // Get preferred segments from user preferences
  const preferredSegments = useMemo(
    () => mapCategoryIdsToSegments(preferences.preferredCategories),
    [preferences.preferredCategories]
  );

  // Filter listings by selected segment
  const filteredListings = useMemo(() => {
    if (selectedSegment === "all") return listings;
    return listings.filter((l) => l.business_segment === selectedSegment);
  }, [listings, selectedSegment]);

  // Sort listings: preferred segments first, then by popularity
  const sortedListings = useMemo(() => {
    return [...filteredListings].sort((a, b) => {
      // Priority 1: preferred segment
      const aPreferred = preferredSegments.includes(a.business_segment || '');
      const bPreferred = preferredSegments.includes(b.business_segment || '');
      if (aPreferred && !bPreferred) return -1;
      if (!aPreferred && bPreferred) return 1;
      
      // Priority 2: popularity score
      return calculatePopularityScore(b) - calculatePopularityScore(a);
    });
  }, [filteredListings, preferredSegments]);

  // Reset visible count when segment changes
  useEffect(() => {
    setVisibleCount(batchSize);
  }, [selectedSegment, batchSize]);

  // Get visible store IDs for banner fetching (only for stores, businesses have banner_url in view)
  const visibleStoreIds = useMemo(() => {
    return sortedListings
      .slice(0, visibleCount)
      .filter(l => l.listing_type === 'store' && !l.banner_url)
      .map(s => s.id);
  }, [sortedListings, visibleCount]);

  // Fetch banners for visible stores that don't have banner_url from view
  const { data: storeBanners = new Map(), isError: isBannersError } = useQuery({
    queryKey: ["all-stores-banners", visibleStoreIds],
    queryFn: async () => {
      if (visibleStoreIds.length === 0) return new Map();
      
      const { data, error } = await supabase
        .from("store_banners")
        .select("store_id, image_url")
        .in("store_id", visibleStoreIds)
        .order("order_position", { ascending: true });
      
      if (error) throw error;
      
      // Create map with first banner for each store
      const bannerMap = new Map<string, string>();
      data?.forEach(banner => {
        if (!bannerMap.has(banner.store_id)) {
          bannerMap.set(banner.store_id, banner.image_url);
        }
      });
      
      return bannerMap;
    },
    enabled: visibleStoreIds.length > 0,
    staleTime: 1000 * 60 * 5,
    retry: 2,
  });

  // Use empty map as fallback if banners fail (non-critical)
  const safeBanners = isBannersError ? new Map<string, string>() : storeBanners;

  // IntersectionObserver for lazy loading
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && visibleCount < sortedListings.length && !isLoadingMore) {
          setIsLoadingMore(true);
          // Simulate slight delay for smooth UX
          setTimeout(() => {
            setVisibleCount(prev => Math.min(prev + batchSize, sortedListings.length));
            setIsLoadingMore(false);
          }, 300);
        }
      },
      { threshold: 0.1, rootMargin: "100px" }
    );

    if (loadMoreRef.current) {
      observer.observe(loadMoreRef.current);
    }

    return () => observer.disconnect();
  }, [visibleCount, sortedListings.length, batchSize, isLoadingMore]);

  const displayedListings = sortedListings.slice(0, visibleCount);
  const hasMore = visibleCount < sortedListings.length;

  // No listings in the city at all - don't show section
  if (listings.length === 0) {
    return null;
  }

  // Empty state when category filter returns no results
  if (sortedListings.length === 0 && selectedSegment !== "all") {
    return (
      <section className="space-y-4">
        <SectionHeader
          icon={Store}
          iconBgColor="from-primary/10 to-primary/5"
          iconColor="text-primary"
          title="Vitrines Famosas"
          subtitle={`As mais populares em ${cityName}`}
        />

        <SectionSegmentFilter
          selectedSegment={selectedSegment}
          onSelectSegment={setSelectedSegment}
        />

        {/* Friendly empty state with animation */}
        <motion.div 
          initial={{ opacity: 0, y: 20, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.4, ease: [0.25, 0.1, 0.25, 1] }}
          className="flex flex-col items-center justify-center py-12 px-4 text-center bg-muted/30 rounded-2xl border border-dashed border-muted-foreground/20"
        >
          <motion.div 
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.2, type: "spring", stiffness: 200, damping: 15 }}
            className="w-16 h-16 rounded-full bg-muted/50 flex items-center justify-center mb-4"
          >
            <Store className="h-8 w-8 text-muted-foreground/50" />
          </motion.div>
          <motion.h3 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="text-lg font-semibold text-foreground mb-2"
          >
            Nenhuma vitrine encontrada
          </motion.h3>
          <motion.p 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="text-sm text-muted-foreground max-w-md mb-4"
          >
            Ainda não temos vitrines cadastradas nesta categoria. 
            Que tal explorar outras opções?
          </motion.p>
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
          >
            <Button
              variant="outline"
              size="sm"
              onClick={() => setSelectedSegment("all")}
              className="gap-2"
            >
              <ArrowLeft className="h-4 w-4" />
              Ver todas as vitrines
            </Button>
          </motion.div>
        </motion.div>
      </section>
    );
  }

  return (
    <section className="space-y-4">
      <SectionHeader
        icon={Store}
        iconBgColor="from-primary/10 to-primary/5"
        iconColor="text-primary"
        title="Vitrines Famosas"
        subtitle={`As mais populares em ${cityName}`}
      />

      <SectionSegmentFilter
        selectedSegment={selectedSegment}
        onSelectSegment={setSelectedSegment}
      />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {displayedListings.map((listing) => (
          <FeaturedStoreCard
            key={listing.id}
            slug={listing.slug}
            name={listing.name}
            description={listing.description || undefined}
            logo_url={listing.logo_url || undefined}
            banner_url={listing.banner_url || safeBanners.get(listing.id)}
            business_segment={listing.business_segment || undefined}
            city={listing.city}
            citySlug={citySlug}
            rating={listing.store_rating_average}
            ratingCount={listing.store_rating_count}
            isNew={isNewListing(listing.created_at)}
            listingType={listing.listing_type}
            isPreferred={isPreferredSegment(listing.business_segment, preferences.preferredCategories)}
          />
        ))}
      </div>

      {/* Loading indicator and intersection observer trigger */}
      {hasMore && (
        <div 
          ref={loadMoreRef} 
          className="flex justify-center py-6"
        >
          {isLoadingMore && (
            <div className="flex items-center gap-2 text-muted-foreground">
              <Loader2 className="h-5 w-5 animate-spin" />
              <span className="text-sm">Carregando mais vitrines...</span>
            </div>
          )}
        </div>
      )}
    </section>
  );
});

// Skeleton component for loading state
export function AllStoresSkeleton() {
  return (
    <section className="space-y-4">
      <div className="flex items-center gap-2">
        <Skeleton className="h-6 w-40" />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} className="aspect-[16/12] rounded-2xl" />
        ))}
      </div>
    </section>
  );
}