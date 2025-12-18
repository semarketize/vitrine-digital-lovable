import { useState } from "react";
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

export function OtherStoresSection({ 
  stores, 
  citySlug, 
  cityName,
  initialCount = 8,
}: OtherStoresSectionProps) {
  const navigate = useNavigate();
  const { requireAuth } = useMarketplaceAuth();
  const [showAll, setShowAll] = useState(false);
  
  const displayedStores = showAll ? stores : stores.slice(0, initialCount);
  const hasMore = stores.length > initialCount;

  const handleStoreClick = (storeSlug: string) => {
    requireAuth(() => {
      navigate(`/${citySlug}/store/${storeSlug}`);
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

      {/* Compact Store Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
        {displayedStores.map((store) => (
          <button
            key={store.id}
            onClick={() => handleStoreClick(store.slug)}
            className="group flex items-center gap-3 p-3 bg-card rounded-xl border border-border/40 hover:shadow-md hover:border-primary/30 transition-all duration-200 text-left"
          >
            {/* Logo */}
            <div className="flex-shrink-0 w-10 h-10 rounded-lg bg-muted overflow-hidden border border-border/50">
              {store.logo_url ? (
                <img
                  src={store.logo_url}
                  alt={store.name}
                  className="w-full h-full object-cover"
                  loading="lazy"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center">
                  <StoreIcon className="h-4 w-4 text-muted-foreground/40" />
                </div>
              )}
            </div>

            {/* Info */}
            <div className="flex-1 min-w-0">
              <h3 className="font-medium text-sm line-clamp-1 group-hover:text-primary transition-colors">
                {store.name}
              </h3>
              {store.business_segment && (
                <p className="text-[10px] text-muted-foreground truncate">
                  {store.business_segment}
                </p>
              )}
            </div>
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
            Ver mais lojas
            <ChevronDown className="h-4 w-4" />
          </Button>
        </div>
      )}
    </section>
  );
}
