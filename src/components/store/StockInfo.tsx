import { AlertCircle, AlertTriangle, Package } from "lucide-react";

interface StockInfoProps {
  stockQuantity: number | null;
  lowStockThreshold?: number;
}

export function StockInfo({ stockQuantity, lowStockThreshold = 5 }: StockInfoProps) {
  if (stockQuantity === null) {
    return (
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Package className="h-4 w-4" />
        <span>Disponível sob consulta</span>
      </div>
    );
  }

  if (stockQuantity === 0) {
    return (
      <div className="flex items-center gap-2 text-sm text-destructive">
        <AlertCircle className="h-4 w-4" />
        <span className="font-medium">Produto esgotado</span>
      </div>
    );
  }

  if (stockQuantity <= lowStockThreshold) {
    return (
      <div className="flex items-center gap-2 text-sm text-orange-600 dark:text-orange-400">
        <AlertTriangle className="h-4 w-4" />
        <span className="font-medium">
          Apenas {stockQuantity} {stockQuantity === 1 ? 'unidade restante' : 'unidades restantes'}!
        </span>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2 text-sm text-muted-foreground">
      <Package className="h-4 w-4" />
      <span>{stockQuantity} unidades disponíveis</span>
    </div>
  );
}
