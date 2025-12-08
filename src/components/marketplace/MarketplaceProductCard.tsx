import { Link } from "react-router-dom";
import { Store, Tag, Percent, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { formatCurrency } from "@/lib/utils";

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
}

export function MarketplaceProductCard({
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
}: MarketplaceProductCardProps) {
  const hasDiscount = discountActive && originalPrice && originalPrice > currentPrice;
  const discountPercent = hasDiscount
    ? Math.round(((originalPrice - currentPrice) / originalPrice) * 100)
    : 0;

  return (
    <Link
      to={`/${citySlug}/store/${storeSlug}?product=${productId}`}
      className="group block bg-card rounded-xl sm:rounded-2xl overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300 hover:-translate-y-1 border border-border/30 hover:border-primary/20"
    >
      {/* Product Image - Square aspect ratio */}
      <div className="relative aspect-square bg-muted overflow-hidden">
        {productImage ? (
          <img
            src={productImage}
            alt={productName}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            loading="lazy"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-muted to-muted/50">
            <Tag className="h-10 w-10 sm:h-12 sm:w-12 text-muted-foreground/20" />
          </div>
        )}

        {/* Discount Ribbon */}
        {hasDiscount && (
          <div className="absolute top-0 left-0">
            <div className="bg-destructive text-destructive-foreground font-bold px-2.5 sm:px-3 py-1 sm:py-1.5 text-xs sm:text-sm shadow-lg rounded-br-xl flex items-center gap-1">
              <Percent className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
              -{discountPercent}%
            </div>
          </div>
        )}

        {/* New Badge */}
        {isNew && !hasDiscount && (
          <div className="absolute top-2 left-2">
            <Badge className="bg-primary text-primary-foreground font-semibold px-2 py-0.5 text-[10px] sm:text-xs shadow-lg rounded-full">
              <Sparkles className="h-2.5 w-2.5 sm:h-3 sm:w-3 mr-0.5" />
              Novo
            </Badge>
          </div>
        )}

        {/* Quick view overlay */}
        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/5 transition-colors duration-300" />
      </div>

      {/* Product Info */}
      <div className="p-2.5 sm:p-3.5 space-y-1.5 sm:space-y-2">
        {/* Store mini info */}
        <div className="flex items-center gap-1.5">
          {storeLogo ? (
            <img
              src={storeLogo}
              alt={storeName}
              className="h-4 w-4 sm:h-5 sm:w-5 rounded-full object-cover ring-1 ring-border/50"
            />
          ) : (
            <div className="h-4 w-4 sm:h-5 sm:w-5 rounded-full bg-primary/10 flex items-center justify-center">
              <Store className="h-2 w-2 sm:h-2.5 sm:w-2.5 text-primary" />
            </div>
          )}
          <span className="text-[10px] sm:text-xs text-muted-foreground truncate">
            {storeName}
          </span>
        </div>

        {/* Product name */}
        <h3 className="font-medium text-xs sm:text-sm line-clamp-2 min-h-[2rem] sm:min-h-[2.5rem] group-hover:text-primary transition-colors leading-tight">
          {productName}
        </h3>

        {/* Price section */}
        <div className="flex flex-col gap-0.5">
          {hasDiscount && (
            <span className="text-[10px] sm:text-xs text-muted-foreground line-through">
              {formatCurrency(originalPrice)}
            </span>
          )}
          <span className={`text-base sm:text-lg font-bold tracking-tight ${hasDiscount ? 'text-destructive' : 'text-foreground'}`}>
            {formatCurrency(currentPrice)}
          </span>
        </div>
      </div>
    </Link>
  );
}
