import { useRef, useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { OrderBumpCard } from "./OrderBumpCard";
import { useOrderBumpProducts } from "@/hooks/useOrderBumpProducts";
import { CartItem } from "@/contexts/CartContext";

interface OrderBumpCarouselProps {
  storeId: string | undefined;
  items: CartItem[];
  onAddToCart: (product: any, quantity: number, variant?: any) => void;
}

export function OrderBumpCarousel({ storeId, items, onAddToCart }: OrderBumpCarouselProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  // Defensive check for items array
  const safeItems = Array.isArray(items) ? items : [];
  const cartProductIds = safeItems.map(item => item.product?.id).filter(Boolean);
  const cartCategoryIds = [...new Set(safeItems.map(item => item.product?.category_id).filter(Boolean))];

  const { data: suggestions, isLoading } = useOrderBumpProducts({
    storeId,
    cartProductIds,
    cartCategoryIds,
  });

  const checkScrollButtons = () => {
    if (!scrollRef.current) return;
    const { scrollLeft, scrollWidth, clientWidth } = scrollRef.current;
    setCanScrollLeft(scrollLeft > 0);
    setCanScrollRight(scrollLeft < scrollWidth - clientWidth - 5);
  };

  useEffect(() => {
    checkScrollButtons();
    const ref = scrollRef.current;
    if (ref) {
      ref.addEventListener("scroll", checkScrollButtons);
      return () => ref.removeEventListener("scroll", checkScrollButtons);
    }
  }, [suggestions]);

  const scroll = (direction: "left" | "right") => {
    if (!scrollRef.current) return;
    const scrollAmount = 200;
    scrollRef.current.scrollBy({
      left: direction === "left" ? -scrollAmount : scrollAmount,
      behavior: "smooth",
    });
  };

  // Don't render if no suggestions or loading
  if (isLoading || !suggestions || suggestions.length === 0) {
    return null;
  }

  // Limit to max 4 strategic products
  const displayProducts = suggestions.slice(0, 4);

  return (
    <div className="space-y-2">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-medium text-muted-foreground">
          Sugestões para você
        </h3>

        {/* Navigation Arrows */}
        {displayProducts.length > 2 && (
          <div className="flex gap-1">
            <Button
              variant="ghost"
              size="icon"
              className="h-6 w-6"
              onClick={() => scroll("left")}
              disabled={!canScrollLeft}
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="h-6 w-6"
              onClick={() => scroll("right")}
              disabled={!canScrollRight}
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </Button>
          </div>
        )}
      </div>

      {/* Carousel */}
      <div
        ref={scrollRef}
        className="flex gap-2 overflow-x-auto scrollbar-hide pb-1"
        style={{ scrollSnapType: "x mandatory" }}
      >
        {displayProducts.map((product) => (
          <div 
            key={product.id} 
            className="flex-shrink-0"
            style={{ scrollSnapAlign: "start" }}
          >
            <OrderBumpCard
              product={product}
              cartProductIds={cartProductIds}
              onAddToCart={onAddToCart}
            />
          </div>
        ))}
      </div>
    </div>
  );
}
