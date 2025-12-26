import { Link } from "react-router-dom";
import { MapPin, Navigation } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { useNearbyStores, NearbyStore } from "@/hooks/useNearbyStores";
import { useUserZipCode } from "@/hooks/useUserZipCode";
import { HorizontalScroll } from "./shared/HorizontalScroll";
import { StoreLogo } from "./shared/StoreLogo";
import { SegmentBadge } from "./shared/SegmentBadge";

interface NearbyStoresSectionProps {
  cityName: string;
  citySlug: string;
  radiusKm?: number;
  maxItems?: number;
}

export function NearbyStoresSection({
  cityName,
  citySlug,
  radiusKm = 3,
  maxItems = 10,
}: NearbyStoresSectionProps) {
  const { zipCode, isLoading: isLoadingZipCode } = useUserZipCode();
  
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

  // Don't show section if user has no ZIP code
  if (!zipCode && !isLoadingZipCode) {
    return null;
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

  return (
    <section className="space-y-4">
      {/* Section Header */}
      <div className="flex items-center gap-3">
        <div className="flex items-center justify-center w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-primary/10 text-primary">
          <Navigation className="w-5 h-5 sm:w-6 sm:h-6" />
        </div>
        <div>
          <h2 className="text-base sm:text-xl font-bold">Vitrines Perto de Você</h2>
          <p className="text-xs sm:text-sm text-muted-foreground flex items-center gap-1">
            <MapPin className="w-3 h-3" />
            Até {radiusKm}km do seu CEP
          </p>
        </div>
      </div>

      {/* Stores Horizontal Scroll */}
      <HorizontalScroll>
        {stores.map((store) => (
          <NearbyStoreCard
            key={store.id}
            store={store}
            citySlug={citySlug}
          />
        ))}
      </HorizontalScroll>
    </section>
  );
}

// Individual store card component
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
      className="flex flex-col items-center gap-2 min-w-[80px] sm:min-w-[100px] group"
    >
      {/* Store Logo */}
      <div className="relative">
        <StoreLogo
          logoUrl={store.logo_url}
          storeName={store.name}
          size="md"
          className="group-hover:ring-2 group-hover:ring-primary/30 transition-all"
        />
        
        {/* Distance Badge */}
        <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 bg-primary text-primary-foreground text-[10px] font-medium px-1.5 py-0.5 rounded-full whitespace-nowrap shadow-sm">
          {store.distance_km.toFixed(1)} km
        </div>
      </div>

      {/* Store Name */}
      <span className="text-xs sm:text-sm font-medium text-center line-clamp-2 max-w-[80px] sm:max-w-[100px] group-hover:text-primary transition-colors">
        {store.name}
      </span>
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
          <Skeleton className="h-4 w-28 mt-1" />
        </div>
      </div>
      
      <div className="flex gap-4 overflow-hidden">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="flex flex-col items-center gap-2 min-w-[80px] sm:min-w-[100px]">
            <Skeleton className="w-14 h-14 sm:w-16 sm:h-16 rounded-full" />
            <Skeleton className="w-12 h-3" />
          </div>
        ))}
      </div>
    </section>
  );
}
