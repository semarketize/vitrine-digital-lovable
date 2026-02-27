import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { ChevronRight, Store } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { FeaturedStoreCard } from "./FeaturedStoreCard";
import { SectionHeader } from "./shared/SectionHeader";
import { QueryErrorState } from "./shared/QueryErrorState";

interface Store {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  logo_url: string | null;
  business_segment: string | null;
  city: string;
  neighborhood: string | null;
  store_rating_average: number | null;
  store_rating_count: number | null;
  whatsapp: string | null;
}

interface FeaturedStoresSectionProps {
  cityName: string;
  citySlug: string;
  maxItems?: number;
  onViewAll?: () => void;
}

// Calculate popularity score for smart ordering
const calculatePopularityScore = (store: Store) => {
  const rating = store.store_rating_average || 0;
  const ratingCount = store.store_rating_count || 0;
  // Score = (rating * weight) + (log of review count * weight)
  return (rating * 2) + (Math.log(ratingCount + 1) * 1.5);
};

export function FeaturedStoresSection({ 
  cityName, 
  citySlug, 
  maxItems = 6,
  onViewAll,
}: FeaturedStoresSectionProps) {
  
  // Fetch featured stores from curated table
  const { data: featuredStoresData, isLoading, isError, refetch } = useQuery({
    queryKey: ["featured-stores-marketplace", cityName],
    queryFn: async () => {
      // First get featured store IDs that are active
      const { data: featuredData, error: featuredError } = await supabase
        .from("featured_stores")
        .select(`
          store_id,
          display_order,
          stores!inner (
            id, slug, name, description, logo_url, business_segment, city, neighborhood,
            store_rating_average, store_rating_count, whatsapp,
            marketplace_store_profiles!inner(is_published)
          )
        `)
        .eq("is_active", true)
        .eq("stores.city", cityName)
        .eq("stores.marketplace_store_profiles.is_published", true)
        .order("display_order", { ascending: true })
        .limit(maxItems);

      if (featuredError) {
        console.error("Error fetching featured stores:", featuredError);
        throw featuredError;
      }

      return featuredData?.map((f: any) => ({
        id: f.stores.id,
        slug: f.stores.slug,
        name: f.stores.name,
        description: f.stores.description,
        logo_url: f.stores.logo_url,
        business_segment: f.stores.business_segment,
        city: f.stores.city,
        neighborhood: f.stores.neighborhood,
        store_rating_average: f.stores.store_rating_average,
        store_rating_count: f.stores.store_rating_count,
        whatsapp: f.stores.whatsapp,
      })) || [];
    },
    staleTime: 1000 * 60 * 5,
    retry: 2,
  });

  // Fetch banners for featured stores
  const storeIds = featuredStoresData?.map(s => s.id) || [];
  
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

  // Apply smart ordering by popularity
  const sortedStores = [...(featuredStoresData || [])].sort((a, b) => {
    return calculatePopularityScore(b) - calculatePopularityScore(a);
  });

  if (isLoading) {
    return <FeaturedStoresSkeleton />;
  }

  if (isError) {
    return (
      <section className="space-y-4">
        <SectionHeader
          icon={Store}
          iconBgColor="from-primary/10 to-primary/5"
          iconColor="text-primary"
          title="Vitrines Perto de você"
          subtitle="As mais populares da cidade"
        />
        <QueryErrorState
          variant="inline"
          title="Erro ao carregar vitrines"
          description="Não foi possível buscar as lojas em destaque."
          onRetry={() => refetch()}
        />
      </section>
    );
  }

  if (sortedStores.length === 0) return null;

  return (
    <section className="space-y-4">
      {/* Section Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base sm:text-xl font-bold">Vitrines Perto de você</h2>
          <p className="text-xs sm:text-sm text-muted-foreground">As mais populares da cidade</p>
        </div>
        {onViewAll && sortedStores.length >= maxItems && (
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

      {/* Featured Stores Grid - 3 columns on desktop */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
        {sortedStores.map((store) => (
          <FeaturedStoreCard
            key={store.id}
            storeId={store.id}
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
            whatsapp={store.whatsapp || undefined}
            neighborhood={store.neighborhood || undefined}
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
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} className="aspect-[16/9] rounded-2xl" />
        ))}
      </div>
    </section>
  );
}
