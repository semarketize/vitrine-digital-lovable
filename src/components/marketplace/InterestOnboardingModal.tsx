import { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Check, Sparkles } from "lucide-react";
import {
  ShoppingBag,
  Utensils,
  Shirt,
  Sparkles as SparklesIcon,
  Home,
  PawPrint,
  Pill,
  Gift,
  Wrench,
  Car,
  Laptop,
  Baby,
  Dumbbell,
  Flower2,
  Music,
  BookOpen,
  Coffee,
  ShoppingCart,
  Heart,
  Scissors,
  Camera,
  Palette,
  Package,
  Store,
  type LucideIcon,
} from "lucide-react";

interface Category {
  id: string;
  name: string;
  label: string;
  icon: string;
  color: string;
  image_url?: string | null;
}

interface InterestOnboardingModalProps {
  open: boolean;
  categories: Category[];
  onComplete: (selectedCategoryIds: string[]) => void;
  onSkip: () => void;
}

// Icon mapping
const iconMap: Record<string, LucideIcon> = {
  "shopping-bag": ShoppingBag,
  utensils: Utensils,
  shirt: Shirt,
  sparkles: SparklesIcon,
  home: Home,
  "paw-print": PawPrint,
  pill: Pill,
  gift: Gift,
  wrench: Wrench,
  car: Car,
  laptop: Laptop,
  baby: Baby,
  dumbbell: Dumbbell,
  flower: Flower2,
  music: Music,
  book: BookOpen,
  coffee: Coffee,
  cart: ShoppingCart,
  heart: Heart,
  scissors: Scissors,
  camera: Camera,
  palette: Palette,
  package: Package,
  store: Store,
};

const MAX_SELECTIONS = 5;

export function InterestOnboardingModal({
  open,
  categories,
  onComplete,
  onSkip,
}: InterestOnboardingModalProps) {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Filter only root categories for display
  const rootCategories = useMemo(() => {
    return categories.filter((cat) => !cat.name.includes("/")).slice(0, 12);
  }, [categories]);

  const toggleCategory = (categoryId: string) => {
    setSelectedIds((prev) => {
      if (prev.includes(categoryId)) {
        return prev.filter((id) => id !== categoryId);
      }
      if (prev.length >= MAX_SELECTIONS) {
        return prev;
      }
      return [...prev, categoryId];
    });
  };

  const handleSubmit = async () => {
    if (selectedIds.length === 0) return;
    setIsSubmitting(true);
    try {
      await onComplete(selectedIds);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSkip = () => {
    onSkip();
  };

  const getIcon = (iconName: string): LucideIcon => {
    return iconMap[iconName?.toLowerCase()] || ShoppingBag;
  };

  return (
    <Dialog open={open} onOpenChange={() => {}}>
      <DialogContent 
        className="sm:max-w-md max-h-[90vh] overflow-y-auto"
        onPointerDownOutside={(e) => e.preventDefault()}
        onEscapeKeyDown={(e) => e.preventDefault()}
      >
        <DialogHeader className="text-center pb-2">
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.3 }}
          >
            <DialogTitle className="text-xl font-bold flex items-center justify-center gap-2">
              <Sparkles className="h-5 w-5 text-primary" />
              Onde você quer economizar hoje?
            </DialogTitle>
          </motion.div>
          <DialogDescription className="text-center text-muted-foreground pt-1">
            Selecione para personalizar a sua Vitrine Digital
          </DialogDescription>
        </DialogHeader>

        <div className="py-4">
          <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
            <AnimatePresence mode="popLayout">
              {rootCategories.map((category, index) => {
                const isSelected = selectedIds.includes(category.id);
                const IconComponent = getIcon(category.icon);
                const isDisabled = !isSelected && selectedIds.length >= MAX_SELECTIONS;

                return (
                  <motion.button
                    key={category.id}
                    type="button"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.05, duration: 0.2 }}
                    whileHover={{ scale: isDisabled ? 1 : 1.05 }}
                    whileTap={{ scale: isDisabled ? 1 : 0.95 }}
                    onClick={() => !isDisabled && toggleCategory(category.id)}
                    disabled={isDisabled}
                    className={cn(
                      "relative flex flex-col items-center justify-center p-3 rounded-xl border-2 transition-all duration-200",
                      "min-h-[80px] focus:outline-none focus:ring-2 focus:ring-primary/50",
                      isSelected
                        ? "border-primary bg-primary/10 shadow-md"
                        : isDisabled
                        ? "border-muted/50 opacity-50 cursor-not-allowed"
                        : "border-muted hover:border-muted-foreground/30 hover:bg-muted/30"
                    )}
                  >
                    {/* Selected checkmark */}
                    <AnimatePresence>
                      {isSelected && (
                        <motion.div
                          initial={{ scale: 0 }}
                          animate={{ scale: 1 }}
                          exit={{ scale: 0 }}
                          className="absolute -top-1.5 -right-1.5 h-5 w-5 rounded-full bg-primary flex items-center justify-center shadow-sm"
                        >
                          <Check className="h-3 w-3 text-primary-foreground" />
                        </motion.div>
                      )}
                    </AnimatePresence>

                    {/* Category icon or image */}
                    {category.image_url ? (
                      <div className="w-10 h-10 rounded-lg overflow-hidden mb-1.5">
                        <img
                          src={category.image_url}
                          alt={category.label}
                          className="w-full h-full object-cover"
                        />
                      </div>
                    ) : (
                      <div
                        className={cn(
                          "w-10 h-10 rounded-lg flex items-center justify-center mb-1.5 transition-colors",
                          isSelected ? "bg-primary/20" : "bg-muted"
                        )}
                        style={{
                          backgroundColor: isSelected
                            ? `${category.color}20`
                            : undefined,
                        }}
                      >
                        <IconComponent
                          className={cn(
                            "h-5 w-5 transition-colors",
                            isSelected ? "text-primary" : "text-muted-foreground"
                          )}
                          style={{
                            color: isSelected ? category.color : undefined,
                          }}
                        />
                      </div>
                    )}

                    {/* Category label */}
                    <span
                      className={cn(
                        "text-xs font-medium text-center line-clamp-2 transition-colors",
                        isSelected ? "text-primary" : "text-foreground"
                      )}
                    >
                      {category.label}
                    </span>
                  </motion.button>
                );
              })}
            </AnimatePresence>
          </div>

          {/* Selection counter */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-center mt-4 text-sm text-muted-foreground"
          >
            {selectedIds.length > 0 ? (
              <span className="text-primary font-medium">
                {selectedIds.length}/{MAX_SELECTIONS} selecionadas
              </span>
            ) : (
              <span>Selecione até {MAX_SELECTIONS} categorias</span>
            )}
          </motion.div>
        </div>

        <DialogFooter className="flex flex-col gap-2 sm:flex-col">
          <Button
            onClick={handleSubmit}
            disabled={selectedIds.length === 0 || isSubmitting}
            className="w-full"
            size="lg"
          >
            {isSubmitting ? (
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ repeat: Infinity, duration: 1, ease: "linear" }}
              >
                <Sparkles className="h-4 w-4" />
              </motion.div>
            ) : (
              <>
                <Sparkles className="h-4 w-4 mr-2" />
                Personalizar minha Vitrine
              </>
            )}
          </Button>
          <button
            type="button"
            onClick={handleSkip}
            className="text-sm text-muted-foreground hover:text-foreground hover:underline transition-colors py-2"
          >
            Pular por enquanto
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
