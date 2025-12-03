import { useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { 
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
  Store,
  Utensils,
  ShoppingCart,
  Shirt,
  Sparkles,
  Wrench,
  Pill,
  Dumbbell,
  PawPrint,
  Gift,
  BookOpen,
  Car,
  Home,
  Coffee,
  Pizza,
  Cake,
  Wine,
  ShoppingBasket,
  ShoppingBag,
  Footprints,
  Watch,
  Scissors,
  Heart,
  Activity,
  Bike,
  Dog,
  Cat,
  PartyPopper,
  GraduationCap,
  Fuel,
  Sofa,
  Lamp,
  Smartphone,
  Laptop,
  Gamepad2,
  Music,
  Camera,
  Plane,
  Gem,
  Flower2,
  Leaf,
  Sun,
  Moon,
  Star,
  Zap,
  Briefcase,
  Building2,
  Hospital,
  Stethoscope,
  Baby,
  Glasses,
  Headphones,
  Tv,
  Refrigerator,
  Hammer,
  Paintbrush,
  Palette,
  Brush,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

// Icon map for dynamic icon rendering
const iconMap: Record<string, LucideIcon> = {
  LayoutGrid,
  Store,
  Utensils,
  ShoppingCart,
  Shirt,
  Sparkles,
  Wrench,
  Pill,
  Dumbbell,
  PawPrint,
  Gift,
  BookOpen,
  Car,
  Home,
  Coffee,
  Pizza,
  Cake,
  Wine,
  ShoppingBasket,
  ShoppingBag,
  Footprints,
  Watch,
  Scissors,
  Heart,
  Activity,
  Bike,
  Dog,
  Cat,
  PartyPopper,
  GraduationCap,
  Fuel,
  Sofa,
  Lamp,
  Smartphone,
  Laptop,
  Gamepad2,
  Music,
  Camera,
  Plane,
  Gem,
  Flower2,
  Leaf,
  Sun,
  Moon,
  Star,
  Zap,
  Briefcase,
  Building2,
  Hospital,
  Stethoscope,
  Baby,
  Glasses,
  Headphones,
  Tv,
  Refrigerator,
  Hammer,
  Paintbrush,
  Palette,
  Brush,
};

interface CategoryCarouselProps {
  selectedSegment: string;
  onSelectSegment: (segment: string) => void;
  counts?: Record<string, number>;
}

interface Category {
  id: string;
  name: string;
  label: string;
  icon: string;
  color: string;
  order_position: number;
  stores_count: number;
}

export function CategoryCarousel({ 
  selectedSegment, 
  onSelectSegment,
  counts = {}
}: CategoryCarouselProps) {
  const scrollRef = useRef<HTMLDivElement>(null);

  // Fetch categories from database
  const { data: categories, isLoading } = useQuery({
    queryKey: ["marketplace-categories-carousel"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("marketplace_categories")
        .select("*")
        .eq("is_active", true)
        .eq("show_in_carousel", true)
        .order("order_position");
      if (error) throw error;
      return data as Category[];
    },
    staleTime: 1000 * 60 * 5, // Cache for 5 minutes
  });

  const scroll = (direction: "left" | "right") => {
    if (scrollRef.current) {
      const scrollAmount = 200;
      scrollRef.current.scrollBy({
        left: direction === "left" ? -scrollAmount : scrollAmount,
        behavior: "smooth",
      });
    }
  };

  if (isLoading) {
    return (
      <div className="flex gap-4 overflow-hidden pb-2 px-1">
        {[...Array(8)].map((_, i) => (
          <div key={i} className="flex flex-col items-center gap-2 min-w-[72px]">
            <Skeleton className="w-14 h-14 rounded-full" />
            <Skeleton className="w-12 h-3" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="relative group">
      {/* Left scroll button */}
      <Button
        variant="outline"
        size="icon"
        className="absolute left-0 top-1/2 -translate-y-1/2 z-10 h-8 w-8 rounded-full bg-background/95 shadow-md opacity-0 group-hover:opacity-100 transition-opacity hidden md:flex"
        onClick={() => scroll("left")}
      >
        <ChevronLeft className="h-4 w-4" />
      </Button>

      {/* Categories container */}
      <div
        ref={scrollRef}
        className="flex gap-4 overflow-x-auto scrollbar-hide pb-2 px-1 scroll-smooth"
        style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
      >
        {categories?.map((category) => {
          const Icon = iconMap[category.icon] || Store;
          const isSelected = selectedSegment === category.name;
          const count = category.name === "all" ? counts.all : (counts[category.name] ?? category.stores_count);

          return (
            <button
              key={category.id}
              onClick={() => onSelectSegment(category.name)}
              className={cn(
                "flex flex-col items-center gap-2 min-w-[72px] transition-all duration-200",
                "hover:scale-105 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-lg p-2",
                isSelected && "scale-105"
              )}
            >
              {/* Icon circle */}
              <div
                className={cn(
                  "w-14 h-14 rounded-full flex items-center justify-center transition-all duration-200",
                  isSelected 
                    ? "ring-2 ring-offset-2 ring-primary shadow-lg" 
                    : "opacity-80 hover:opacity-100"
                )}
                style={{ backgroundColor: category.color }}
              >
                <Icon className="h-6 w-6 text-white" />
              </div>

              {/* Label */}
              <span
                className={cn(
                  "text-xs font-medium text-center line-clamp-1 transition-colors",
                  isSelected ? "text-foreground" : "text-muted-foreground"
                )}
              >
                {category.label}
              </span>

              {/* Count badge */}
              {count !== undefined && count > 0 && (
                <span className="text-[10px] text-muted-foreground -mt-1">
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Right scroll button */}
      <Button
        variant="outline"
        size="icon"
        className="absolute right-0 top-1/2 -translate-y-1/2 z-10 h-8 w-8 rounded-full bg-background/95 shadow-md opacity-0 group-hover:opacity-100 transition-opacity hidden md:flex"
        onClick={() => scroll("right")}
      >
        <ChevronRight className="h-4 w-4" />
      </Button>
    </div>
  );
}
