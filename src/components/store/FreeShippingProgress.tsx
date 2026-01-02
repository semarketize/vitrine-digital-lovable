import { Truck, Check, Gift } from "lucide-react";
import { Progress } from "@/components/ui/progress";

interface FreeShippingProgressProps {
  subtotal: number;
  threshold: number | null | undefined;
  hasProductWithFreeShipping?: boolean;
}

export const FreeShippingProgress = ({ 
  subtotal, 
  threshold, 
  hasProductWithFreeShipping = false 
}: FreeShippingProgressProps) => {
  // Se algum produto tem frete grátis individual
  if (hasProductWithFreeShipping) {
    return (
      <div className="bg-green-50 border border-green-200 rounded-lg p-3 mb-4">
        <div className="flex items-center gap-2 text-green-700">
          <Gift className="w-4 h-4" />
          <span className="text-sm font-medium">
            Este pedido inclui produto(s) com frete grátis!
          </span>
        </div>
      </div>
    );
  }

  // Se não há threshold configurado, não mostrar nada
  if (!threshold || threshold <= 0) {
    return null;
  }

  const remaining = threshold - subtotal;
  const progress = Math.min((subtotal / threshold) * 100, 100);
  const hasFreeShipping = remaining <= 0;

  if (hasFreeShipping) {
    return (
      <div className="bg-green-50 border border-green-200 rounded-lg p-3 mb-4">
        <div className="flex items-center gap-2 text-green-700">
          <Check className="w-4 h-4" />
          <span className="text-sm font-medium">
            Parabéns! Você tem frete grátis!
          </span>
        </div>
      </div>
    );
  }

  const formattedRemaining = remaining.toLocaleString("pt-BR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

  return (
    <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 mb-4">
      <div className="flex items-center gap-2 text-amber-700 mb-2">
        <Truck className="w-4 h-4" />
        <span className="text-sm font-medium">
          Falta R$ {formattedRemaining} para frete grátis!
        </span>
      </div>
      <Progress value={progress} className="h-2 bg-amber-100" />
    </div>
  );
};
