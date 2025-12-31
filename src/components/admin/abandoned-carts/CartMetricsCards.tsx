import { Card } from "@/components/ui/card";
import { ShoppingCart, MessageCircle, CheckCircle, XCircle, Clock, TrendingUp } from "lucide-react";
import { formatCurrency } from "@/lib/utils";

interface CartWithStatus {
  id: string;
  status?: string | null;
  cart_total: number;
  recovered_at?: string | null;
}

interface CartMetricsCardsProps {
  carts: CartWithStatus[];
}

export const CartMetricsCards = ({ carts }: CartMetricsCardsProps) => {
  const abandoned = carts.filter(c => c.status === 'abandoned' || (!c.status && !c.recovered_at));
  const contacted = carts.filter(c => c.status === 'contacted');
  const recovered = carts.filter(c => c.status === 'recovered' || c.recovered_at);
  const lost = carts.filter(c => c.status === 'lost');
  const expired = carts.filter(c => c.status === 'expired');

  const totalAbandoned = abandoned.reduce((sum, c) => sum + c.cart_total, 0);
  const totalContacted = contacted.reduce((sum, c) => sum + c.cart_total, 0);
  const totalRecovered = recovered.reduce((sum, c) => sum + c.cart_total, 0);
  const totalLost = lost.reduce((sum, c) => sum + c.cart_total, 0);

  const actionableCarts = abandoned.length + contacted.length;
  const resolvedCarts = recovered.length + lost.length;
  const recoveryRate = resolvedCarts > 0 
    ? Math.round((recovered.length / resolvedCarts) * 100) 
    : 0;

  const metrics = [
    {
      label: "Abandonados",
      count: abandoned.length,
      value: totalAbandoned,
      icon: ShoppingCart,
      color: "text-orange-500",
      bgColor: "bg-orange-500/10",
    },
    {
      label: "Contatados",
      count: contacted.length,
      value: totalContacted,
      icon: MessageCircle,
      color: "text-blue-500",
      bgColor: "bg-blue-500/10",
    },
    {
      label: "Recuperados",
      count: recovered.length,
      value: totalRecovered,
      icon: CheckCircle,
      color: "text-green-500",
      bgColor: "bg-green-500/10",
    },
    {
      label: "Perdidos",
      count: lost.length,
      value: totalLost,
      icon: XCircle,
      color: "text-muted-foreground",
      bgColor: "bg-muted",
    },
  ];

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {metrics.map((metric) => (
          <Card key={metric.label} className="p-4">
            <div className="flex items-center gap-3">
              <div className={`p-2 rounded-lg ${metric.bgColor}`}>
                <metric.icon className={`w-5 h-5 ${metric.color}`} />
              </div>
              <div>
                <div className="text-2xl font-bold">{metric.count}</div>
                <div className="text-xs text-muted-foreground">{metric.label}</div>
              </div>
            </div>
            <div className={`text-sm font-medium mt-2 ${metric.color}`}>
              {formatCurrency(metric.value)}
            </div>
          </Card>
        ))}
      </div>

      {/* Summary Row */}
      <div className="flex flex-wrap items-center gap-4 text-sm">
        <div className="flex items-center gap-2 text-muted-foreground">
          <Clock className="w-4 h-4" />
          <span>Expirados: {expired.length}</span>
        </div>
        <div className="flex items-center gap-2">
          <TrendingUp className="w-4 h-4 text-green-500" />
          <span>
            Taxa de Recuperação: <strong className="text-green-500">{recoveryRate}%</strong>
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-muted-foreground">Valor Recuperado:</span>
          <strong className="text-green-500">{formatCurrency(totalRecovered)}</strong>
        </div>
      </div>
    </div>
  );
};
