import { motion } from "framer-motion";
import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { TourStep } from "./ProductTour";

interface TourTooltipProps {
  step: TourStep;
  currentStep: number;
  totalSteps: number;
  targetElement: HTMLElement;
  onNext: () => void;
  onPrevious: () => void;
  onSkip: () => void;
}

export function TourTooltip({
  step,
  currentStep,
  totalSteps,
  targetElement,
  onNext,
  onPrevious,
  onSkip,
}: TourTooltipProps) {
  const [position, setPosition] = useState({ top: 0, left: 0 });
  const [tooltipPosition, setTooltipPosition] = useState<"top" | "bottom" | "left" | "right">("bottom");

  useEffect(() => {
    const calculatePosition = () => {
      const rect = targetElement.getBoundingClientRect();
      const tooltipWidth = 360;
      const tooltipHeight = 200; // Approximate
      const gap = 20;

      let pos = step.position || "bottom";
      let top = 0;
      let left = 0;

      // Auto-adjust position if tooltip would go off screen
      const viewportHeight = window.innerHeight;
      const viewportWidth = window.innerWidth;

      switch (pos) {
        case "top":
          top = rect.top - tooltipHeight - gap;
          left = rect.left + rect.width / 2 - tooltipWidth / 2;
          // Check if goes above viewport
          if (top < 0) pos = "bottom";
          break;
        case "bottom":
          top = rect.bottom + gap;
          left = rect.left + rect.width / 2 - tooltipWidth / 2;
          // Check if goes below viewport
          if (top + tooltipHeight > viewportHeight) pos = "top";
          break;
        case "left":
          top = rect.top + rect.height / 2 - tooltipHeight / 2;
          left = rect.left - tooltipWidth - gap;
          // Check if goes off left edge
          if (left < 0) pos = "right";
          break;
        case "right":
          top = rect.top + rect.height / 2 - tooltipHeight / 2;
          left = rect.right + gap;
          // Check if goes off right edge
          if (left + tooltipWidth > viewportWidth) pos = "left";
          break;
      }

      // Recalculate with adjusted position
      switch (pos) {
        case "top":
          top = rect.top - tooltipHeight - gap;
          left = rect.left + rect.width / 2 - tooltipWidth / 2;
          break;
        case "bottom":
          top = rect.bottom + gap;
          left = rect.left + rect.width / 2 - tooltipWidth / 2;
          break;
        case "left":
          top = rect.top + rect.height / 2 - tooltipHeight / 2;
          left = rect.left - tooltipWidth - gap;
          break;
        case "right":
          top = rect.top + rect.height / 2 - tooltipHeight / 2;
          left = rect.right + gap;
          break;
      }

      // Ensure tooltip doesn't go off screen horizontally
      if (left < 10) left = 10;
      if (left + tooltipWidth > viewportWidth - 10) left = viewportWidth - tooltipWidth - 10;

      setPosition({ top, left });
      setTooltipPosition(pos);
    };

    calculatePosition();
    window.addEventListener("resize", calculatePosition);
    window.addEventListener("scroll", calculatePosition);

    return () => {
      window.removeEventListener("resize", calculatePosition);
      window.removeEventListener("scroll", calculatePosition);
    };
  }, [targetElement, step.position]);

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ 
        opacity: 1, 
        scale: 1,
        top: position.top,
        left: position.left,
      }}
      exit={{ opacity: 0, scale: 0.9 }}
      transition={{ type: "spring", damping: 25, stiffness: 300 }}
      className="absolute z-[60] w-[360px]"
    >
      <div className="bg-background border-2 border-primary rounded-lg shadow-2xl p-6">
        {/* Progress indicator */}
        <div className="flex gap-1 mb-4">
          {Array.from({ length: totalSteps }).map((_, i) => (
            <div
              key={i}
              className={`h-1 flex-1 rounded-full transition-colors ${
                i === currentStep ? "bg-primary" : "bg-muted"
              }`}
            />
          ))}
        </div>

        {/* Content */}
        <div className="space-y-3 mb-6">
          <h3 className="text-lg font-semibold text-foreground">
            {step.title}
          </h3>
          <p className="text-sm text-muted-foreground leading-relaxed">
            {step.description}
          </p>
        </div>

        {/* Navigation */}
        <div className="flex items-center justify-between">
          <div className="text-xs text-muted-foreground">
            {currentStep + 1} de {totalSteps}
          </div>

          <div className="flex gap-2">
            {currentStep > 0 && (
              <Button
                variant="outline"
                size="sm"
                onClick={onPrevious}
              >
                <ChevronLeft className="w-4 h-4 mr-1" />
                Anterior
              </Button>
            )}
            
            <Button
              size="sm"
              onClick={onNext}
            >
              {currentStep === totalSteps - 1 ? "Concluir" : "Próximo"}
              {currentStep < totalSteps - 1 && (
                <ChevronRight className="w-4 h-4 ml-1" />
              )}
            </Button>
          </div>
        </div>

        {/* Arrow pointer */}
        <div
          className={`absolute w-3 h-3 bg-background border-primary rotate-45 ${
            tooltipPosition === "top"
              ? "bottom-[-7px] left-1/2 -translate-x-1/2 border-b-2 border-r-2"
              : tooltipPosition === "bottom"
              ? "top-[-7px] left-1/2 -translate-x-1/2 border-t-2 border-l-2"
              : tooltipPosition === "left"
              ? "right-[-7px] top-1/2 -translate-y-1/2 border-t-2 border-r-2"
              : "left-[-7px] top-1/2 -translate-y-1/2 border-b-2 border-l-2"
          }`}
        />
      </div>
    </motion.div>
  );
}
