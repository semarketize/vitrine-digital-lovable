import { FavoriteButton } from "@/components/shared/FavoriteButton";

interface MarketplaceBusinessBannerProps {
  bannerUrl: string | null;
  storeName: string;
  logoUrl?: string | null;
  storeId?: string;
}

export function MarketplaceBusinessBanner({ bannerUrl, storeName, logoUrl, storeId }: MarketplaceBusinessBannerProps) {
  return (
    <div className="relative">
      {/* Banner Image */}
      <div className="relative w-full aspect-[16/7] sm:aspect-[16/5] rounded-2xl overflow-hidden">
        {bannerUrl ? (
          <img
            src={bannerUrl}
            alt={`Banner de ${storeName}`}
            className="w-full h-full object-cover"
          />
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
            <img
              src={logoUrl}
              alt={storeName}
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      )}
    </div>
  );
}
