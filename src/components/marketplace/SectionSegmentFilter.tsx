import { memo, useRef, useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";
import { ChevronLeft, ChevronRight } from "lucide-react";
import * as LucideIcons from "lucide-react";

interface MarketplaceCategory {
  id: string;
  name: string;
  label: string;
  icon: string;
  display_type: string;
  image_url: string | null;
  level: number;
  is_active: boolean;
}

interface SectionSegmentFilterProps {
  selectedSegment: string;
  onSelectSegment: (segment: string) => void;
  className?: string;
}

export const SectionSegmentFilter = memo(function SectionSegmentFilter({
  selectedSegment,
  onSelectSegment,
  className,
}: SectionSegmentFilterProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  // Fetch marketplace categories
  const { data: categories = [] } = useQuery({
    queryKey: ["marketplace-categories-filter", "v2"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("marketplace_categories")
        .select("id, name, label, icon, display_type, image_url, level, is_active")
        .eq("is_active", true)
        .eq("level", 0) // Only root categories
        .neq("name", "all") // Exclude "Todos" as it's added manually
        .order("order_position", { ascending: true });

      if (error) throw error;
      return data as MarketplaceCategory[];
    },
    staleTime: 1000 * 60 * 10,
  });

  const checkScroll = () => {
    if (!scrollRef.current) return;
    const { scrollLeft, scrollWidth, clientWidth } = scrollRef.current;
    setCanScrollLeft(scrollLeft > 5);
    setCanScrollRight(scrollLeft < scrollWidth - clientWidth - 5);
  };

  useEffect(() => {
    checkScroll();
    window.addEventListener("resize", checkScroll);
    return () => window.removeEventListener("resize", checkScroll);
  }, [categories]);

  const scroll = (direction: "left" | "right") => {
    if (!scrollRef.current) return;
    const scrollAmount = 200;
    scrollRef.current.scrollBy({
      left: direction === "left" ? -scrollAmount : scrollAmount,
      behavior: "smooth",
    });
    setTimeout(checkScroll, 300);
  };

  const renderIcon = (category: MarketplaceCategory) => {
    if (category.display_type === "image" && category.image_url) {
      return (
        <img
          src={category.image_url}
          alt=""
          className="h-3.5 w-3.5 object-contain"
        />
      );
    }

    const IconComponent = (LucideIcons as any)[category.icon];
    if (IconComponent) {
      return <IconComponent className="h-3.5 w-3.5" />;
    }
    return null;
  };

  return (
    <div className={cn("relative", className)}>
      {/* Left scroll button */}
      {canScrollLeft && (
        <button
          onClick={() => scroll("left")}
          className="absolute left-0 top-1/2 -translate-y-1/2 z-10 h-7 w-7 flex items-center justify-center bg-background/95 backdrop-blur-sm border border-border rounded-full shadow-sm hover:bg-accent transition-colors"
          aria-label="Scroll left"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
      )}

      {/* Scrollable container */}
      <div
        ref={scrollRef}
        onScroll={checkScroll}
        className="flex gap-2 overflow-x-auto scrollbar-hide px-1 py-1"
        style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
      >
        {/* "Todos" option */}
        <button
          onClick={() => onSelectSegment("all")}
          className={cn(
            "flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-all",
            "border",
            selectedSegment === "all"
              ? "bg-primary text-primary-foreground border-primary shadow-sm"
              : "bg-background text-muted-foreground border-border hover:bg-accent hover:text-foreground"
          )}
        >
          <span>Todos</span>
        </button>

        {/* Category options */}
        {categories.map((category) => {
          const isSelected = selectedSegment === category.name;

          return (
            <button
              key={category.id}
              onClick={() => onSelectSegment(category.name)}
              className={cn(
                "flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-all",
                "border",
                isSelected
                  ? "bg-primary text-primary-foreground border-primary shadow-sm"
                  : "bg-background text-muted-foreground border-border hover:bg-accent hover:text-foreground"
              )}
            >
              {renderIcon(category)}
              <span>{category.label}</span>
            </button>
          );
        })}
      </div>

      {/* Right scroll button */}
      {canScrollRight && (
        <button
          onClick={() => scroll("right")}
          className="absolute right-0 top-1/2 -translate-y-1/2 z-10 h-7 w-7 flex items-center justify-center bg-background/95 backdrop-blur-sm border border-border rounded-full shadow-sm hover:bg-accent transition-colors"
          aria-label="Scroll right"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      )}
    </div>
  );
});
