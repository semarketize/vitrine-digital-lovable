import { useRef } from "react";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { ProductCard } from "./ProductCard";
import { ProductCardErrorBoundary } from "./ProductCardErrorBoundary";

interface FeaturedProductsProps {
  products: any[];
  store: any;
  onProductClick: (product: any) => void;
}

const FeaturedProducts = ({
  products,
  store,
  onProductClick,
}: FeaturedProductsProps) => {
  const scrollRef = useRef<HTMLDivElement>(null);

  const scrollLeft = () => {
    if (scrollRef.current) {
      scrollRef.current.scrollBy({ left: -300, behavior: "smooth" });
    }
  };

  const scrollRight = () => {
    if (scrollRef.current) {
      scrollRef.current.scrollBy({ left: 300, behavior: "smooth" });
    }
  };

  if (!Array.isArray(products) || products.length === 0) return null;

  return (
    <section className="mb-8 sm:mb-12">
      <div className="mb-6 sm:mb-8">
        <h2 className="text-xl sm:text-2xl lg:text-3xl font-bold text-foreground">
          Melhores Ofertas
        </h2>
        <p className="text-sm sm:text-base text-muted-foreground mt-1">
          Produtos selecionados com condições imperdíveis para você!
        </p>
      </div>

      <div className="relative">
        {/* Navigation buttons (desktop only) */}
        <div className="hidden md:block">
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={scrollLeft}
            className="absolute left-0 top-1/2 -translate-y-1/2 z-20 h-10 w-10 rounded-full bg-card/90 backdrop-blur-sm hover:bg-card transition-all duration-300 -translate-x-1/2 border-border shadow-md"
          >
            <ChevronLeft className="w-4 h-4 text-muted-foreground" />
          </Button>

          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={scrollRight}
            className="absolute right-0 top-1/2 -translate-y-1/2 z-20 h-10 w-10 rounded-full bg-card/90 backdrop-blur-sm hover:bg-card transition-all duration-300 translate-x-1/2 border-border shadow-md"
          >
            <ChevronRight className="w-4 h-4 text-muted-foreground" />
          </Button>
        </div>

        {/* Scrollable container */}
        <div
          ref={scrollRef}
          className="flex gap-3 sm:gap-4 overflow-x-auto pt-2 scroll-smooth snap-x snap-mandatory -mx-4 px-4 scrollbar-hide"
        >
          {products.map((product, index) => {
            // Preload primeiras 4 imagens de produtos em destaque
            const shouldPreload = index < 4;
            const imageUrl = product.product_images?.[0]?.image_url;
            
            if (shouldPreload && imageUrl && typeof window !== 'undefined') {
              // Preload image imediatamente para produtos visíveis
              const link = document.querySelector(`link[href="${imageUrl}"]`);
              if (!link) {
                const preloadLink = document.createElement('link');
                preloadLink.rel = 'preload';
                preloadLink.as = 'image';
                preloadLink.href = imageUrl;
                document.head.appendChild(preloadLink);
              }
            }

            return (
              <div
                key={product.id}
                className="flex-none w-[70%] sm:w-[45%] md:w-[32%] lg:w-[24%] snap-start"
              >
                <div className="h-full">
                  <ProductCardErrorBoundary productId={product.id}>
                    <ProductCard
                      product={product}
                      store={store}
                      featured={true}
                      onProductClick={onProductClick}
                    />
                  </ProductCardErrorBoundary>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default FeaturedProducts;
