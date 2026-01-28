import { motion, Variants } from "framer-motion";
import React from "react";

// Limit stagger animation to first N items to prevent slow page loads
const MAX_STAGGER_ITEMS = 12;

const containerVariants: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.03, // Faster stagger
      delayChildren: 0.02,
    },
  },
};

const itemVariantsAnimated: Variants = {
  hidden: { opacity: 0, y: 6, scale: 0.98 },
  visible: { 
    opacity: 1, 
    y: 0, 
    scale: 1,
    transition: { duration: 0.15, ease: [0.25, 0.1, 0.25, 1] },
  },
};

// Items beyond the stagger limit appear instantly
const itemVariantsInstant: Variants = {
  hidden: { opacity: 0 },
  visible: { 
    opacity: 1,
    transition: { duration: 0.1 },
  },
};

interface StaggeredListProps {
  children: React.ReactNode;
  className?: string;
  /** Max items to animate with stagger (default: 12) */
  maxStagger?: number;
}

export const StaggeredList = ({ 
  children, 
  className,
  maxStagger = MAX_STAGGER_ITEMS 
}: StaggeredListProps) => {
  // Filter valid children to prevent errors with null/undefined
  let validChildren: React.ReactNode[] = [];
  
  try {
    const childArray = React.Children.toArray(children);
    validChildren = Array.isArray(childArray) ? childArray.filter(Boolean) : [];
  } catch (error) {
    console.warn('[StaggeredList] Error processing children:', error);
    return null;
  }
  
  if (validChildren.length === 0) {
    return null;
  }
  
  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className={className}
    >
      {validChildren.map((child, index) => (
        <motion.div 
          key={index} 
          variants={index < maxStagger ? itemVariantsAnimated : itemVariantsInstant}
        >
          {child}
        </motion.div>
      ))}
    </motion.div>
  );
};

export default StaggeredList;
