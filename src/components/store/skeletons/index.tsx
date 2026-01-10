import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

// BannerSkeleton - Skeleton para carrossel de banners
export const BannerSkeleton = () => (
  <div className="w-full aspect-[3/1] sm:aspect-[4/1] bg-gradient-to-r from-muted via-muted/50 to-muted rounded-xl animate-shimmer bg-[length:200%_100%]" />
);

// CategorySkeleton - Skeleton para o sidebar de categorias
export const CategorySkeleton = () => (
  <div className="space-y-2 p-4">
    {Array.from({ length: 6 }).map((_, i) => (
      <div key={i} className="flex items-center gap-3">
        <Skeleton className="h-4 w-4 rounded" />
        <Skeleton className="h-4" style={{ width: `${60 + Math.random() * 30}%` }} />
      </div>
    ))}
  </div>
);

// TrustSealsSkeleton - Skeleton para selos de confiança
export const TrustSealsSkeleton = () => (
  <div className="flex flex-wrap justify-center gap-4 sm:gap-8 py-6 sm:py-8">
    {Array.from({ length: 4 }).map((_, i) => (
      <div key={i} className="flex items-center gap-2 sm:gap-3">
        <Skeleton className="h-8 w-8 sm:h-10 sm:w-10 rounded-full" />
        <Skeleton className="h-3 sm:h-4 w-16 sm:w-24" />
      </div>
    ))}
  </div>
);

// ProductCardSkeleton - Skeleton individual de produto com variação
export const ProductCardSkeleton = ({ featured = false }: { featured?: boolean }) => (
  <div className={cn(
    "bg-card rounded-lg overflow-hidden border border-border shadow-sm",
    featured ? "w-[70%] sm:w-[45%] md:w-[32%] lg:w-[24%] flex-shrink-0" : "w-full"
  )}>
    <div className="aspect-square w-full bg-gradient-to-br from-muted via-muted/70 to-muted animate-shimmer bg-[length:200%_100%]" />
    <div className="p-3 space-y-2">
      <Skeleton className="h-4 w-3/4" />
      <Skeleton className="h-3 w-1/2" />
      <div className="flex justify-between items-center pt-2">
        <Skeleton className="h-6 w-20" />
        <Skeleton className="h-8 w-8 rounded-full" />
      </div>
    </div>
  </div>
);

// FeaturedProductsSkeleton - Skeleton para produtos em destaque
export const FeaturedProductsSkeleton = () => (
  <section className="mb-8 sm:mb-12">
    <div className="mb-6 sm:mb-8">
      <Skeleton className="h-7 sm:h-8 w-48 mb-2" />
      <Skeleton className="h-4 w-64" />
    </div>
    <div className="flex gap-3 sm:gap-4 overflow-hidden -mx-4 px-4">
      {Array.from({ length: 4 }).map((_, i) => (
        <ProductCardSkeleton key={i} featured />
      ))}
    </div>
  </section>
);

// ProductGridSkeleton - Grid completo de produtos
export const ProductGridSkeleton = ({ count = 8 }: { count?: number }) => (
  <section>
    <div className="mb-4 sm:mb-6 lg:mb-8">
      <Skeleton className="h-7 sm:h-8 w-56 mb-2" />
      <Skeleton className="h-4 w-40" />
    </div>
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4 lg:gap-6">
      {Array.from({ length: count }).map((_, i) => (
        <ProductCardSkeleton key={i} />
      ))}
    </div>
  </section>
);

// HeaderSkeleton - Skeleton para o header da loja
export const HeaderSkeleton = () => (
  <div className="h-16 bg-card shadow-sm flex items-center px-4 gap-4 border-b border-border">
    <Skeleton className="h-10 w-10 rounded-full" />
    <Skeleton className="h-5 w-32" />
    <div className="flex-1" />
    <Skeleton className="h-8 w-8 rounded-full" />
    <Skeleton className="h-8 w-8 rounded-full" />
  </div>
);

// StoreContentSkeleton - Skeleton para o conteúdo principal da loja
export const StoreContentSkeleton = () => (
  <div className="space-y-6 sm:space-y-8">
    <TrustSealsSkeleton />
    <FeaturedProductsSkeleton />
    <ProductGridSkeleton count={8} />
  </div>
);
