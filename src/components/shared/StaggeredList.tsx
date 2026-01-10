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

export const StaggeredList = ({ children, className }: StaggeredListProps) => (
  <motion.div
    variants={containerVariants}
    initial="hidden"
    animate="visible"
    className={className}
  >
    {React.Children.map(children, (child) => (
      <motion.div variants={itemVariants} transition={itemTransition}>
        {child}
      </motion.div>
    ))}
  </motion.div>
);

export default StaggeredList;
