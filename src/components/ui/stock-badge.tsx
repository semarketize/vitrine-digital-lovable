import { Badge } from "@/components/ui/badge";
import { AlertCircle, AlertTriangle, CheckCircle } from "lucide-react";

interface StockBadgeProps {
  stockQuantity: number | null;
  lowStockThreshold?: number;
  className?: string;
}

export function StockBadge({ stockQuantity, lowStockThreshold = 5, className }: StockBadgeProps) {
  if (stockQuantity === null) {
    return null;
  }

  if (stockQuantity === 0) {
    return (
      <Badge variant="destructive" className={className}>
        <AlertCircle className="mr-1 h-3 w-3" />
        Esgotado
      </Badge>
    );
  }

  if (stockQuantity <= lowStockThreshold) {
    return (
      <Badge variant="secondary" className={className}>
        <AlertTriangle className="mr-1 h-3 w-3" />
        Últimas unidades!
      </Badge>
    );
  }

  return (
    <Badge variant="outline" className={className}>
      <CheckCircle className="mr-1 h-3 w-3" />
      {stockQuantity} disponíveis
    </Badge>
  );
}
