import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X } from "lucide-react";
import { TourTooltip } from "./TourTooltip";
import { TourSpotlight } from "./TourSpotlight";

export interface TourStep {
  target: string; // CSS selector
  title: string;
  description: string;
  position?: "top" | "bottom" | "left" | "right";
}

interface ProductTourProps {
  steps: TourStep[];
  onComplete?: () => void;
  onSkip?: () => void;
  storageKey?: string;
}

export function ProductTour({ 
  steps, 
  onComplete, 
  onSkip,
  storageKey = "product-tour-completed" 
}: ProductTourProps) {
  const [currentStep, setCurrentStep] = useState(0);
  const [isActive, setIsActive] = useState(false);
  const [targetElement, setTargetElement] = useState<HTMLElement | null>(null);

  useEffect(() => {
    // Check if tour was already completed
    const tourCompleted = localStorage.getItem(storageKey);
    if (!tourCompleted) {
      // Small delay to ensure page is fully rendered
      setTimeout(() => {
        setIsActive(true);
      }, 1000);
    }
  }, [storageKey]);

  useEffect(() => {
    if (isActive && steps[currentStep]) {
      const element = document.querySelector(steps[currentStep].target) as HTMLElement;
      if (element) {
        setTargetElement(element);
        // Scroll element into view
        element.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    }
  }, [currentStep, isActive, steps]);

  const handleNext = useCallback(() => {
    if (currentStep < steps.length - 1) {
      setCurrentStep(prev => prev + 1);
    } else {
      handleComplete();
    }
  }, [currentStep, steps.length]);

  const handlePrevious = useCallback(() => {
    if (currentStep > 0) {
      setCurrentStep(prev => prev - 1);
    }
  }, [currentStep]);

  const handleComplete = useCallback(() => {
    localStorage.setItem(storageKey, "true");
    setIsActive(false);
    onComplete?.();
  }, [storageKey, onComplete]);

  const handleSkip = useCallback(() => {
    localStorage.setItem(storageKey, "true");
    setIsActive(false);
    onSkip?.();
  }, [storageKey, onSkip]);

  if (!isActive || !targetElement) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50">
        {/* Dark overlay */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="absolute inset-0 bg-black/60"
          onClick={handleSkip}
        />

        {/* Spotlight */}
        <TourSpotlight targetElement={targetElement} />

        {/* Skip button */}
        <motion.button
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -20 }}
          onClick={handleSkip}
          className="absolute top-4 right-4 z-[60] p-2 rounded-full bg-background/90 backdrop-blur-sm border border-border hover:bg-accent transition-colors"
        >
          <X className="w-5 h-5" />
        </motion.button>

        {/* Tooltip */}
        <TourTooltip
          step={steps[currentStep]}
          currentStep={currentStep}
          totalSteps={steps.length}
          targetElement={targetElement}
          onNext={handleNext}
          onPrevious={handlePrevious}
          onSkip={handleSkip}
        />
      </div>
    </AnimatePresence>
  );
}
