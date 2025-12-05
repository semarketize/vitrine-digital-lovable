import { useRef, useMemo } from "react";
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
import { Badge } from "@/components/ui/badge";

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
  citySlug?: string;
  onNavigateToCategory?: (categorySlug: string) => void;
}

interface Category {
  id: string;
  name: string;
  label: string;
  slug: string;
  icon: string;
  color: string;
  order_position: number;
  stores_count: number;
  parent_category_id: string | null;
  level: number;
  display_type?: string;
  image_url?: string | null;
}

export function CategoryCarousel({ 
  selectedSegment, 
  onSelectSegment,
  counts = {},
  citySlug,
  onNavigateToCategory,
}: CategoryCarouselProps) {
  const scrollRef = useRef<HTMLDivElement>(null);

  // Fetch categories from database
  const { data: allCategories, isLoading } = useQuery({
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

  // Only show root categories (no parent) in main carousel
  const rootCategories = useMemo(() => 
    allCategories?.filter(c => !c.parent_category_id) || [], 
    [allCategories]
  );

  // Check if a category has subcategories
  const hasSubcategories = (categoryId: string) => 
    allCategories?.some(c => c.parent_category_id === categoryId) || false;

  const scroll = (direction: "left" | "right") => {
    if (scrollRef.current) {
      const scrollAmount = 200;
      scrollRef.current.scrollBy({
        left: direction === "left" ? -scrollAmount : scrollAmount,
        behavior: "smooth",
      });
    }
  };

  const renderCategoryIcon = (category: Category, size: "sm" | "lg" = "lg") => {
    const sizeClasses = size === "lg" ? "w-14 h-14" : "w-8 h-8";
    const iconSizeClasses = size === "lg" ? "h-6 w-6" : "h-4 w-4";
    
    if (category.display_type === "image" && category.image_url) {
      return (
        <img
          src={category.image_url}
          alt={category.label}
          className={cn(sizeClasses, "rounded-full object-cover")}
        />
      );
    }
    
    const Icon = iconMap[category.icon] || Store;
    return (
      <div
        className={cn(sizeClasses, "rounded-full flex items-center justify-center")}
        style={{ backgroundColor: category.color }}
      >
        <Icon className={cn(iconSizeClasses, "text-white")} />
      </div>
    );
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
        {rootCategories?.map((category) => {
          const isSelected = selectedSegment === category.name;
          const count = category.name === "all" ? counts.all : (counts[category.name] ?? category.stores_count);
          const categoryHasSubcategories = hasSubcategories(category.id);

          return (
            <button
              key={category.id}
              onClick={() => {
                // "Todas" option stays on same page with filter
                if (category.name === "all") {
                  onSelectSegment("all");
                  return;
                }
                
                // Navigate to dedicated category page if we have citySlug and callback
                if (citySlug && onNavigateToCategory && category.slug) {
                  onNavigateToCategory(category.slug);
                } else {
                  // Fallback to inline filtering
                  onSelectSegment(category.name);
                }
              }}
              className={cn(
                "flex flex-col items-center gap-2 min-w-[72px] transition-all duration-200",
                "hover:scale-105 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-lg p-2",
                isSelected && "scale-105"
              )}
            >
              {/* Icon circle or image */}
              <div
                className={cn(
                  "relative transition-all duration-200",
                  isSelected 
                    ? "ring-2 ring-offset-2 ring-primary shadow-lg rounded-full" 
                    : "opacity-80 hover:opacity-100"
                )}
              >
                {renderCategoryIcon(category, "lg")}
                {categoryHasSubcategories && (
                  <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-primary rounded-full border-2 border-background" />
                )}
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
