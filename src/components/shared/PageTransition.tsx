import { motion, Transition } from "framer-motion";
import { ReactNode } from "react";

// Variantes para diferentes tipos de transição
export const fadeVariants = {
  initial: { opacity: 0 },
  animate: { opacity: 1 },
  exit: { opacity: 0 },
};

export const slideUpVariants = {
  initial: { opacity: 0, y: 16 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -8 },
};

export const slideRightVariants = {
  initial: { opacity: 0, x: -16 },
  animate: { opacity: 1, x: 0 },
  exit: { opacity: 0, x: 16 },
};

// Para detalhes de produto - transição mais suave
export const productDetailVariants = {
  initial: { opacity: 0, scale: 0.98, y: 8 },
  animate: { opacity: 1, scale: 1, y: 0 },
  exit: { opacity: 0, scale: 0.99, y: -4 },
};

const transitions: Record<string, Transition> = {
  fast: { duration: 0.15, ease: [0.25, 0.1, 0.25, 1] },
  normal: { duration: 0.22, ease: [0.25, 0.1, 0.25, 1] },
  smooth: { duration: 0.3, ease: [0.4, 0, 0.2, 1] },
};

interface PageTransitionProps {
  children: ReactNode;
  variant?: "fade" | "slideUp" | "slideRight" | "productDetail";
  speed?: "fast" | "normal" | "smooth";
  className?: string;
}

export const PageTransition = ({ 
  children, 
  variant = "slideUp",
  speed = "normal",
  className 
}: PageTransitionProps) => {
  const variants = {
    fade: fadeVariants,
    slideUp: slideUpVariants,
    slideRight: slideRightVariants,
    productDetail: productDetailVariants,
  }[variant];

  return (
    <motion.div
      initial="initial"
      animate="animate"
      exit="exit"
      variants={variants}
      transition={transitions[speed]}
      className={className}
    >
      {children}
    </motion.div>
  );
};
