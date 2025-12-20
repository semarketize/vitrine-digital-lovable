import { useNavigate } from "react-router-dom";
import { Sparkles, Store as StoreIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { useMarketplaceAuth } from "@/contexts/MarketplaceAuthContext";

interface Store {
  id: string;
  slug: string;
  name: string;
  logo_url: string | null;
  business_segment: string | null;
  city: string;
  created_at: string | null;
  store_rating_average?: number | null;
  store_rating_count?: number | null;
}

interface NewStoresSectionProps {
  stores: Store[];
  citySlug: string;
  cityName: string;
}

export function NewStoresSection({ 
  stores, 
  citySlug, 
  cityName,
}: NewStoresSectionProps) {
  const navigate = useNavigate();
  const { requireAuth } = useMarketplaceAuth();

  // Filter stores created in the last 30 days
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
  
  const newStores = stores.filter(store => {
    if (!store.created_at) return false;
    return new Date(store.created_at) >= thirtyDaysAgo;
  }).slice(0, 8); // Limit to 8 stores

  const handleStoreClick = (storeSlug: string) => {
    requireAuth(() => {
      navigate(`/${citySlug}/${storeSlug}`);
    });
  };

  if (newStores.length === 0) return null;

  return (
    <section className="space-y-4">
      {/* Section Header */}
      <div className="flex items-center gap-3">
        <div className="p-2.5 sm:p-3 bg-gradient-to-br from-emerald-100 to-green-100 dark:from-emerald-900/30 dark:to-green-900/30 rounded-xl shadow-sm">
          <Sparkles className="h-5 w-5 sm:h-6 sm:w-6 text-emerald-600 dark:text-emerald-400" />
        </div>
        <div>
          <h2 className="text-base sm:text-xl font-bold">Novas Vitrines na sua Cidade</h2>
          <p className="text-xs sm:text-sm text-muted-foreground">
            Negócios novos em {cityName}
          </p>
        </div>
      </div>

      {/* New Stores Horizontal Scroll */}
      <div className="flex gap-4 overflow-x-auto pb-2 scrollbar-hide -mx-4 px-4 sm:mx-0 sm:px-0">
        {newStores.map((store) => (
          <button
            key={store.id}
            onClick={() => handleStoreClick(store.slug)}
            className="group flex flex-col items-center text-center flex-shrink-0"
          >
            {/* Logo Circle with New Badge */}
            <div className="relative">
              <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-full overflow-hidden border-2 border-emerald-200 dark:border-emerald-800 shadow-md group-hover:border-emerald-500 group-hover:shadow-lg transition-all duration-200">
                {store.logo_url ? (
                  <img
                    src={store.logo_url}
                    alt={store.name}
                    className="w-full h-full object-cover"
                    loading="lazy"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-emerald-50 to-emerald-100 dark:from-emerald-900/50 dark:to-emerald-800/50">
                    <StoreIcon className="h-8 w-8 text-emerald-400" />
                  </div>
                )}
              </div>
              
              {/* New Badge */}
              <Badge className="absolute -top-1 -right-1 bg-emerald-500 text-white text-[10px] px-1.5 py-0.5 shadow-md">
                🆕 Novo
              </Badge>
            </div>

            {/* Store Name */}
            <span className="mt-2 text-xs sm:text-sm font-medium line-clamp-2 w-20 sm:w-24 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
              {store.name}
            </span>

            {/* Business Segment */}
            {store.business_segment && (
              <span className="text-[10px] text-muted-foreground truncate w-20 sm:w-24">
                {store.business_segment}
              </span>
            )}
          </button>
        ))}
      </div>
    </section>
  );
}
