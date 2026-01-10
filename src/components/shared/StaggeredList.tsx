import { motion, Variants, Transition } from "framer-motion";
import React from "react";

const containerVariants: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.04,
      delayChildren: 0.05,
    },
  },
};

const itemTransition: Transition = { duration: 0.2, ease: [0.25, 0.1, 0.25, 1] };

const itemVariants: Variants = {
  hidden: { opacity: 0, y: 8, scale: 0.98 },
  visible: { 
    opacity: 1, 
    y: 0, 
    scale: 1,
  },
};

interface StaggeredListProps {
  children: React.ReactNode;
  className?: string;
}

export const StaggeredList = ({ children, className }: StaggeredListProps) => {
  // Filter valid children to prevent errors with null/undefined
  const validChildren = React.Children.toArray(children).filter(Boolean);
  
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
        <motion.div key={index} variants={itemVariants} transition={itemTransition}>
          {child}
        </motion.div>
      ))}
    </motion.div>
  );
};

export default StaggeredList;
