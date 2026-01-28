import { Heart } from "lucide-react";
import { Link } from "react-router-dom";
import { useRecommendations } from "@/hooks/useRecommendations";
import { sortProductImages } from "@/lib/productUtils";
import { Skeleton } from "@/components/ui/skeleton";
import { FavoriteButton } from "@/components/shared/FavoriteButton";
import { LazyImage } from "@/components/ui/lazy-image";

interface BasedOnFavoritesProps {
  storeId?: string;
  storeSlug?: string;
  excludeProductIds?: string[];
  limit?: number;
  className?: string;
}

export function BasedOnFavorites({
  storeId,
  storeSlug,
  excludeProductIds = [],
  limit = 8,
  className = "",
}: BasedOnFavoritesProps) {
  const { basedOnFavorites, isLoading, hasBasedOnFavorites } = useRecommendations({
    storeId,
    excludeProductIds,
    limit,
  });

  if (isLoading) {
    return (
      <section className={`mt-8 border-t border-border pt-6 ${className}`}>
        <div className="flex items-center gap-3 mb-4">
          <Skeleton className="h-10 w-10 rounded-xl" />
          <Skeleton className="h-6 w-52" />
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2 sm:gap-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="aspect-square rounded-xl" />
          ))}
        </div>
      </section>
    );
  }

  // Defensive array check
  const safeProducts = Array.isArray(basedOnFavorites) ? basedOnFavorites : [];
  
  if (!hasBasedOnFavorites || safeProducts.length === 0) return null;

  return (
    <section className={`mt-8 border-t border-border pt-6 ${className}`}>
      <div className="flex items-center gap-3 mb-4">
        <div className="p-2 rounded-xl bg-rose-500/10">
          <Heart className="h-5 w-5 text-rose-500" />
        </div>
        <h2 className="text-lg sm:text-xl font-bold text-foreground">
          Baseado nos Seus Favoritos
        </h2>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2 sm:gap-3">
        {safeProducts.slice(0, limit).map((product) => {
          const sortedImages = sortProductImages(product.product_images || []);
          const mainImage = sortedImages[0]?.image_url;
          const store = product.stores as { name: string; slug: string } | null;
          const productUrl = store?.slug
            ? `/store/${store.slug}/product/${product.id}`
            : storeSlug
            ? `/store/${storeSlug}/product/${product.id}`
            : "#";

          const discountPercent =
            product.discount_active && product.original_price
              ? Math.round(
                  ((product.original_price - product.current_price) /
                    product.original_price) *
                    100
                )
              : 0;

          return (
            <div
              key={product.id}
              className="group relative bg-card rounded-xl overflow-hidden border border-border hover:border-primary/50 hover:shadow-md transition-all"
            >
              <Link to={productUrl} className="block">
                <div className="aspect-square relative bg-muted">
                  <LazyImage
                    src={mainImage || ''}
                    alt={product.name}
                    aspectRatio="aspect-square"
                    className="group-hover:scale-105 transition-transform duration-300"
                    fallback={
                      <div className="w-full h-full flex items-center justify-center bg-muted text-muted-foreground">
                        <Heart className="h-8 w-8" />
                      </div>
                    }
                  />
                  {discountPercent > 0 && (
                    <span className="absolute top-2 left-2 bg-red-500 text-white text-xs font-bold px-2 py-0.5 rounded z-10">
                      -{discountPercent}%
                    </span>
                  )}
                </div>
                <div className="p-2 sm:p-3">
                  <h3 className="text-sm font-medium truncate text-foreground group-hover:text-primary transition-colors">
                    {product.name}
                  </h3>
                  {store && (
                    <p className="text-xs text-muted-foreground truncate mt-0.5">
                      {store.name}
                    </p>
                  )}
                  <div className="mt-1 flex items-baseline gap-1.5">
                    <span className="text-sm font-semibold text-green-600 dark:text-green-500">
                      R$ {product.current_price.toFixed(2)}
                    </span>
                    {product.discount_active && product.original_price && (
                      <span className="text-xs text-muted-foreground line-through">
                        R$ {product.original_price.toFixed(2)}
                      </span>
                    )}
                  </div>
                </div>
              </Link>
              {/* Favorite button */}
              <div className="absolute top-2 right-2">
                <FavoriteButton productId={product.id} size="sm" />
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
