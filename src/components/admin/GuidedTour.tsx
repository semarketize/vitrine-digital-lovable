import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { TourSpotlight } from "./TourSpotlight";
import { 
  Package, 
  ShoppingBag, 
  Settings, 
  Tag, 
  Copy, 
  X, 
  ChevronLeft, 
  ChevronRight,
  Sparkles,
  CheckCircle2
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useIsMobile } from "@/hooks/use-mobile";
interface TourStep {
  id: string;
  targetSelector: string;
  title: string;
  description: string;
  icon: React.ElementType;
  position: "right" | "bottom" | "left" | "top";
}

const TOUR_STEPS: TourStep[] = [
  {
    id: "products",
    targetSelector: '[data-tour="products"]',
    title: "📦 Produtos",
    description: "Cadastre seus produtos aqui. Adicione nome, preço, fotos e organize por categorias para facilitar a busca dos clientes.",
    icon: Package,
    position: "right",
  },
  {
    id: "orders",
    targetSelector: '[data-tour="orders"]',
    title: "🛒 Vendas",
    description: "Acompanhe todos os pedidos em tempo real. Veja detalhes, atualize status e gerencie suas entregas.",
    icon: ShoppingBag,
    position: "right",
  },
  {
    id: "coupons",
    targetSelector: '[data-tour="coupons"]',
    title: "🏷️ Cupons",
    description: "Crie promoções e cupons de desconto para atrair mais clientes e aumentar suas vendas.",
    icon: Tag,
    position: "right",
  },
  {
    id: "settings",
    targetSelector: '[data-tour="settings"]',
    title: "⚙️ Configurações",
    description: "Configure sua loja: endereço, taxas de entrega, horário de funcionamento e aparência da vitrine.",
    icon: Settings,
    position: "right",
  },
  {
    id: "copy-link",
    targetSelector: '[data-tour="copy-link"]',
    title: "🔗 Compartilhe",
    description: "Copie o link da sua loja e compartilhe nas redes sociais, WhatsApp ou onde quiser para atrair clientes!",
    icon: Copy,
    position: "right",
  },
];

interface GuidedTourProps {
  isOpen: boolean;
  onComplete: () => void;
  onSkip: () => void;
}

