import { useRef } from "react";
import { useNavigate } from "react-router-dom";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ChevronLeft, ChevronRight, Store, type LucideIcon } from "lucide-react";
import {
  LayoutGrid, Utensils, ShoppingCart, Shirt, Sparkles, Wrench, Pill,
  Dumbbell, PawPrint, Gift, BookOpen, Car, Home, Coffee, Pizza, Cake, Wine,
  ShoppingBasket, ShoppingBag, Footprints, Watch, Scissors, Heart, Activity,
  Bike, Dog, Cat, PartyPopper, GraduationCap, Fuel, Sofa, Lamp, Smartphone,
  Laptop, Gamepad2, Music, Camera, Plane, Gem, Flower2, Leaf, Sun, Moon,
  Star, Zap, Briefcase, Building2, Hospital, Stethoscope, Baby, Glasses,
  Headphones, Tv, Refrigerator, Hammer, Paintbrush, Palette, Brush,
} from "lucide-react";

// Icon map for dynamic icon rendering
const iconMap: Record<string, LucideIcon> = {
  LayoutGrid, Store, Utensils, ShoppingCart, Shirt, Sparkles, Wrench, Pill,
  Dumbbell, PawPrint, Gift, BookOpen, Car, Home, Coffee, Pizza, Cake, Wine,
  ShoppingBasket, ShoppingBag, Footprints, Watch, Scissors, Heart, Activity,
  Bike, Dog, Cat, PartyPopper, GraduationCap, Fuel, Sofa, Lamp, Smartphone,
  Laptop, Gamepad2, Music, Camera, Plane, Gem, Flower2, Leaf, Sun, Moon,
  Star, Zap, Briefcase, Building2, Hospital, Stethoscope, Baby, Glasses,
  Headphones, Tv, Refrigerator, Hammer, Paintbrush, Palette, Brush,
};

interface Category {
  id: string;
  name: string;
  label: string;
  slug: string;
  icon: string;
  color: string;
  display_type?: string;
  image_url?: string | null;
  stores_count?: number;
}

interface SubcategoryCarouselProps {
  parentCategory: Category;
  subcategories: Category[];
  selectedSubcategorySlug: string | null;
  citySlug: string;
  categorySlug: string;
}

export function SubcategoryCarousel({
  parentCategory,
  subcategories,
  selectedSubcategorySlug,
  citySlug,
  categorySlug,
}: SubcategoryCarouselProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  const scroll = (direction: "left" | "right") => {
    if (scrollRef.current) {
      const scrollAmount = 200;
      scrollRef.current.scrollBy({
        left: direction === "left" ? -scrollAmount : scrollAmount,
        behavior: "smooth",
      });
    }
  };

  const renderSubcategoryIcon = (category: Category) => {
    if (category.display_type === "image" && category.image_url) {
      return (
        <img
          src={category.image_url}
          alt={category.label}
          className="w-4 h-4 rounded-full object-cover"
        />
      );
    }
    
    const Icon = iconMap[category.icon] || Store;
    return <Icon className="h-3.5 w-3.5" />;
  };

  return (
    <section className="relative group">
      {/* Left scroll button */}
      <Button
        variant="outline"
        size="icon"
        className="absolute left-0 top-1/2 -translate-y-1/2 z-10 h-7 w-7 rounded-full bg-background/95 shadow-md opacity-0 group-hover:opacity-100 transition-opacity hidden md:flex"
        onClick={() => scroll("left")}
      >
        <ChevronLeft className="h-4 w-4" />
      </Button>

      {/* Subcategories container */}
      <div
        ref={scrollRef}
        className="flex items-center gap-2 overflow-x-auto scrollbar-hide py-1 px-1"
        style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
      >
        {/* "All" badge - always first */}
        <Badge
          variant={!selectedSubcategorySlug ? "default" : "outline"}
          className={cn(
            "cursor-pointer shrink-0 py-1.5 px-3 text-sm font-medium transition-all",
            !selectedSubcategorySlug 
              ? "bg-primary hover:bg-primary/90 shadow-sm" 
              : "hover:bg-muted"
          )}
          onClick={() => navigate(`/${citySlug}/categoria/${categorySlug}`)}
        >
          Todas em {parentCategory.label}
        </Badge>

        {/* Subcategory badges */}
        {subcategories.map((sub) => {
          const isSelected = selectedSubcategorySlug === sub.slug;
          return (
            <Badge
              key={sub.id}
              variant={isSelected ? "default" : "outline"}
              className={cn(
                "cursor-pointer shrink-0 gap-1.5 py-1.5 px-3 text-sm font-medium transition-all",
                isSelected 
                  ? "bg-primary hover:bg-primary/90 shadow-sm" 
                  : "hover:bg-muted"
              )}
              onClick={() => navigate(`/${citySlug}/categoria/${categorySlug}/${sub.slug}`)}
            >
              {renderSubcategoryIcon(sub)}
              {sub.label}
              {sub.stores_count !== undefined && sub.stores_count > 0 && (
                <span className={cn(
                  "text-[10px] ml-0.5",
                  isSelected ? "opacity-80" : "opacity-60"
                )}>
                  ({sub.stores_count})
                </span>
              )}
            </Badge>
          );
        })}
      </div>

      {/* Right scroll button */}
      <Button
        variant="outline"
        size="icon"
        className="absolute right-0 top-1/2 -translate-y-1/2 z-10 h-7 w-7 rounded-full bg-background/95 shadow-md opacity-0 group-hover:opacity-100 transition-opacity hidden md:flex"
        onClick={() => scroll("right")}
      >
        <ChevronRight className="h-4 w-4" />
      </Button>
    </section>
  );
}
