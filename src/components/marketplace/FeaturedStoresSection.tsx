import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { TrendingUp, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { FeaturedStoreCard } from "./FeaturedStoreCard";

interface Store {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  logo_url: string | null;
  business_segment: string | null;
  city: string;
  store_rating_average: number | null;
  store_rating_count: number | null;
}

interface StoreBanner {
  store_id: string;
  image_url: string;
}

interface FeaturedStoresSectionProps {
  cityName: string;
  citySlug: string;
  stores: Store[];
  maxItems?: number;
  onViewAll?: () => void;
}

export function FeaturedStoresSection({ 
  cityName, 
  citySlug, 
  stores,
  maxItems = 4,
  onViewAll,
}: FeaturedStoresSectionProps) {
  const storeIds = stores.slice(0, maxItems).map(s => s.id);

  // Fetch banners for featured stores
  const { data: banners } = useQuery({
    queryKey: ["store-banners", storeIds],
    queryFn: async (): Promise<Map<string, string>> => {
      if (!storeIds.length) return new Map();
      
      const { data, error } = await supabase
        .from("store_banners")
        .select("store_id, image_url")
        .in("store_id", storeIds)
        .order("order_position", { ascending: true });

      if (error) return new Map();
      
      // Get first banner for each store
      const bannerMap = new Map<string, string>();
      data?.forEach((b) => {
        if (!bannerMap.has(b.store_id)) {
          bannerMap.set(b.store_id, b.image_url);
        }
      });
      
      return bannerMap;
    },
    enabled: storeIds.length > 0,
    staleTime: 1000 * 60 * 5,
  });

  const featuredStores = stores.slice(0, maxItems);

  if (featuredStores.length === 0) return null;

  return (
    <section className="space-y-4">
      {/* Section Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2.5 sm:p-3 bg-gradient-to-br from-yellow-100 to-amber-100 dark:from-yellow-900/30 dark:to-amber-900/30 rounded-xl shadow-sm">
            <TrendingUp className="h-5 w-5 sm:h-6 sm:w-6 text-yellow-600 dark:text-yellow-400" />
          </div>
          <div>
            <h2 className="text-base sm:text-xl font-bold">Vitrines Famosas</h2>
            <p className="text-xs sm:text-sm text-muted-foreground">As mais populares da cidade</p>
          </div>
        </div>
        {onViewAll && stores.length > maxItems && (
          <Button
            variant="ghost"
            size="sm"
            className="text-primary gap-1"
            onClick={onViewAll}
          >
            Ver todas
            <ChevronRight className="h-4 w-4" />
          </Button>
        )}
      </div>

      {/* Featured Stores Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
        {featuredStores.map((store) => (
          <FeaturedStoreCard
            key={store.id}
            slug={store.slug}
            name={store.name}
            description={store.description || undefined}
            logo_url={store.logo_url || undefined}
            banner_url={banners?.get(store.id)}
            business_segment={store.business_segment || undefined}
            city={store.city}
            citySlug={citySlug}
            rating={store.store_rating_average}
            ratingCount={store.store_rating_count}
          />
        ))}
      </div>
    </section>
  );
}

// Loading skeleton component
export function FeaturedStoresSkeleton() {
  return (
    <section className="space-y-4">
      <div className="flex items-center gap-3">
        <Skeleton className="h-12 w-12 rounded-xl" />
        <div>
          <Skeleton className="h-5 w-40" />
          <Skeleton className="h-4 w-32 mt-1" />
        </div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="aspect-[16/9] rounded-2xl" />
        ))}
      </div>
    </section>
  );
}
