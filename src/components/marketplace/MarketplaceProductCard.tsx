import { memo, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { Store, Tag, TrendingUp } from "lucide-react";
import { Badge } from "@/components/ui/badge";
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
  isTrending?: boolean;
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
  isTrending,
}: MarketplaceProductCardProps) {
  const navigate = useNavigate();
  const { requireAuth } = useMarketplaceAuth();
  
  const hasDiscount = discountActive && originalPrice && originalPrice > currentPrice;
  const discountPercent = hasDiscount
    ? Math.round(((originalPrice - currentPrice) / originalPrice) * 100)
    : 0;

  const handleClick = useCallback(() => {
    requireAuth(() => {
      navigate(`/${citySlug}/${storeSlug}`);
    });
  }, [requireAuth, navigate, citySlug, storeSlug]);

  return (
    <div
      onClick={handleClick}
      className="group block bg-card rounded-2xl overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300 hover:-translate-y-1 border border-border/40 cursor-pointer"
    >
      {/* Product Image */}
      <div className="relative aspect-[4/3] bg-muted overflow-hidden contain-layout">
        {productImage ? (
          <img
            src={productImage}
            alt={productName}
            className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
            loading="lazy"
            decoding="async"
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
        {isNew && !hasDiscount && !isTrending && (
          <div className="absolute top-2.5 left-2.5">
            <Badge className="bg-blue-500 text-white font-bold px-2.5 py-1 text-xs shadow-lg rounded-lg">
              Novo
            </Badge>
          </div>
        )}

        {/* Trending Badge */}
        {isTrending && !hasDiscount && !isNew && (
          <div className="absolute top-2.5 left-2.5">
            <Badge className="bg-gradient-to-r from-orange-500 to-red-500 text-white font-bold px-2.5 py-1 text-xs shadow-lg rounded-lg flex items-center gap-1">
              <TrendingUp className="h-3 w-3" />
              Em Alta
            </Badge>
          </div>
        )}
      </div>

      {/* Product Info */}
      <div className="p-3 sm:p-4 space-y-2">
        <h3 className="font-medium text-sm sm:text-base line-clamp-2 min-h-[2.5rem] group-hover:text-primary transition-colors leading-tight">
          {productName}
        </h3>

        {/* Price */}
        <div className="flex items-baseline gap-2 flex-wrap">
          {hasDiscount && (
            <span className="text-xs text-muted-foreground line-through">
              {formatCurrency(originalPrice)}
            </span>
          )}
          <span className={`text-base sm:text-lg font-bold ${hasDiscount ? 'text-green-600 dark:text-green-500' : 'text-foreground'}`}>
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
  prev.discountActive === next.discountActive &&
  prev.isTrending === next.isTrending
);
