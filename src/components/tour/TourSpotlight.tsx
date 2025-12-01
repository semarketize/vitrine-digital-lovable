import { motion } from "framer-motion";
import { useEffect, useState } from "react";

interface TourSpotlightProps {
  targetElement: HTMLElement;
}

export function TourSpotlight({ targetElement }: TourSpotlightProps) {
  const [rect, setRect] = useState<DOMRect | null>(null);

  useEffect(() => {
    const updateRect = () => {
      if (targetElement) {
        setRect(targetElement.getBoundingClientRect());
      }
    };

    updateRect();
    window.addEventListener("resize", updateRect);
    window.addEventListener("scroll", updateRect);

    return () => {
      window.removeEventListener("resize", updateRect);
      window.removeEventListener("scroll", updateRect);
    };
  }, [targetElement]);

  if (!rect) return null;

  const padding = 8;

  return (
    <motion.div
      className="absolute pointer-events-none z-[55]"
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ 
        opacity: 1, 
        scale: 1,
        x: rect.left - padding,
        y: rect.top - padding,
        width: rect.width + padding * 2,
        height: rect.height + padding * 2,
      }}
      transition={{ 
        type: "spring", 
        damping: 25, 
        stiffness: 300 
      }}
      style={{
        boxShadow: "0 0 0 4px hsl(var(--primary) / 0.5), 0 0 0 9999px rgba(0, 0, 0, 0.6)",
        borderRadius: "8px",
      }}
    >
      {/* Animated border pulse */}
      <motion.div
        className="absolute inset-0 rounded-lg border-2 border-primary"
        animate={{
          opacity: [0.5, 1, 0.5],
        }}
        transition={{
          duration: 2,
          repeat: Infinity,
          ease: "easeInOut",
        }}
      />
    </motion.div>
  );
}
