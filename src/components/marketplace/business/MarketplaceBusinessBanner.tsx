import { useState } from "react";
import { FavoriteButton } from "@/components/shared/FavoriteButton";
import { Skeleton } from "@/components/ui/skeleton";

interface MarketplaceBusinessBannerProps {
  bannerUrl: string | null;
  storeName: string;
  logoUrl?: string | null;
  storeId?: string;
}

export function MarketplaceBusinessBanner({ bannerUrl, storeName, logoUrl, storeId }: MarketplaceBusinessBannerProps) {
  const [bannerLoaded, setBannerLoaded] = useState(false);
  const [logoLoaded, setLogoLoaded] = useState(false);

  return (
    <div className="relative">
      {/* Banner Image */}
      <div className="relative w-full aspect-[16/7] sm:aspect-[16/5] rounded-2xl overflow-hidden">
        {bannerUrl ? (
          <>
            {!bannerLoaded && (
              <Skeleton className="absolute inset-0 w-full h-full" />
            )}
            <img
              src={bannerUrl}
              alt={`Banner de ${storeName}`}
              className={`w-full h-full object-cover transition-opacity duration-300 ${bannerLoaded ? "opacity-100" : "opacity-0"}`}
              loading="lazy"
              decoding="async"
              onLoad={() => setBannerLoaded(true)}
            />
          </>
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-primary/30 via-primary/20 to-secondary/20" />
        )}
        
        {/* Gradient overlay for better text contrast */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent" />
        
        {/* Favorite button */}
        {storeId && (
          <div className="absolute top-4 right-4">
            <FavoriteButton storeId={storeId} size="md" variant="overlay" />
          </div>
        )}
      </div>

      {/* Logo overlay - positioned at the bottom of the banner */}
      {logoUrl && (
        <div className="absolute -bottom-10 left-4 sm:left-6">
          <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl overflow-hidden bg-background shadow-lg border-4 border-background">
            {!logoLoaded && (
              <Skeleton className="w-full h-full" />
            )}
            <img
              src={logoUrl}
              alt={storeName}
              className={`w-full h-full object-cover transition-opacity duration-300 ${logoLoaded ? "opacity-100" : "opacity-0"}`}
              loading="lazy"
              decoding="async"
              onLoad={() => setLogoLoaded(true)}
            />
          </div>
        </div>
      )}
    </div>
  );
}
