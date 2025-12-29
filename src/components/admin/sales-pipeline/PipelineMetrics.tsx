import { Card } from "@/components/ui/card";
import { TrendingUp, TrendingDown, Clock, ShoppingCart, DollarSign, BarChart3 } from "lucide-react";
import { formatCurrency } from "@/lib/utils";

interface Order {
  id: string;
  status: string;
  total_amount: number;
  created_at: string;
  updated_at: string;
}

interface AbandonedCart {
  id: string;
  cart_total: number;
  customer_name: string | null;
  customer_phone: string | null;
  created_at: string;
}

interface PipelineMetricsProps {
  orders: Order[];
  abandonedCarts: AbandonedCart[];
}

export const PipelineMetrics = ({ orders, abandonedCarts }: PipelineMetricsProps) => {
  // Calculate metrics
  const pendingOrders = orders.filter(o => o.status === "pending");
  const convertedOrders = orders.filter(o => o.status === "converted");
  const cancelledOrders = orders.filter(o => o.status === "cancelled");

  const pendingValue = pendingOrders.reduce((sum, o) => sum + Number(o.total_amount), 0);
  const convertedValue = convertedOrders.reduce((sum, o) => sum + Number(o.total_amount), 0);
  const cancelledValue = cancelledOrders.reduce((sum, o) => sum + Number(o.total_amount), 0);
  
  const abandonedValue = abandonedCarts
    .filter(c => !c.customer_name && !c.customer_phone) // Only truly abandoned (no contact info)
    .reduce((sum, c) => sum + Number(c.cart_total), 0);
  
  const abandonedWithContact = abandonedCarts.filter(c => c.customer_name || c.customer_phone);
  const abandonedWithContactValue = abandonedWithContact.reduce((sum, c) => sum + Number(c.cart_total), 0);

  // Conversion rate
  const totalOrders = orders.length;
  const conversionRate = totalOrders > 0 
    ? ((convertedOrders.length / totalOrders) * 100).toFixed(1)
    : "0";

  // Average time in stage (simplified - days since creation for pending orders)
  const avgTimeInPending = pendingOrders.length > 0
    ? pendingOrders.reduce((sum, o) => {
        const days = (new Date().getTime() - new Date(o.created_at).getTime()) / (1000 * 60 * 60 * 24);
        return sum + days;
      }, 0) / pendingOrders.length
    : 0;

  return (
    <div className="space-y-4">
      {/* Main metrics row */}
      <div className="grid gap-3 grid-cols-2 lg:grid-cols-4">
        <Card className="p-4 group hover:shadow-md transition-all duration-200 hover:-translate-y-0.5">
          <div className="flex items-center gap-2 text-muted-foreground text-sm mb-2">
            <div className="p-2 rounded-xl bg-amber-500/10 text-amber-500 group-hover:bg-amber-500 group-hover:text-white transition-colors">
              <Clock className="w-4 h-4" />
            </div>
            Pendentes
          </div>
          <div className="text-2xl font-bold tracking-tight">{pendingOrders.length}</div>
          <div className="text-sm text-amber-600 font-medium">
            {formatCurrency(pendingValue)}
          </div>
        </Card>

        <Card className="p-4 group hover:shadow-md transition-all duration-200 hover:-translate-y-0.5">
          <div className="flex items-center gap-2 text-muted-foreground text-sm mb-2">
            <div className="p-2 rounded-xl bg-green-500/10 text-green-500 group-hover:bg-green-500 group-hover:text-white transition-colors">
              <TrendingUp className="w-4 h-4" />
            </div>
            Convertidos
          </div>
          <div className="text-2xl font-bold tracking-tight">{convertedOrders.length}</div>
          <div className="text-sm text-green-600 font-medium">
            {formatCurrency(convertedValue)}
          </div>
        </Card>

        <Card className="p-4 group hover:shadow-md transition-all duration-200 hover:-translate-y-0.5">
          <div className="flex items-center gap-2 text-muted-foreground text-sm mb-2">
            <div className="p-2 rounded-xl bg-red-500/10 text-red-500 group-hover:bg-red-500 group-hover:text-white transition-colors">
              <TrendingDown className="w-4 h-4" />
            </div>
            Cancelados
          </div>
          <div className="text-2xl font-bold tracking-tight">{cancelledOrders.length}</div>
          <div className="text-sm text-red-600 font-medium">
            {formatCurrency(cancelledValue)}
          </div>
        </Card>

        <Card className="p-4 group hover:shadow-md transition-all duration-200 hover:-translate-y-0.5">
          <div className="flex items-center gap-2 text-muted-foreground text-sm mb-2">
            <div className="p-2 rounded-xl bg-purple-500/10 text-purple-500 group-hover:bg-purple-500 group-hover:text-white transition-colors">
              <ShoppingCart className="w-4 h-4" />
            </div>
            Abandonados
          </div>
          <div className="text-2xl font-bold tracking-tight">{abandonedCarts.length}</div>
          <div className="text-sm text-purple-600 font-medium">
            {formatCurrency(abandonedValue + abandonedWithContactValue)}
          </div>
        </Card>
      </div>

      {/* Secondary metrics */}
      <div className="grid gap-3 grid-cols-1 sm:grid-cols-3">
        <Card className="p-4 flex items-center gap-4 hover:shadow-md transition-all duration-200">
          <div className="p-3 rounded-xl bg-primary/10 group-hover:bg-primary transition-colors">
            <BarChart3 className="w-5 h-5 text-primary" />
          </div>
          <div>
            <div className="text-sm text-muted-foreground">Taxa de Conversão</div>
            <div className="text-xl font-bold tracking-tight">{conversionRate}%</div>
          </div>
        </Card>

        <Card className="p-4 flex items-center gap-4 hover:shadow-md transition-all duration-200">
          <div className="p-3 rounded-xl bg-amber-500/10">
            <Clock className="w-5 h-5 text-amber-500" />
          </div>
          <div>
            <div className="text-sm text-muted-foreground">Tempo Médio Pendente</div>
            <div className="text-xl font-bold tracking-tight">{avgTimeInPending.toFixed(1)} dias</div>
          </div>
        </Card>

        <Card className="p-4 flex items-center gap-4 hover:shadow-md transition-all duration-200">
          <div className="p-3 rounded-xl bg-green-500/10">
            <DollarSign className="w-5 h-5 text-green-500" />
          </div>
          <div>
            <div className="text-sm text-muted-foreground">Recuperáveis</div>
            <div className="text-xl font-bold tracking-tight">
              {abandonedWithContact.length} ({formatCurrency(abandonedWithContactValue)})
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
};
