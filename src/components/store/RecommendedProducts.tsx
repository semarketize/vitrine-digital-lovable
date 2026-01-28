import { Sparkles } from "lucide-react";
import { Link } from "react-router-dom";
import { useRecommendations } from "@/hooks/useRecommendations";
import { sortProductImages } from "@/lib/productUtils";
import { Skeleton } from "@/components/ui/skeleton";
import { LazyImage } from "@/components/ui/lazy-image";
import { SafeProductPrice } from "./SafeProductPrice";

interface RecommendedProductsProps {
  storeId?: string;
  storeSlug?: string;
  excludeProductIds?: string[];
  limit?: number;
  className?: string;
}

export function RecommendedProducts({
  storeId,
  storeSlug,
  excludeProductIds = [],
  limit = 8,
  className = "",
}: RecommendedProductsProps) {
  const { recommendedProducts, isLoading, hasRecommendations } = useRecommendations({
    storeId,
    excludeProductIds,
    limit,
  });

  if (isLoading) {
    return (
      <section className={`mt-8 border-t border-border pt-6 ${className}`}>
        <div className="flex items-center gap-3 mb-4">
          <Skeleton className="h-10 w-10 rounded-xl" />
          <Skeleton className="h-6 w-48" />
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2 sm:gap-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="aspect-square rounded-xl" />
          ))}
        </div>
      </section>
    );
  }

  // Filter out invalid products with defensive array check
  const safeProducts = Array.isArray(recommendedProducts) ? recommendedProducts : [];
  const validProducts = safeProducts.filter(
    (p) => p && p.id && typeof p.name === "string"
  );

  if (!hasRecommendations || validProducts.length === 0) return null;

  return (
    <section className={`mt-8 border-t border-border pt-6 ${className}`}>
      <div className="flex items-center gap-3 mb-4">
        <div className="p-2 rounded-xl bg-amber-500/10">
          <Sparkles className="h-5 w-5 text-amber-500" />
        </div>
        <h2 className="text-lg sm:text-xl font-bold text-foreground">
          Você Pode Gostar
        </h2>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2 sm:gap-3">
        {validProducts.slice(0, limit).map((product) => {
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
            <Link
              key={product.id}
              to={productUrl}
              className="group block bg-card rounded-xl overflow-hidden border border-border hover:border-primary/50 hover:shadow-md transition-all"
            >
              <div className="aspect-square relative bg-muted">
                <LazyImage
                  src={mainImage || ''}
                  alt={product.name}
                  aspectRatio="aspect-square"
                  className="group-hover:scale-105 transition-transform duration-300"
                  fallback={
                    <div className="w-full h-full flex items-center justify-center bg-muted text-muted-foreground">
                      <Sparkles className="h-8 w-8" />
                    </div>
                  }
                />
                {discountPercent > 0 && (
                  <span className="absolute top-2 right-2 bg-red-500 text-white text-xs font-bold px-2 py-0.5 rounded z-10">
                    -{discountPercent}%
                  </span>
                )}
              </div>
              <div className="p-2 sm:p-3">
                <h3 className="text-sm font-medium truncate text-foreground group-hover:text-primary transition-colors">
                  {product.name || "Produto"}
                </h3>
                {store && (
                  <p className="text-xs text-muted-foreground truncate mt-0.5">
                    {store.name}
                  </p>
                )}
                <SafeProductPrice
                  currentPrice={product.current_price}
                  originalPrice={product.original_price}
                  showDiscount={product.discount_active}
                  className="mt-1"
                />
                {product.rating_average && product.rating_average > 0 && (
                  <div className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
                    <span className="text-amber-500">★</span>
                    <span>{(product.rating_average ?? 0).toFixed(1)}</span>
                  </div>
                )}
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
