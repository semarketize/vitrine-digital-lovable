import { useState } from "react";
import { Link } from "react-router-dom";
import { MapPin, Navigation, ChevronRight, Star, Loader2, Search } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useNearbyStores, NearbyStore } from "@/hooks/useNearbyStores";
import { useUserZipCode } from "@/hooks/useUserZipCode";
import { StoreLogo } from "./shared/StoreLogo";
import { SegmentBadge } from "./shared/SegmentBadge";

interface NearbyStoresSectionProps {
  cityName: string;
  citySlug: string;
  radiusKm?: number;
  maxItems?: number;
}

const STORES_PER_PAGE = 4;

// Format CEP with mask (12345678 -> 12345-678)
function formatCepInput(value: string): string {
  const digits = value.replace(/\D/g, "").slice(0, 8);
  if (digits.length <= 5) return digits;
  return `${digits.slice(0, 5)}-${digits.slice(5)}`;
}

// CEP Input Card Component
function CepInputCard({
  onSubmit,
  radiusKm,
}: {
  onSubmit: (cep: string) => Promise<void>;
  radiusKm: number;
}) {
  const [cep, setCep] = useState("");
  const [isSearching, setIsSearching] = useState(false);

  const handleSubmit = async () => {
    const cleanCep = cep.replace(/\D/g, "");
    if (cleanCep.length !== 8) return;
    
    setIsSearching(true);
    try {
      await onSubmit(cleanCep);
    } finally {
      setIsSearching(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      handleSubmit();
    }
  };

  const isValidCep = cep.replace(/\D/g, "").length === 8;

  return (
    <section className="space-y-4">
      {/* Section Header */}
      <div className="flex items-center gap-3">
        <div className="flex items-center justify-center w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-emerald-500/10 text-emerald-600">
          <Navigation className="w-5 h-5 sm:w-6 sm:h-6" />
        </div>
        <div>
          <h2 className="text-base sm:text-xl font-bold">Vitrines Perto de Você</h2>
          <p className="text-xs sm:text-sm text-muted-foreground">
            Descubra lojas em até {radiusKm}km
          </p>
        </div>
      </div>

      {/* CEP Input Card */}
      <div className="p-4 sm:p-6 rounded-xl bg-gradient-to-br from-emerald-500/5 via-emerald-500/5 to-background border border-emerald-500/20">
        <div className="flex items-center gap-2 mb-3">
          <MapPin className="w-4 h-4 text-emerald-600" />
          <p className="text-sm font-medium text-foreground">
            Digite seu CEP para ver lojas próximas
          </p>
        </div>
        
        <div className="flex gap-2">
          <Input
            placeholder="00000-000"
            value={cep}
            onChange={(e) => setCep(formatCepInput(e.target.value))}
            onKeyDown={handleKeyDown}
            className="flex-1 h-11 border-emerald-500/30 focus-visible:ring-emerald-500/50"
            maxLength={9}
          />
          <Button
            onClick={handleSubmit}
            disabled={isSearching || !isValidCep}
            className="h-11 px-4 bg-emerald-600 hover:bg-emerald-700 text-white"
          >
            {isSearching ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <>
                <Search className="w-4 h-4 mr-2" />
                Buscar
              </>
            )}
          </Button>
        </div>
      </div>
    </section>
  );
}

