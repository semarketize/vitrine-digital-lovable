import { useRef } from "react";
import { 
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
  ChevronLeft,
  ChevronRight,
  LayoutGrid
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

interface CategoryCarouselProps {
  selectedSegment: string;
  onSelectSegment: (segment: string) => void;
  counts?: Record<string, number>;
}

const categories = [
  { id: "all", label: "Todos", icon: LayoutGrid, color: "bg-slate-500" },
  { id: "Restaurante", label: "Restaurantes", icon: Utensils, color: "bg-orange-500" },
  { id: "Mercado", label: "Mercados", icon: ShoppingCart, color: "bg-emerald-500" },
  { id: "Moda", label: "Moda", icon: Shirt, color: "bg-pink-500" },
  { id: "Beleza", label: "Beleza", icon: Sparkles, color: "bg-purple-500" },
  { id: "Serviços", label: "Serviços", icon: Wrench, color: "bg-blue-500" },
  { id: "Farmácia", label: "Farmácia", icon: Pill, color: "bg-red-500" },
  { id: "Fitness", label: "Fitness", icon: Dumbbell, color: "bg-amber-500" },
  { id: "Pet", label: "Pet Shop", icon: PawPrint, color: "bg-teal-500" },
  { id: "Presentes", label: "Presentes", icon: Gift, color: "bg-rose-500" },
  { id: "Livraria", label: "Livraria", icon: BookOpen, color: "bg-indigo-500" },
  { id: "Automotivo", label: "Automotivo", icon: Car, color: "bg-zinc-600" },
  { id: "Casa", label: "Casa & Decoração", icon: Home, color: "bg-cyan-500" },
];

export function CategoryCarousel({ 
  selectedSegment, 
  onSelectSegment,
  counts = {}
}: CategoryCarouselProps) {
  const scrollRef = useRef<HTMLDivElement>(null);

  const scroll = (direction: "left" | "right") => {
    if (scrollRef.current) {
      const scrollAmount = 200;
      scrollRef.current.scrollBy({
        left: direction === "left" ? -scrollAmount : scrollAmount,
        behavior: "smooth",
      });
    }
  };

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
        {categories.map((category) => {
          const Icon = category.icon;
          const isSelected = selectedSegment === category.id;
          const count = category.id === "all" ? counts.all : counts[category.id];

          return (
            <button
              key={category.id}
              onClick={() => onSelectSegment(category.id)}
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
                  category.color,
                  isSelected 
                    ? "ring-2 ring-offset-2 ring-primary shadow-lg" 
                    : "opacity-80 hover:opacity-100"
                )}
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
