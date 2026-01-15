import { memo, useRef, useState, useEffect, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";
import { ChevronLeft, ChevronRight, ChevronDown } from "lucide-react";
import * as LucideIcons from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface MarketplaceCategory {
  id: string;
  name: string;
  label: string;
  icon: string;
  display_type: string;
  image_url: string | null;
  level: number;
  is_active: boolean;
  parent_category_id: string | null;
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

  // Fetch marketplace categories (level 0 and 1)
  const { data: allCategories = [] } = useQuery({
    queryKey: ["marketplace-categories-filter", "v3"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("marketplace_categories")
        .select("id, name, label, icon, display_type, image_url, level, is_active, parent_category_id")
        .eq("is_active", true)
        .in("level", [0, 1])
        .neq("name", "all")
        .order("order_position", { ascending: true });

      if (error) throw error;
      return data as MarketplaceCategory[];
    },
    staleTime: 1000 * 60 * 10,
  });

  // Organize categories hierarchically
  const { rootCategories, subcategoriesMap } = useMemo(() => {
    const root = allCategories.filter(c => c.level === 0);
    const subsMap = new Map<string, MarketplaceCategory[]>();

    allCategories
      .filter(c => c.level === 1 && c.parent_category_id)
      .forEach(sub => {
        const existing = subsMap.get(sub.parent_category_id!) || [];
        subsMap.set(sub.parent_category_id!, [...existing, sub]);
      });

    return { rootCategories: root, subcategoriesMap: subsMap };
  }, [allCategories]);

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
  }, [allCategories]);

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

  const getButtonClasses = (isSelected: boolean) =>
    cn(
      "flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-all",
      "border",
      isSelected
        ? "bg-primary text-primary-foreground border-primary shadow-sm"
        : "bg-background text-muted-foreground border-border hover:bg-accent hover:text-foreground"
    );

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
          className={getButtonClasses(selectedSegment === "all")}
        >
          <span>Todos</span>
        </button>

        {/* Category options */}
        {rootCategories.map((category) => {
          const subcategories = subcategoriesMap.get(category.id) || [];
          const hasSubcategories = subcategories.length > 0;
          const isSelected =
            selectedSegment === category.name ||
            subcategories.some((sub) => selectedSegment === sub.name);

          if (hasSubcategories) {
            return (
              <DropdownMenu key={category.id}>
                <DropdownMenuTrigger asChild>
                  <button className={getButtonClasses(isSelected)}>
                    {renderIcon(category)}
                    <span>{category.label}</span>
                    <ChevronDown className="h-3 w-3 ml-0.5 opacity-70" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start" className="min-w-[160px]">
                  <DropdownMenuItem
                    onClick={() => onSelectSegment(category.name)}
                    className={cn(
                      "cursor-pointer",
                      selectedSegment === category.name && "bg-accent"
                    )}
                  >
                    <span>Todos {category.label}</span>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  {subcategories.map((sub) => (
                    <DropdownMenuItem
                      key={sub.id}
                      onClick={() => onSelectSegment(sub.name)}
                      className={cn(
                        "cursor-pointer",
                        selectedSegment === sub.name && "bg-accent"
                      )}
                    >
                      {renderIcon(sub)}
                      <span className="ml-2">{sub.label}</span>
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            );
          }

          return (
            <button
              key={category.id}
              onClick={() => onSelectSegment(category.name)}
              className={getButtonClasses(isSelected)}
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
