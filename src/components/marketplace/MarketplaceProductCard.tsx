import { Link } from "react-router-dom";
import { Store, Tag, Percent } from "lucide-react";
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
      className="group block bg-card border border-border rounded-xl overflow-hidden hover:shadow-lg transition-all duration-300 hover:border-primary/50 hover:-translate-y-1"
    >
      {/* Product Image */}
      <div className="relative aspect-square bg-muted overflow-hidden">
        {productImage ? (
          <img
            src={productImage}
            alt={productName}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
            loading="lazy"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-primary/5 to-primary/10">
            <Tag className="h-12 w-12 text-primary/30" />
          </div>
        )}

        {/* Discount Badge */}
        {hasDiscount && (
          <div className="absolute top-2 left-2">
            <Badge className="bg-destructive text-destructive-foreground font-bold px-2 py-1 text-xs shadow-md">
              <Percent className="h-3 w-3 mr-1" />
              -{discountPercent}%
            </Badge>
          </div>
        )}

        {/* New Badge */}
        {isNew && !hasDiscount && (
          <div className="absolute top-2 left-2">
            <Badge className="bg-blue-500 text-white font-bold px-2 py-1 text-xs shadow-md">
              Novo
            </Badge>
          </div>
        )}

        {/* Category Badge */}
        {categoryName && (
          <div className="absolute top-2 right-2">
            <Badge variant="secondary" className="text-xs bg-background/90 backdrop-blur-sm">
              {categoryName}
            </Badge>
          </div>
        )}
      </div>

      {/* Product Info */}
      <div className="p-3 space-y-2">
        <h3 className="font-medium text-sm line-clamp-2 min-h-[2.5rem] group-hover:text-primary transition-colors">
          {productName}
        </h3>

        {/* Price */}
        <div className="flex items-baseline gap-2">
          {hasDiscount && (
            <span className="text-xs text-muted-foreground line-through">
              R$ {formatCurrency(originalPrice)}
            </span>
          )}
          <span className={`font-bold ${hasDiscount ? 'text-destructive' : 'text-foreground'}`}>
            R$ {formatCurrency(currentPrice)}
          </span>
        </div>

        {/* Store Info */}
        <div className="flex items-center gap-2 pt-2 border-t border-border/50">
          {storeLogo ? (
            <img
              src={storeLogo}
              alt={storeName}
              className="h-5 w-5 rounded-full object-cover"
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
    </Link>
  );
}
