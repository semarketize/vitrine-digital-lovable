import { useRef, useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight, Sparkles } from "lucide-react";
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

  const cartProductIds = items.map(item => item.product.id);
  const cartCategoryIds = [...new Set(items.map(item => item.product.category_id).filter(Boolean))];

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
    const scrollAmount = 300;
    scrollRef.current.scrollBy({
      left: direction === "left" ? -scrollAmount : scrollAmount,
      behavior: "smooth",
    });
  };

  // Don't render if no suggestions or loading
  if (isLoading || !suggestions || suggestions.length === 0) {
    return null;
  }

  // Dynamic title based on context
  const hasPromoItems = suggestions.some(p => p.discount_active);
  const hasSameCategoryItems = suggestions.some(p => cartCategoryIds.includes(p.category_id));
  
  let sectionTitle = "Sugestões para você";
  if (hasSameCategoryItems) {
    sectionTitle = "Leve também";
  } else if (hasPromoItems) {
    sectionTitle = "Aproveite estas ofertas";
  }

  return (
    <div className="space-y-3">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-amber-500" />
          <h3 className="text-sm font-semibold text-foreground">
            {sectionTitle}
          </h3>
        </div>

        {/* Navigation Arrows */}
        {suggestions.length > 1 && (
          <div className="flex gap-1">
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7"
              onClick={() => scroll("left")}
              disabled={!canScrollLeft}
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7"
              onClick={() => scroll("right")}
              disabled={!canScrollRight}
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        )}
      </div>

      {/* Carousel */}
      <div
        ref={scrollRef}
        className="flex gap-3 overflow-x-auto scrollbar-hide pb-2 -mx-1 px-1"
        style={{ scrollSnapType: "x mandatory" }}
      >
        {suggestions.map((product) => (
          <div key={product.id} style={{ scrollSnapAlign: "start" }}>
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
