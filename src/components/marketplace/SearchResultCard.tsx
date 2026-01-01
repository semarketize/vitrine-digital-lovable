import { Link } from "react-router-dom";
import { Star, Store, MapPin } from "lucide-react";
import { SearchResult } from "@/hooks/useMarketplaceSearch";
import { useMarketplace } from "@/contexts/MarketplaceContext";
import { LazyImage } from "@/components/ui/lazy-image";
import { cn } from "@/lib/utils";

interface SearchResultCardProps {
  result: SearchResult;
}

export function SearchResultCard({ result }: SearchResultCardProps) {
  const { selectedCitySlug } = useMarketplace();
  
  const isProduct = result.result_type === 'product';
  
  // Navigate to marketplace business page (both products and stores go to /negocio/)
  // Fallback to home if no city is selected
  const linkPath = selectedCitySlug
    ? `/${selectedCitySlug}/negocio/${result.store_slug}`
    : "/";

  const hasDiscount = isProduct && result.original_price && result.original_price > (result.price || 0);
  const discountPercent = hasDiscount
    ? Math.round(((result.original_price! - (result.price || 0)) / result.original_price!) * 100)
    : 0;

  const fallbackContent = (
    <div className="w-full h-full flex items-center justify-center">
      <Store className="h-8 w-8 text-muted-foreground" />
    </div>
  );

  return (
    <Link
      to={linkPath}
      className="group flex gap-4 p-4 bg-background border border-border rounded-xl hover:border-primary/50 hover:shadow-md transition-all duration-200"
    >
      {/* Image */}
      <div className="relative w-24 h-24 sm:w-32 sm:h-32 flex-shrink-0 rounded-lg overflow-hidden bg-muted">
        {result.image_url ? (
          <LazyImage
            src={result.image_url}
            alt={result.name}
            className="group-hover:scale-105 transition-transform duration-300"
            fallback={fallbackContent}
          />
        ) : (
          fallbackContent
        )}
        
        {/* Discount badge */}
        {hasDiscount && (
          <span className="absolute top-1 left-1 bg-destructive text-destructive-foreground text-xs font-bold px-1.5 py-0.5 rounded">
            -{discountPercent}%
          </span>
        )}
        
        {/* Type badge */}
        {!isProduct && (
          <span className="absolute bottom-1 left-1 bg-primary text-primary-foreground text-xs font-medium px-2 py-0.5 rounded-full">
            Loja
          </span>
        )}
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0 flex flex-col justify-between">
        <div>
          {/* Category/Segment */}
          {result.category_name && (
            <span className="text-xs text-muted-foreground uppercase tracking-wide">
              {result.category_name}
            </span>
          )}
          
          {/* Name */}
          <h3 className="font-semibold text-foreground line-clamp-2 group-hover:text-primary transition-colors">
            {result.name}
          </h3>
          
          {/* Description */}
          {result.description && (
            <p className="text-sm text-muted-foreground line-clamp-2 mt-1">
              {result.description}
            </p>
          )}
          
          {/* Store info (for products) */}
          {isProduct && result.store_name && (
            <div className="flex items-center gap-1 mt-1.5 text-xs text-muted-foreground">
              <Store className="h-3 w-3" />
              <span>{result.store_name}</span>
            </div>
          )}
          
          {/* City (for stores) */}
          {!isProduct && result.city && (
            <div className="flex items-center gap-1 mt-1.5 text-xs text-muted-foreground">
              <MapPin className="h-3 w-3" />
              <span>{result.city}</span>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-end justify-between mt-2">
          {/* Price (for products) */}
          {isProduct && result.price !== null && (
            <div className="flex flex-col">
              {hasDiscount && (
                <span className="text-xs text-muted-foreground line-through">
                  R$ {result.original_price?.toFixed(2).replace('.', ',')}
                </span>
              )}
              <span className={cn(
                "font-bold",
                hasDiscount ? "text-destructive" : "text-foreground"
              )}>
                R$ {result.price.toFixed(2).replace('.', ',')}
              </span>
            </div>
          )}
          
          {/* Rating */}
          {result.rating !== null && result.rating > 0 && (
            <div className="flex items-center gap-1">
              <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
              <span className="text-sm font-medium">{result.rating.toFixed(1)}</span>
            </div>
          )}
        </div>
      </div>
    </Link>
  );
}
