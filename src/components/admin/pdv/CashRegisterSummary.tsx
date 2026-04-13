import { Card, CardContent } from "@/components/ui/card";
import { DollarSign, ArrowDownCircle, ArrowUpCircle, ShoppingBag, Wallet } from "lucide-react";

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
    { label: "Vendas", value: totalSales, icon: ShoppingBag, color: "text-green-600", count: salesCount },
    { label: "Sangrias", value: -totalWithdrawals, icon: ArrowDownCircle, color: "text-destructive" },
    { label: "Suprimentos", value: totalSupplies, icon: ArrowUpCircle, color: "text-blue-600" },
  ];

  return (
    <Card>
      <CardContent className="p-4 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-sm text-muted-foreground">Abertura</span>
          <span className="text-sm font-medium">R$ {openingAmount.toFixed(2)}</span>
        </div>

        <div className="border-t pt-2 space-y-2">
          {items.map((item) => (
            <div key={item.label} className="flex items-center justify-between">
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
          ))}
        </div>

        <div className="border-t pt-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Wallet className="h-5 w-5 text-primary" />
              <span className="font-semibold">Saldo atual</span>
            </div>
            <span className="text-lg font-bold text-primary">R$ {balance.toFixed(2)}</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};
