import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

interface AnimatedCheckmarkProps {
  className?: string;
  size?: "sm" | "md" | "lg";
  color?: string;
}

export const AnimatedCheckmark = ({ 
  className, 
  size = "md",
  color = "text-green-500" 
}: AnimatedCheckmarkProps) => {
  const sizeClasses = {
    sm: "w-4 h-4",
    md: "w-5 h-5",
    lg: "w-6 h-6"
  };

  const strokeWidth = {
    sm: 3,
    md: 2.5,
    lg: 2
  };

  return (
    <motion.div
      initial={{ scale: 0 }}
      animate={{ scale: 1 }}
      transition={{
        type: "spring",
        stiffness: 260,
        damping: 20
      }}
      className={cn("relative", className)}
    >
      <motion.div
        initial={{ scale: 0, opacity: 0 }}
        animate={{ scale: [0, 1.2, 1], opacity: 1 }}
        transition={{ duration: 0.4, ease: [0.25, 0.1, 0.25, 1] }}
        className={cn(
          "absolute inset-0 rounded-full bg-green-100",
          sizeClasses[size]
        )}
        style={{ transform: "scale(1.5)" }}
      />
      <svg
        className={cn(sizeClasses[size], color, "relative z-10")}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={strokeWidth[size]}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <motion.path
          d="M5 13l4 4L19 7"
          initial={{ pathLength: 0, opacity: 0 }}
          animate={{ pathLength: 1, opacity: 1 }}
          transition={{
            pathLength: { duration: 0.4, delay: 0.2, ease: [0.65, 0, 0.35, 1] },
            opacity: { duration: 0.1, delay: 0.2 }
          }}
        />
      </svg>
    </motion.div>
  );
};

interface AnimatedSuccessBadgeProps {
  children: React.ReactNode;
  className?: string;
}

export const AnimatedSuccessBadge = ({ 
  children, 
  className 
}: AnimatedSuccessBadgeProps) => {
  return (
    <motion.span
      initial={{ scale: 0, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{
        type: "spring",
        stiffness: 500,
        damping: 30
      }}
      className={cn(
        "inline-flex items-center gap-1 text-xs font-medium text-green-600 bg-green-100 px-2 py-1 rounded",
        className
      )}
    >
      <motion.span
        initial={{ rotate: -180, scale: 0 }}
        animate={{ rotate: 0, scale: 1 }}
        transition={{ delay: 0.1, type: "spring", stiffness: 200 }}
      >
        ✓
      </motion.span>
      {children}
    </motion.span>
  );
};

interface PulsingDotProps {
  className?: string;
  color?: "green" | "amber" | "blue";
}

export const PulsingDot = ({ className, color = "green" }: PulsingDotProps) => {
  const colorClasses = {
    green: "bg-green-500",
    amber: "bg-amber-500",
    blue: "bg-blue-500"
  };

  return (
    <span className={cn("relative flex h-2 w-2", className)}>
      <motion.span
        className={cn(
          "absolute inline-flex h-full w-full rounded-full opacity-75",
          colorClasses[color]
        )}
        animate={{ scale: [1, 1.5, 1], opacity: [0.75, 0, 0.75] }}
        transition={{ duration: 1.5, repeat: Infinity, ease: "easeInOut" }}
      />
      <span className={cn("relative inline-flex rounded-full h-2 w-2", colorClasses[color])} />
    </span>
  );
};

interface ConfettiPopProps {
  show: boolean;
}

export const ConfettiPop = ({ show }: ConfettiPopProps) => {
  if (!show) return null;

  const particles = Array.from({ length: 8 }, (_, i) => ({
    id: i,
    angle: (i / 8) * 360,
    color: ["#22c55e", "#3b82f6", "#f59e0b", "#ec4899"][i % 4]
  }));

  return (
    <motion.div 
      className="absolute inset-0 pointer-events-none overflow-hidden"
      initial={{ opacity: 1 }}
      animate={{ opacity: 0 }}
      transition={{ duration: 1, delay: 0.5 }}
    >
      {particles.map((particle) => (
        <motion.div
          key={particle.id}
          className="absolute left-1/2 top-1/2 w-1.5 h-1.5 rounded-full"
          style={{ backgroundColor: particle.color }}
          initial={{ x: 0, y: 0, scale: 1 }}
          animate={{
            x: Math.cos((particle.angle * Math.PI) / 180) * 30,
            y: Math.sin((particle.angle * Math.PI) / 180) * 30,
            scale: 0,
            opacity: [1, 1, 0]
          }}
          transition={{ duration: 0.6, ease: "easeOut" }}
        />
      ))}
    </motion.div>
  );
};
