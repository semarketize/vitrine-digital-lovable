import { Truck } from "lucide-react";

interface FreeShippingBannerProps {
  threshold: number | null | undefined;
  primaryColor?: string;
}

export const FreeShippingBanner = ({ threshold, primaryColor }: FreeShippingBannerProps) => {
  // Só renderiza se threshold estiver configurado e for maior que 0
  if (!threshold || threshold <= 0) {
    return null;
  }

  const formattedThreshold = threshold.toLocaleString("pt-BR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

  return (
    <div 
      className="w-full py-2.5 px-4 flex items-center justify-center gap-2 text-white text-sm font-medium"
      style={{ backgroundColor: primaryColor || "#16a34a" }}
    >
      <Truck className="w-4 h-4" />
      <span>Frete Grátis em compras acima de R$ {formattedThreshold}</span>
    </div>
  );
};
