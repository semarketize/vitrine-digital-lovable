import { memo, useMemo, useState, useRef, useEffect, useCallback } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { FeaturedStoreCard } from "./FeaturedStoreCard";
import { SectionHeader } from "./shared";
import { Skeleton } from "@/components/ui/skeleton";
import { Loader2, Store } from "lucide-react";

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

interface AllStoresSectionProps {
  stores: Store[];
  citySlug: string;
  cityName: string;
  batchSize?: number;
}

// Calculate popularity score for sorting
const calculatePopularityScore = (store: Store): number => {
  const rating = store.store_rating_average || 0;
  const reviewCount = store.store_rating_count || 0;
  return rating * 2 + Math.log(reviewCount + 1) * 1.5;
};

// Check if store is new (created within last 30 days)
const isNewStore = (createdAt: string | null): boolean => {
  if (!createdAt) return false;
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
  return new Date(createdAt) >= thirtyDaysAgo;
};

export const AllStoresSection = memo(function AllStoresSection({
  stores,
  citySlug,
  cityName,
  batchSize = 6,
}: AllStoresSectionProps) {
  const [visibleCount, setVisibleCount] = useState(batchSize);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const loadMoreRef = useRef<HTMLDivElement>(null);

  // Sort stores by popularity
  const sortedStores = useMemo(() => {
    return [...stores].sort((a, b) => {
      return calculatePopularityScore(b) - calculatePopularityScore(a);
    });
  }, [stores]);

  // Get visible store IDs for banner fetching
  const visibleStoreIds = useMemo(() => {
    return sortedStores.slice(0, visibleCount).map(s => s.id);
  }, [sortedStores, visibleCount]);

  // Fetch banners for visible stores
  const { data: storeBanners = new Map() } = useQuery({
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
  });

  // IntersectionObserver for lazy loading
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && visibleCount < sortedStores.length && !isLoadingMore) {
          setIsLoadingMore(true);
          // Simulate slight delay for smooth UX
          setTimeout(() => {
            setVisibleCount(prev => Math.min(prev + batchSize, sortedStores.length));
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
  }, [visibleCount, sortedStores.length, batchSize, isLoadingMore]);

  const displayedStores = sortedStores.slice(0, visibleCount);
  const hasMore = visibleCount < sortedStores.length;

  if (stores.length === 0) {
    return null;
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

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {displayedStores.map((store) => (
          <FeaturedStoreCard
            key={store.id}
            slug={store.slug}
            name={store.name}
            description={store.description || undefined}
            logo_url={store.logo_url || undefined}
            banner_url={storeBanners.get(store.id)}
            business_segment={store.business_segment || undefined}
            city={store.city}
            citySlug={citySlug}
            rating={store.store_rating_average}
            ratingCount={store.store_rating_count}
            isNew={isNewStore(store.created_at)}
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
