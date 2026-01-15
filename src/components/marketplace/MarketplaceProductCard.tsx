import { memo, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { Store, Tag } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { LazyImage } from "@/components/ui/lazy-image";
import { formatCurrency } from "@/lib/utils";
import { useMarketplaceAuth } from "@/contexts/MarketplaceAuthContext";
import { FavoriteButton } from "@/components/shared/FavoriteButton";

interface MarketplaceProductCardProps {
  productId: string;
  productName: string;
  productImage?: string;
  currentPrice: number;
  originalPrice?: number;
  discountActive?: boolean;
  storeName: string;
  storeSlug: string;
  storeLogo?: string;
  citySlug: string;
  categoryName?: string;
  isNew?: boolean;
  isPersonalized?: boolean;
}

export const MarketplaceProductCard = memo(function MarketplaceProductCard({
  productId,
  productName,
  productImage,
  currentPrice,
  originalPrice,
  discountActive,
  storeName,
  storeSlug,
  storeLogo,
  citySlug,
  categoryName,
  isNew,
  isPersonalized,
}: MarketplaceProductCardProps) {
  const navigate = useNavigate();
  const { requireAuth } = useMarketplaceAuth();
  
  const hasDiscount = discountActive && originalPrice && originalPrice > currentPrice;
  const discountPercent = hasDiscount
    ? Math.round(((originalPrice - currentPrice) / originalPrice) * 100)
    : 0;

  const handleClick = useCallback(() => {
    requireAuth(() => {
      // Navigate to the new architecture business profile page
      navigate(`/${citySlug}/negocio/${storeSlug}`);
    });
  }, [requireAuth, navigate, citySlug, storeSlug]);

  return (
    <div
      onClick={handleClick}
      className="group block bg-card rounded-2xl overflow-hidden shadow-sm hover:shadow-lg ring-1 ring-border/20 hover:ring-primary/30 hover:-translate-y-0.5 transition-all duration-300 ease-out border-0 cursor-pointer"
    >
      {/* Product Image */}
      <div className="relative aspect-[4/3] bg-muted overflow-hidden contain-layout">
        {productImage ? (
          <LazyImage
            src={productImage}
            alt={productName}
            className="group-hover:scale-110 transition-transform duration-500"
            aspectRatio="aspect-[4/3]"
            fallback={
              <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-muted to-muted/50">
                <Tag className="h-10 w-10 text-muted-foreground/30" />
              </div>
            }
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-muted to-muted/50">
            <Tag className="h-10 w-10 text-muted-foreground/30" />
          </div>
        )}

        {/* Gradient overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />

        {/* Favorite Button */}
        <div className="absolute top-2.5 right-2.5">
          <FavoriteButton productId={productId} size="sm" variant="overlay" />
        </div>

        {/* Discount Badge */}
        {hasDiscount && (
          <div className="absolute top-2.5 left-2.5">
            <Badge className="bg-destructive text-destructive-foreground font-bold px-2.5 py-1 text-xs shadow-lg rounded-lg">
              -{discountPercent}%
            </Badge>
          </div>
        )}

        {/* New Badge */}
        {isNew && !hasDiscount && !isPersonalized && (
          <div className="absolute top-2.5 left-2.5">
            <Badge className="bg-blue-500 text-white font-bold px-2.5 py-1 text-xs shadow-lg rounded-lg">
              Novo
            </Badge>
          </div>
        )}

        {/* Personalized Badge */}
        {isPersonalized && !hasDiscount && (
          <div className="absolute top-2.5 left-2.5">
            <Badge className="bg-amber-500 text-white font-bold px-2 py-1 text-[10px] shadow-lg rounded-lg flex items-center gap-1">
              <span className="text-xs">✨</span> Para você
            </Badge>
          </div>
        )}
      </div>

      {/* Product Info */}
      <div className="p-3 sm:p-4 space-y-2.5">
        <h3 className="font-semibold text-base sm:text-lg line-clamp-2 min-h-[2.75rem] group-hover:text-primary transition-colors leading-snug">
          {productName}
        </h3>

        {/* Price */}
        <div className="flex items-baseline gap-2 flex-wrap">
          {hasDiscount && (
            <span className="text-sm text-muted-foreground line-through">
              {formatCurrency(originalPrice)}
            </span>
          )}
          <span className={`text-lg sm:text-xl font-bold ${hasDiscount ? 'text-green-600 dark:text-green-500' : 'text-foreground'}`}>
            {formatCurrency(currentPrice)}
          </span>
        </div>

        {/* Store Info */}
        <div className="flex items-center gap-2 pt-2 border-t border-border/30">
          {storeLogo ? (
            <img
              src={storeLogo}
              alt={storeName}
              className="h-5 w-5 rounded-full object-cover ring-1 ring-border/50"
            />
          ) : (
            <div className="h-5 w-5 rounded-full bg-primary/10 flex items-center justify-center">
              <Store className="h-3 w-3 text-primary" />
            </div>
          )}
          <span className="text-xs text-muted-foreground truncate flex-1">
            {storeName}
          </span>
        </div>
      </div>
    </div>
  );
}, (prev, next) => 
  prev.productId === next.productId && 
  prev.currentPrice === next.currentPrice &&
  prev.discountActive === next.discountActive
);