export const GuidedTour = ({ isOpen, onComplete, onSkip }: GuidedTourProps) => {
  const isMobile = useIsMobile();
  const [currentStep, setCurrentStep] = useState(0);
  const [tooltipPosition, setTooltipPosition] = useState({ top: 0, left: 0 });

  const step = TOUR_STEPS[currentStep];
  const isLastStep = currentStep === TOUR_STEPS.length - 1;
  const isFirstStep = currentStep === 0;

  // Disable tour on mobile devices
  useEffect(() => {
    if (isMobile && isOpen) {
      onSkip();
    }
  }, [isMobile, isOpen, onSkip]);

  // Calculate tooltip position
  useEffect(() => {
    if (!isOpen || !step) return;

    const updatePosition = () => {
      const element = document.querySelector(step.targetSelector);
      if (!element) return;

      const rect = element.getBoundingClientRect();
      const tooltipWidth = 320;
      const tooltipHeight = 200;
      const offset = 20;

      let top = 0;
      let left = 0;

      switch (step.position) {
        case "right":
          top = rect.top + rect.height / 2 - tooltipHeight / 2;
          left = rect.right + offset;
          // Ensure tooltip doesn't go off screen
          if (left + tooltipWidth > window.innerWidth) {
            left = rect.left - tooltipWidth - offset;
          }
          break;
        case "bottom":
          top = rect.bottom + offset;
          left = rect.left + rect.width / 2 - tooltipWidth / 2;
          break;
        case "left":
          top = rect.top + rect.height / 2 - tooltipHeight / 2;
          left = rect.left - tooltipWidth - offset;
          break;
        case "top":
          top = rect.top - tooltipHeight - offset;
          left = rect.left + rect.width / 2 - tooltipWidth / 2;
          break;
      }

      // Clamp position to viewport
      top = Math.max(16, Math.min(top, window.innerHeight - tooltipHeight - 16));
      left = Math.max(16, Math.min(left, window.innerWidth - tooltipWidth - 16));

      setTooltipPosition({ top, left });
    };

    // Delay to allow DOM to settle
    const timer = setTimeout(updatePosition, 100);
    window.addEventListener("resize", updatePosition);

    return () => {
      clearTimeout(timer);
      window.removeEventListener("resize", updatePosition);
    };
  }, [isOpen, step, currentStep]);

  const handleNext = useCallback(() => {
    if (isLastStep) {
      onComplete();
    } else {
      setCurrentStep((prev) => prev + 1);
    }
  }, [isLastStep, onComplete]);

  const handlePrevious = useCallback(() => {
    if (!isFirstStep) {
      setCurrentStep((prev) => prev - 1);
    }
  }, [isFirstStep]);

  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (!isOpen) return;
      if (e.key === "Escape") onSkip();
      if (e.key === "ArrowRight" || e.key === "Enter") handleNext();
      if (e.key === "ArrowLeft") handlePrevious();
    },
    [isOpen, onSkip, handleNext, handlePrevious]
  );

  useEffect(() => {
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [handleKeyDown]);

  // Don't render on mobile or when closed
  if (isMobile || !isOpen || !step) return null;

  const Icon = step.icon;

  return (
    <>
      {/* Spotlight overlay */}
      <TourSpotlight
        targetSelector={step.targetSelector}
        isActive={isOpen}
        padding={6}
        borderRadius={8}
      />

      {/* Click blocker */}
      <div 
        className="fixed inset-0 z-[9999]" 
        onClick={(e) => e.stopPropagation()}
      />

      {/* Tooltip */}
      <AnimatePresence mode="wait">
        <motion.div
          key={step.id}
          initial={{ opacity: 0, y: 10, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -10, scale: 0.95 }}
          transition={{ duration: 0.2 }}
          className="fixed z-[10000] w-80 bg-background border border-border rounded-xl shadow-2xl overflow-hidden"
          style={{
            top: tooltipPosition.top,
            left: tooltipPosition.left,
          }}
        >
          {/* Header */}
          <div className="bg-gradient-to-r from-primary/10 to-primary/5 px-4 py-3 flex items-center justify-between border-b">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-primary/20 flex items-center justify-center">
                <Icon className="w-4 h-4 text-primary" />
              </div>
              <span className="font-semibold text-sm">{step.title}</span>
            </div>
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7 text-muted-foreground hover:text-foreground"
              onClick={onSkip}
            >
              <X className="w-4 h-4" />
            </Button>
          </div>

          {/* Content */}
          <div className="p-4">
            <p className="text-sm text-muted-foreground leading-relaxed">
              {step.description}
            </p>
          </div>

          {/* Footer */}
          <div className="px-4 pb-4 flex items-center justify-between">
            {/* Progress dots */}
            <div className="flex items-center gap-1.5">
              {TOUR_STEPS.map((_, index) => (
                <div
                  key={index}
                  className={cn(
                    "w-2 h-2 rounded-full transition-all duration-200",
                    index === currentStep
                      ? "bg-primary w-4"
                      : index < currentStep
                      ? "bg-primary/50"
                      : "bg-muted"
                  )}
                />
              ))}
            </div>

            {/* Navigation buttons */}
            <div className="flex items-center gap-2">
              {!isFirstStep && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handlePrevious}
                  className="h-8 px-2"
                >
                  <ChevronLeft className="w-4 h-4 mr-1" />
                  Voltar
                </Button>
              )}
              <Button
                size="sm"
                onClick={handleNext}
                className="h-8 gap-1"
              >
                {isLastStep ? (
                  <>
                    <CheckCircle2 className="w-4 h-4" />
                    Concluir
                  </>
                ) : (
                  <>
                    Próximo
                    <ChevronRight className="w-4 h-4" />
                  </>
                )}
              </Button>
            </div>
          </div>

          {/* Step indicator */}
          <div className="bg-muted/50 px-4 py-2 text-xs text-center text-muted-foreground border-t">
            Passo {currentStep + 1} de {TOUR_STEPS.length} • Use ← → para navegar
          </div>
        </motion.div>
      </AnimatePresence>

      {/* Welcome message on first step */}
      {isFirstStep && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[10000] bg-gradient-to-r from-primary to-primary/80 text-primary-foreground px-6 py-3 rounded-full shadow-lg flex items-center gap-3"
        >
          <Sparkles className="w-5 h-5" />
          <span className="text-sm font-medium">
            Bem-vindo! Vamos conhecer sua nova vitrine?
          </span>
        </motion.div>
      )}
    </>
  );
};
