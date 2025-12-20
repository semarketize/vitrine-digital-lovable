import { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { Store as StoreIcon, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useMarketplaceAuth } from "@/contexts/MarketplaceAuthContext";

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

export function OtherStoresSection({ 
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

  const handleStoreClick = (storeSlug: string) => {
    requireAuth(() => {
      navigate(`/${citySlug}/${storeSlug}`);
    });
  };

  if (stores.length === 0) {
    return (
      <section className="space-y-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 sm:p-3 bg-gradient-to-br from-primary/10 to-primary/20 rounded-xl shadow-sm">
            <StoreIcon className="h-5 w-5 sm:h-6 sm:w-6 text-primary" />
          </div>
          <div>
            <h2 className="text-base sm:text-xl font-bold">Outras Vitrines</h2>
            <p className="text-xs sm:text-sm text-muted-foreground">Mais lojas em {cityName}</p>
          </div>
        </div>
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
      <div className="flex items-center gap-3">
        <div className="p-2.5 sm:p-3 bg-gradient-to-br from-primary/10 to-primary/20 rounded-xl shadow-sm">
          <StoreIcon className="h-5 w-5 sm:h-6 sm:w-6 text-primary" />
        </div>
        <div>
          <h2 className="text-base sm:text-xl font-bold">Outras Vitrines</h2>
          <p className="text-xs sm:text-sm text-muted-foreground">
            {stores.length} {stores.length === 1 ? "loja" : "lojas"} em {cityName}
          </p>
        </div>
      </div>

      {/* Compact Store Grid - 7 columns on desktop with round logos */}
      <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-7 gap-3 sm:gap-4">
        {displayedStores.map((store) => (
          <button
            key={store.id}
            onClick={() => handleStoreClick(store.slug)}
            className="group flex flex-col items-center text-center py-2"
          >
            {/* Round Logo */}
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full overflow-hidden border-2 border-border/50 shadow-sm group-hover:border-primary group-hover:shadow-md transition-all duration-200 bg-muted">
              {store.logo_url ? (
                <img
                  src={store.logo_url}
                  alt={store.name}
                  className="w-full h-full object-cover"
                  loading="lazy"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-muted to-muted/80">
                  <StoreIcon className="h-6 w-6 sm:h-8 sm:w-8 text-muted-foreground/40" />
                </div>
              )}
            </div>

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
            className="gap-2"
          >
            Ver mais lojas ({sortedStores.length - initialCount})
            <ChevronDown className="h-4 w-4" />
          </Button>
        </div>
      )}
    </section>
  );
}
