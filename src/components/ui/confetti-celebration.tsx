import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

interface ConfettiPiece {
  id: number;
  x: number;
  y: number;
  rotation: number;
  color: string;
  scale: number;
  shape: "circle" | "square" | "triangle";
}

const COLORS = [
  "#22c55e", // green
  "#3b82f6", // blue
  "#f59e0b", // amber
  "#ec4899", // pink
  "#8b5cf6", // purple
  "#06b6d4", // cyan
  "#f97316", // orange
];

const generateConfetti = (count: number): ConfettiPiece[] => {
  return Array.from({ length: count }, (_, i) => ({
    id: i,
    x: Math.random() * 100,
    y: -10 - Math.random() * 20,
    rotation: Math.random() * 360,
    color: COLORS[Math.floor(Math.random() * COLORS.length)],
    scale: 0.5 + Math.random() * 0.5,
    shape: ["circle", "square", "triangle"][Math.floor(Math.random() * 3)] as ConfettiPiece["shape"],
  }));
};

const ConfettiShape = ({ shape, color }: { shape: ConfettiPiece["shape"]; color: string }) => {
  if (shape === "circle") {
    return <div className="w-3 h-3 rounded-full" style={{ backgroundColor: color }} />;
  }
  if (shape === "square") {
    return <div className="w-3 h-3 rounded-sm" style={{ backgroundColor: color }} />;
  }
  return (
    <div
      className="w-0 h-0"
      style={{
        borderLeft: "6px solid transparent",
        borderRight: "6px solid transparent",
        borderBottom: `10px solid ${color}`,
      }}
    />
  );
};

interface ConfettiCelebrationProps {
  show: boolean;
  duration?: number;
  onComplete?: () => void;
}

export const ConfettiCelebration = ({ 
  show, 
  duration = 3000,
  onComplete 
}: ConfettiCelebrationProps) => {
  const [pieces, setPieces] = useState<ConfettiPiece[]>([]);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    if (show) {
      setPieces(generateConfetti(50));
      setIsVisible(true);
      
      const timer = setTimeout(() => {
        setIsVisible(false);
        onComplete?.();
      }, duration);

      return () => clearTimeout(timer);
    }
  }, [show, duration, onComplete]);

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          initial={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 pointer-events-none z-50 overflow-hidden"
        >
          {pieces.map((piece) => (
            <motion.div
              key={piece.id}
              className="absolute"
              initial={{
                left: `${piece.x}%`,
                top: `${piece.y}%`,
                rotate: piece.rotation,
                scale: piece.scale,
              }}
              animate={{
                top: "110%",
                rotate: piece.rotation + (Math.random() > 0.5 ? 360 : -360) * 2,
                x: [0, (Math.random() - 0.5) * 200, (Math.random() - 0.5) * 100],
              }}
              transition={{
                duration: 2 + Math.random() * 2,
                ease: [0.25, 0.1, 0.25, 1],
              }}
            >
              <ConfettiShape shape={piece.shape} color={piece.color} />
            </motion.div>
          ))}
        </motion.div>
      )}
    </AnimatePresence>
  );
};

interface CelebrationModalProps {
  show: boolean;
  onClose: () => void;
}

export const CelebrationModal = ({ show, onClose }: CelebrationModalProps) => {
  return (
    <AnimatePresence>
      {show && (
        <>
          <ConfettiCelebration show={show} />
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 z-40 flex items-center justify-center p-4"
            onClick={onClose}
          >
            <motion.div
              initial={{ scale: 0.8, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.8, opacity: 0, y: 20 }}
              transition={{ type: "spring", stiffness: 300, damping: 25 }}
              className="bg-white rounded-2xl p-8 max-w-md w-full text-center shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: [0, 1.2, 1] }}
                transition={{ delay: 0.2, duration: 0.5 }}
                className="w-20 h-20 mx-auto mb-4 bg-gradient-to-br from-green-400 to-green-600 rounded-full flex items-center justify-center"
              >
                <motion.svg
                  viewBox="0 0 24 24"
                  className="w-10 h-10 text-white"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={3}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <motion.path
                    d="M5 13l4 4L19 7"
                    initial={{ pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ delay: 0.5, duration: 0.4 }}
                  />
                </motion.svg>
              </motion.div>
              
              <motion.h2
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 }}
                className="text-2xl font-bold text-gray-900 mb-2"
              >
                🎉 Parabéns!
              </motion.h2>
              
              <motion.p
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4 }}
                className="text-gray-600 mb-6"
              >
                Sua loja está 100% configurada e pronta para receber pedidos!
              </motion.p>
              
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.5 }}
                className="space-y-3"
              >
                <button
                  onClick={onClose}
                  className="w-full py-3 px-4 bg-primary text-primary-foreground rounded-lg font-medium hover:bg-primary/90 transition-colors"
                >
                  Começar a Vender
                </button>
              </motion.div>
            </motion.div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};
