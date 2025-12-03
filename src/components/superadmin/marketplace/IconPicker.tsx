import { useState } from "react";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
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
  LayoutGrid,
  Store,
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

// Map of icon names to components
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

// Categories of icons for better organization
const iconCategories = {
  "Alimentação": ["Utensils", "Coffee", "Pizza", "Cake", "Wine"],
  "Compras": ["ShoppingCart", "ShoppingBasket", "ShoppingBag", "Store"],
  "Moda": ["Shirt", "Footprints", "Watch", "Glasses", "Gem"],
  "Beleza": ["Sparkles", "Scissors", "Brush", "Palette"],
  "Saúde": ["Pill", "Heart", "Activity", "Hospital", "Stethoscope"],
  "Fitness": ["Dumbbell", "Bike"],
  "Pet": ["PawPrint", "Dog", "Cat"],
  "Casa": ["Home", "Sofa", "Lamp", "Refrigerator", "Hammer", "Paintbrush"],
  "Tecnologia": ["Smartphone", "Laptop", "Gamepad2", "Headphones", "Tv", "Camera"],
  "Serviços": ["Wrench", "Briefcase", "Building2"],
  "Presentes": ["Gift", "PartyPopper", "Flower2"],
  "Educação": ["BookOpen", "GraduationCap"],
  "Veículos": ["Car", "Fuel", "Plane"],
  "Outros": ["LayoutGrid", "Star", "Zap", "Sun", "Moon", "Leaf", "Baby", "Music"],
};

interface IconPickerProps {
  value: string;
  onChange: (icon: string) => void;
  color?: string;
}

export function IconPicker({ value, onChange, color = "#3b82f6" }: IconPickerProps) {
  const [search, setSearch] = useState("");

  const filteredIcons = search
    ? Object.keys(iconMap).filter((name) =>
        name.toLowerCase().includes(search.toLowerCase())
      )
    : null;

  return (
    <div className="space-y-3">
      <Input
        placeholder="Buscar ícone..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        className="mb-2"
      />
      
      <ScrollArea className="h-[280px] border rounded-lg p-2">
        {filteredIcons ? (
          <div className="grid grid-cols-6 gap-2">
            {filteredIcons.map((iconName) => {
              const IconComponent = iconMap[iconName];
              const isSelected = value === iconName;
              return (
                <button
                  key={iconName}
                  type="button"
                  onClick={() => onChange(iconName)}
                  className={cn(
                    "p-2 rounded-lg flex items-center justify-center transition-all",
                    isSelected
                      ? "ring-2 ring-primary"
                      : "hover:bg-muted"
                  )}
                  style={isSelected ? { backgroundColor: `${color}20` } : undefined}
                  title={iconName}
                >
                  <IconComponent 
                    className="h-5 w-5" 
                    style={isSelected ? { color } : undefined}
                  />
                </button>
              );
            })}
          </div>
        ) : (
          <div className="space-y-4">
            {Object.entries(iconCategories).map(([category, icons]) => (
              <div key={category}>
                <h4 className="text-xs font-medium text-muted-foreground mb-2 px-1">
                  {category}
                </h4>
                <div className="grid grid-cols-6 gap-2">
                  {icons.map((iconName) => {
                    const IconComponent = iconMap[iconName];
                    if (!IconComponent) return null;
                    const isSelected = value === iconName;
                    return (
                      <button
                        key={iconName}
                        type="button"
                        onClick={() => onChange(iconName)}
                        className={cn(
                          "p-2 rounded-lg flex items-center justify-center transition-all",
                          isSelected
                            ? "ring-2 ring-primary"
                            : "hover:bg-muted"
                        )}
                        style={isSelected ? { backgroundColor: `${color}20` } : undefined}
                        title={iconName}
                      >
                        <IconComponent 
                          className="h-5 w-5" 
                          style={isSelected ? { color } : undefined}
                        />
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </ScrollArea>
    </div>
  );
}

// Helper function to get icon component by name
export function getIconComponent(iconName: string): LucideIcon {
  return iconMap[iconName] || Store;
}