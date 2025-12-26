import { useState, useMemo, memo, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { Store as StoreIcon, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useMarketplaceAuth } from "@/contexts/MarketplaceAuthContext";
import { SectionHeader, StoreLogo } from "./shared";

interface Store {
  id: string;
  slug: string;
  name: string;
  logo_url: string | null;
  business_segment: string | null;
  city: string;
  store_rating_average?: number | null;
  store_rating_count?: number | null;
}

interface OtherStoresSectionProps {
  stores: Store[];
  citySlug: string;
  cityName: string;
  initialCount?: number;
}

// Calculate popularity score for smart ordering
const calculatePopularityScore = (store: Store) => {
  const rating = store.store_rating_average || 0;
  const ratingCount = store.store_rating_count || 0;
  // Score = (rating * weight) + (log of review count * weight)
  return (rating * 2) + (Math.log(ratingCount + 1) * 1.5);
};

export const OtherStoresSection = memo(function OtherStoresSection({ 
  stores, 
  citySlug, 
  cityName,
  initialCount = 14, // 7 per row, 2 rows initially
}: OtherStoresSectionProps) {
  const navigate = useNavigate();
  const { requireAuth } = useMarketplaceAuth();
  const [showAll, setShowAll] = useState(false);

  // Apply smart ordering by popularity
  const sortedStores = useMemo(() => {
    return [...stores].sort((a, b) => {
      return calculatePopularityScore(b) - calculatePopularityScore(a);
    });
  }, [stores]);

  const displayedStores = showAll ? sortedStores : sortedStores.slice(0, initialCount);
  const hasMore = sortedStores.length > initialCount;

  const handleStoreClick = useCallback((storeSlug: string) => {
    requireAuth(() => {
      navigate(`/${citySlug}/${storeSlug}`);
    });
  }, [requireAuth, navigate, citySlug]);

  if (stores.length === 0) {
    return (
      <section className="space-y-4">
        <SectionHeader
          icon={StoreIcon}
          iconBgColor="from-muted to-muted/50"
          iconColor="text-muted-foreground"
          title="Outras Vitrines"
          subtitle={`Mais lojas em ${cityName}`}
        />
        <div className="text-center py-12 bg-muted/20 rounded-2xl border border-dashed border-border">
          <StoreIcon className="h-12 w-12 text-muted-foreground/40 mx-auto mb-3" />
          <p className="text-muted-foreground">Nenhuma loja adicional encontrada</p>
        </div>
      </section>
    );
  }

  return (
    <section className="space-y-4">
      {/* Section Header */}
      <SectionHeader
        icon={StoreIcon}
        iconBgColor="from-muted to-muted/50"
        iconColor="text-muted-foreground"
        title="Outras Vitrines"
        subtitle={`Mais lojas em ${cityName}`}
      />

      {/* Compact Store Grid - 7 columns on desktop with round logos */}
      <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-7 gap-3 sm:gap-4">
        {displayedStores.map((store) => (
          <button
            key={store.id}
            onClick={() => handleStoreClick(store.slug)}
            className="group flex flex-col items-center text-center py-2"
          >
            {/* Round Logo */}
            <StoreLogo
              logoUrl={store.logo_url}
              storeName={store.name}
              size="md"
              variant="circle"
              isHovered={false}
              className="group-hover:border-primary group-hover:shadow-md"
            />

            {/* Store Name */}
            <span className="mt-2 text-xs sm:text-sm font-medium line-clamp-2 w-16 sm:w-20 group-hover:text-primary transition-colors leading-tight">
              {store.name}
            </span>
          </button>
        ))}
      </div>

      {/* View More Button */}
      {hasMore && !showAll && (
        <div className="flex justify-center pt-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowAll(true)}
            className="gap-2 hover:shadow-md transition-shadow"
          >
            Ver mais lojas ({sortedStores.length - initialCount})
            <ChevronDown className="h-4 w-4" />
          </Button>
        </div>
      )}
    </section>
  );
});
