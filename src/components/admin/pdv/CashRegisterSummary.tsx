import { Card, CardContent } from "@/components/ui/card";
import { ShoppingBag, ArrowDownCircle, ArrowUpCircle, Wallet } from "lucide-react";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

interface CashRegisterSummaryProps {
  openingAmount: number;
  totalSales: number;
  totalWithdrawals: number;
  totalSupplies: number;
  salesCount: number;
}

export const CashRegisterSummary = ({ openingAmount, totalSales, totalWithdrawals, totalSupplies, salesCount }: CashRegisterSummaryProps) => {
  const balance = openingAmount + totalSales + totalSupplies - totalWithdrawals;

  const items = [
    { label: "Vendas", tooltip: "Total de vendas realizadas neste turno", value: totalSales, icon: ShoppingBag, color: "text-green-600", count: salesCount },
    { label: "Retiradas", tooltip: "Dinheiro retirado do caixa (ex: pagamentos, trocos)", value: -totalWithdrawals, icon: ArrowDownCircle, color: "text-destructive" },
    { label: "Entradas", tooltip: "Dinheiro adicionado ao caixa (ex: troco extra, reforço)", value: totalSupplies, icon: ArrowUpCircle, color: "text-blue-600" },
  ];

  return (
    <TooltipProvider>
      <Card>
        <CardContent className="p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted-foreground">Abertura</span>
            <span className="text-sm font-medium">R$ {openingAmount.toFixed(2)}</span>
          </div>

          <div className="border-t pt-2 space-y-2">
            {items.map((item) => (
              <Tooltip key={item.label}>
                <TooltipTrigger asChild>
                  <div className="flex items-center justify-between cursor-help">
                    <div className="flex items-center gap-2">
                      <item.icon className={`h-4 w-4 ${item.color}`} />
                      <span className="text-sm">{item.label}</span>
                      {item.count !== undefined && (
                        <span className="text-xs bg-muted px-1.5 py-0.5 rounded">{item.count}</span>
                      )}
                    </div>
                    <span className={`text-sm font-medium ${item.value < 0 ? "text-destructive" : ""}`}>
                      {item.value >= 0 ? "+" : ""}R$ {Math.abs(item.value).toFixed(2)}
                    </span>
                  </div>
                </TooltipTrigger>
                <TooltipContent>
                  <p className="text-xs">{item.tooltip}</p>
                </TooltipContent>
              </Tooltip>
            ))}
          </div>

          <div className="border-t pt-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Wallet className="h-5 w-5 text-primary" />
                <span className="font-semibold">Saldo em caixa</span>
              </div>
              <span className="text-lg font-bold text-primary">R$ {balance.toFixed(2)}</span>
            </div>
          </div>
        </CardContent>
      </Card>
    </TooltipProvider>
  );
};
