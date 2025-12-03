import { useState, useRef, useEffect } from "react";
import { 
  Utensils, 
  ShoppingCart, 
  Shirt, 
  Sparkles, 
  Wrench, 
  Laptop, 
  LayoutGrid,
  ChevronLeft,
  ChevronRight
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

export interface Segment {
  id: string;
  label: string;
  icon: React.ReactNode;
  color: string;
}

const segments: Segment[] = [
  { id: "all", label: "Todos", icon: <LayoutGrid className="h-4 w-4" />, color: "bg-primary/10 text-primary" },
  { id: "Restaurantes", label: "Restaurantes", icon: <Utensils className="h-4 w-4" />, color: "bg-orange-100 text-orange-600 dark:bg-orange-900/30 dark:text-orange-400" },
  { id: "Mercados", label: "Mercados", icon: <ShoppingCart className="h-4 w-4" />, color: "bg-green-100 text-green-600 dark:bg-green-900/30 dark:text-green-400" },
  { id: "Moda", label: "Moda", icon: <Shirt className="h-4 w-4" />, color: "bg-pink-100 text-pink-600 dark:bg-pink-900/30 dark:text-pink-400" },
  { id: "Beleza", label: "Beleza", icon: <Sparkles className="h-4 w-4" />, color: "bg-purple-100 text-purple-600 dark:bg-purple-900/30 dark:text-purple-400" },
  { id: "Serviços", label: "Serviços", icon: <Wrench className="h-4 w-4" />, color: "bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400" },
  { id: "Tecnologia", label: "Tecnologia", icon: <Laptop className="h-4 w-4" />, color: "bg-cyan-100 text-cyan-600 dark:bg-cyan-900/30 dark:text-cyan-400" },
];

interface SegmentTabsProps {
  selectedSegment: string;
  onSelectSegment: (segmentId: string) => void;
  counts?: Record<string, number>;
}

export function SegmentTabs({ selectedSegment, onSelectSegment, counts }: SegmentTabsProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [showLeftArrow, setShowLeftArrow] = useState(false);
  const [showRightArrow, setShowRightArrow] = useState(false);

  const checkScroll = () => {
    if (scrollRef.current) {
      const { scrollLeft, scrollWidth, clientWidth } = scrollRef.current;
      setShowLeftArrow(scrollLeft > 0);
      setShowRightArrow(scrollLeft + clientWidth < scrollWidth - 10);
    }
  };

  useEffect(() => {
    checkScroll();
    window.addEventListener("resize", checkScroll);
    return () => window.removeEventListener("resize", checkScroll);
  }, []);

  const scroll = (direction: "left" | "right") => {
    if (scrollRef.current) {
      const scrollAmount = 200;
      scrollRef.current.scrollBy({
        left: direction === "left" ? -scrollAmount : scrollAmount,
        behavior: "smooth",
      });
      setTimeout(checkScroll, 300);
    }
  };

  return (
    <div className="relative">
      {/* Left Arrow */}
      {showLeftArrow && (
        <div className="absolute left-0 top-0 bottom-0 z-10 flex items-center">
          <div className="bg-gradient-to-r from-background via-background to-transparent pr-4">
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 rounded-full bg-background shadow-md"
              onClick={() => scroll("left")}
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}

      {/* Tabs Container */}
      <div
        ref={scrollRef}
        onScroll={checkScroll}
        className="flex gap-2 overflow-x-auto scrollbar-hide py-2 px-1"
        style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
      >
        {segments.map((segment) => {
          const isSelected = selectedSegment === segment.id;
          const count = counts?.[segment.id];

          return (
            <button
              key={segment.id}
              onClick={() => onSelectSegment(segment.id)}
              className={cn(
                "flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-all duration-200",
                "border border-border hover:border-primary/50",
                isSelected
                  ? `${segment.color} border-transparent shadow-sm`
                  : "bg-background text-muted-foreground hover:text-foreground"
              )}
            >
              {segment.icon}
              <span>{segment.label}</span>
              {count !== undefined && count > 0 && (
                <span className={cn(
                  "text-xs px-1.5 py-0.5 rounded-full",
                  isSelected ? "bg-background/20" : "bg-muted"
                )}>
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Right Arrow */}
      {showRightArrow && (
        <div className="absolute right-0 top-0 bottom-0 z-10 flex items-center">
          <div className="bg-gradient-to-l from-background via-background to-transparent pl-4">
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 rounded-full bg-background shadow-md"
              onClick={() => scroll("right")}
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