export function NearbyStoresSection({
  cityName,
  citySlug,
  radiusKm = 3,
  maxItems = 12,
}: NearbyStoresSectionProps) {
  const { zipCode, setZipCode, isLoading: isLoadingZipCode } = useUserZipCode();
  const [visibleCount, setVisibleCount] = useState(STORES_PER_PAGE);
  
  const {
    stores,
    isLoading,
    isGeocodingUser,
    userCoordinates,
  } = useNearbyStores(zipCode, {
    radiusKm,
    maxResults: maxItems,
    cityName,
    enabled: !!zipCode,
  });

  // Show CEP input if user has no ZIP code
  if (!zipCode && !isLoadingZipCode) {
    return <CepInputCard onSubmit={setZipCode} radiusKm={radiusKm} />;
  }

  // Show skeleton while loading
  if (isLoading || isLoadingZipCode || isGeocodingUser) {
    return <NearbyStoresSkeleton />;
  }

  // Don't show if no user coordinates (geocoding failed)
  if (!userCoordinates) {
    return null;
  }

  // Don't show if no nearby stores found
  if (stores.length === 0) {
    return null;
  }

  const visibleStores = stores.slice(0, visibleCount);
  const remainingCount = stores.length - visibleCount;
  const hasMore = remainingCount > 0;

  // Format CEP for display (44085052 -> 44.085-052)
  const formattedCep = zipCode
    ? `${zipCode.slice(0, 2)}.${zipCode.slice(2, 5)}-${zipCode.slice(5)}`
    : "";

  const handleShowMore = () => {
    setVisibleCount((prev) => Math.min(prev + STORES_PER_PAGE, stores.length));
  };

  return (
    <section className="space-y-4">
      {/* Section Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex items-center justify-center w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-emerald-500/10 text-emerald-600">
            <Navigation className="w-5 h-5 sm:w-6 sm:h-6" />
          </div>
          <div>
            <h2 className="text-base sm:text-xl font-bold">Vitrines Perto de Você</h2>
            <p className="text-xs sm:text-sm text-muted-foreground flex items-center gap-1">
              <MapPin className="w-3 h-3" />
              Até {radiusKm}km do CEP {formattedCep}
            </p>
          </div>
        </div>
      </div>

      {/* Stores Grid - 2x2 layout */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {visibleStores.map((store) => (
          <NearbyStoreCard
            key={store.id}
            store={store}
            citySlug={citySlug}
          />
        ))}
      </div>

      {/* Ver mais button */}
      {hasMore && (
        <div className="flex justify-center pt-2">
          <Button
            variant="outline"
            onClick={handleShowMore}
            className="group gap-2 border-emerald-500/30 text-emerald-600 hover:bg-emerald-500/10 hover:text-emerald-700 hover:border-emerald-500/50"
          >
            Ver mais
            <span className="text-xs text-muted-foreground">
              ({remainingCount} {remainingCount === 1 ? "restante" : "restantes"})
            </span>
            <ChevronRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
          </Button>
        </div>
      )}
    </section>
  );
}

// Horizontal store card component
function NearbyStoreCard({
  store,
  citySlug,
}: {
  store: NearbyStore;
  citySlug: string;
}) {
  return (
    <Link
      to={`/${citySlug}/loja/${store.slug}`}
      className="flex items-center gap-3 p-3 rounded-xl bg-gradient-to-r from-emerald-500/5 via-background to-background border border-border/50 hover:border-emerald-500/30 hover:shadow-md hover:shadow-emerald-500/5 transition-all group"
    >
      {/* Store Logo with green ring */}
      <div className="relative flex-shrink-0">
        <StoreLogo
          logoUrl={store.logo_url}
          storeName={store.name}
          size="md"
          className="ring-2 ring-emerald-500/20 group-hover:ring-emerald-500/40 transition-all"
        />
      </div>

      {/* Store Info */}
      <div className="flex-1 min-w-0">
        <h3 className="font-semibold text-sm sm:text-base truncate group-hover:text-emerald-600 transition-colors">
          {store.name}
        </h3>
        <div className="flex items-center gap-2 mt-0.5">
          {store.business_segment && (
            <SegmentBadge segment={store.business_segment} />
          )}
          {store.store_rating_average && store.store_rating_average > 0 && (
            <div className="flex items-center gap-0.5 text-xs text-muted-foreground">
              <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
              <span>{store.store_rating_average.toFixed(1)}</span>
            </div>
          )}
        </div>
      </div>

      {/* Distance Badge - Green highlighted */}
      <div className="flex-shrink-0 flex items-center gap-1 bg-emerald-500/10 text-emerald-600 px-2.5 py-1.5 rounded-full border border-emerald-500/20">
        <MapPin className="w-3 h-3 animate-pulse" />
        <span className="font-bold text-sm whitespace-nowrap">
          {store.distance_km.toFixed(1)} km
        </span>
      </div>
    </Link>
  );
}

// Loading skeleton
function NearbyStoresSkeleton() {
  return (
    <section className="space-y-4">
      <div className="flex items-center gap-3">
        <Skeleton className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl" />
        <div>
          <Skeleton className="h-5 w-44" />
          <Skeleton className="h-4 w-32 mt-1" />
        </div>
      </div>
      
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="flex items-center gap-3 p-3 rounded-xl border border-border/50">
            <Skeleton className="w-14 h-14 rounded-full flex-shrink-0" />
            <div className="flex-1 min-w-0">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-3 w-16 mt-1.5" />
            </div>
            <Skeleton className="h-8 w-16 rounded-full flex-shrink-0" />
          </div>
        ))}
      </div>
    </section>
  );
}
