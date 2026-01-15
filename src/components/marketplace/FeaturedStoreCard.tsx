import { memo, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { Store, Star, MapPin } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { LazyImage } from "@/components/ui/lazy-image";
import { useMarketplaceAuth } from "@/contexts/MarketplaceAuthContext";
import { SegmentBadge } from "./shared";

interface FeaturedStoreCardProps {
  slug: string;
  name: string;
  description?: string;
  logo_url?: string;
  banner_url?: string;
  business_segment?: string;
  city: string;
  citySlug: string;
  rating?: number | null;
  ratingCount?: number | null;
  isNew?: boolean;
  listingType?: 'store' | 'business';
  isPreferred?: boolean;
}

export const FeaturedStoreCard = memo(function FeaturedStoreCard({
  slug,
  name,
  description,
  logo_url,
  banner_url,
  business_segment,
  city,
  citySlug,
  rating,
  ratingCount,
  isNew,
  listingType = 'store',
  isPreferred,
}: FeaturedStoreCardProps) {
  const navigate = useNavigate();
  const { requireAuth } = useMarketplaceAuth();
  
  // Only show rating if store has real reviews
  const hasRating = rating !== null && rating !== undefined && ratingCount && ratingCount > 0;

  const handleClick = useCallback(() => {
    requireAuth(() => {
      // All marketplace profiles now use the business route (new architecture)
      navigate(`/${citySlug}/negocio/${slug}`);
    });
  }, [requireAuth, navigate, citySlug, slug]);

  const imageSrc = banner_url || logo_url;
  const fallbackContent = (
    <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-primary/10 to-primary/5">
      <Store className="h-16 w-16 text-muted-foreground/20" />
    </div>
  );

  return (
    <div
      onClick={handleClick}
      className="group relative block bg-card rounded-2xl overflow-hidden shadow-sm hover:shadow-lg ring-1 ring-border/20 hover:ring-primary/30 hover:-translate-y-0.5 transition-all duration-300 ease-out cursor-pointer"
    >
      {/* Banner Image */}
      <div className="relative aspect-[16/9] bg-gradient-to-br from-muted to-muted/50 overflow-hidden contain-layout">
        {imageSrc ? (
          <LazyImage
            src={imageSrc}
            alt={name}
            className="group-hover:scale-105 transition-transform duration-500"
            aspectRatio="aspect-[16/9]"
            fallback={fallbackContent}
          />
        ) : (
          fallbackContent
        )}

        {/* Gradient overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />

        {/* Logo overlay - bottom left */}
        <div className="absolute bottom-3 left-3 flex items-center gap-3">
          <div className="w-12 h-12 rounded-full bg-background border-2 border-background shadow-lg overflow-hidden flex-shrink-0">
            {logo_url ? (
              <img
                src={logo_url}
                alt={name}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-muted">
                <Store className="h-5 w-5 text-muted-foreground/50" />
              </div>
            )}
          </div>
          <div className="text-white">
            <h3 className="font-bold text-base sm:text-lg line-clamp-1 drop-shadow-lg">
              {name}
            </h3>
            {business_segment && (
              <SegmentBadge segment={business_segment} variant="overlay" className="mt-0.5" />
            )}
          </div>
        </div>

        {/* New badge - top left */}
        {isNew && !isPreferred && (
          <div className="absolute top-3 left-3 z-10">
            <Badge className="bg-emerald-500 text-white text-xs shadow-lg rounded-lg px-2.5 py-1 border-0">
              Novidade
            </Badge>
          </div>
        )}

        {/* Preferred badge - top left */}
        {isPreferred && (
          <div className="absolute top-3 left-3 z-10">
            <Badge className="bg-amber-500 text-white text-xs shadow-lg rounded-lg px-2 py-1 border-0 flex items-center gap-1">
              <span>✨</span> Para você
            </Badge>
          </div>
        )}

        {/* Rating - top right - only show if store has reviews */}
        {hasRating && (
          <div className="absolute top-3 right-3">
            <Badge variant="secondary" className="bg-primary text-primary-foreground text-xs shadow-lg rounded-lg px-2.5 py-1">
              <Star className="h-3.5 w-3.5 mr-1 fill-yellow-400 text-yellow-400" />
              {rating?.toFixed(1)}
            </Badge>
          </div>
        )}
      </div>

      {/* Store Info - Compact footer */}
      <div className="p-3 sm:p-4">
        {description && (
          <p className="text-xs sm:text-sm text-muted-foreground line-clamp-2 leading-relaxed">
            {description}
          </p>
        )}
        <div className="flex items-center gap-1 text-[10px] sm:text-xs text-muted-foreground mt-2">
          <MapPin className="h-3 w-3" />
          <span>{city}</span>
        </div>
      </div>
    </div>
  );
}, (prev, next) => 
  prev.slug === next.slug && 
  prev.rating === next.rating &&
  prev.isNew === next.isNew
);
