import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { TrendingUp, TrendingDown, Store, ShoppingCart, Users, DollarSign, Activity } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

interface MetricCardProps {
  title: string;
  value: string | number;
  change?: number;
  changeLabel?: string;
  icon: React.ReactNode;
  loading?: boolean;
}

const MetricCard = ({ title, value, change, changeLabel, icon, loading }: MetricCardProps) => {
  if (loading) {
    return (
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-8 w-8 rounded" />
        </CardHeader>
        <CardContent>
          <Skeleton className="h-8 w-32 mb-2" />
          <Skeleton className="h-3 w-20" />
        </CardContent>
      </Card>
    );
  }

  const isPositive = change && change > 0;
  const isNegative = change && change < 0;

  return (
    <Card className="hover:shadow-md transition-shadow">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">{title}</CardTitle>
        <div className="h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center">
          {icon}
        </div>
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold">{value}</div>
        {change !== undefined && (
          <div className="flex items-center gap-1 mt-1">
            {isPositive && <TrendingUp className="h-3 w-3 text-green-500" />}
            {isNegative && <TrendingDown className="h-3 w-3 text-red-500" />}
            <span className={`text-xs ${isPositive ? 'text-green-500' : isNegative ? 'text-red-500' : 'text-muted-foreground'}`}>
              {isPositive ? '+' : ''}{change.toFixed(1)}% {changeLabel || 'vs período anterior'}
            </span>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export const RealTimeMetrics = () => {
  const { data: metrics, isLoading } = useQuery({
    queryKey: ["superadmin-realtime-metrics"],
    queryFn: async () => {
      const now = new Date();
      const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      const yesterday = new Date(today.getTime() - 24 * 60 * 60 * 1000);
      const lastWeek = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);
      const twoWeeksAgo = new Date(today.getTime() - 14 * 24 * 60 * 60 * 1000);

      // Métricas atuais
      const [storesResult, customersResult, ordersToday, ordersYesterday, ordersThisWeek, ordersLastWeek] = await Promise.all([
        supabase.from("stores").select("id, created_at", { count: "exact" }),
        supabase.from("customers").select("id", { count: "exact" }),
        supabase.from("orders").select("total_amount").gte("created_at", today.toISOString()),
        supabase.from("orders").select("total_amount").gte("created_at", yesterday.toISOString()).lt("created_at", today.toISOString()),
        supabase.from("orders").select("total_amount").gte("created_at", lastWeek.toISOString()),
        supabase.from("orders").select("total_amount").gte("created_at", twoWeeksAgo.toISOString()).lt("created_at", lastWeek.toISOString()),
      ]);

      // Lojas criadas essa semana vs semana anterior
      const storesThisWeek = storesResult.data?.filter(s => new Date(s.created_at) >= lastWeek).length || 0;
      const storesCreatedLastWeek = storesResult.data?.filter(s => {
        const date = new Date(s.created_at);
        return date >= twoWeeksAgo && date < lastWeek;
      }).length || 0;

      // Revenue calculations
      const revenueToday = ordersToday.data?.reduce((sum, o) => sum + (o.total_amount || 0), 0) || 0;
      const revenueYesterday = ordersYesterday.data?.reduce((sum, o) => sum + (o.total_amount || 0), 0) || 0;
      const revenueThisWeek = ordersThisWeek.data?.reduce((sum, o) => sum + (o.total_amount || 0), 0) || 0;
      const revenueLastWeek = ordersLastWeek.data?.reduce((sum, o) => sum + (o.total_amount || 0), 0) || 0;

      // Calculate changes
      const revenueChange = revenueYesterday > 0 ? ((revenueToday - revenueYesterday) / revenueYesterday) * 100 : 0;
      const weeklyRevenueChange = revenueLastWeek > 0 ? ((revenueThisWeek - revenueLastWeek) / revenueLastWeek) * 100 : 0;
      const storesChange = storesCreatedLastWeek > 0 ? ((storesThisWeek - storesCreatedLastWeek) / storesCreatedLastWeek) * 100 : 0;
      const ordersChange = (ordersLastWeek.data?.length || 0) > 0 
        ? (((ordersThisWeek.data?.length || 0) - (ordersLastWeek.data?.length || 0)) / (ordersLastWeek.data?.length || 1)) * 100 
        : 0;

      // Lojas ativas (com atividade nos últimos 30 min)
      const thirtyMinAgo = new Date(now.getTime() - 30 * 60 * 1000);
      const activeStoresResult = await supabase
        .from("store_analytics")
        .select("store_id")
        .gte("created_at", thirtyMinAgo.toISOString());
      
      const activeStores = new Set(activeStoresResult.data?.map(a => a.store_id)).size;

      return {
        totalStores: storesResult.count || 0,
        totalCustomers: customersResult.count || 0,
        revenueToday,
        revenueThisWeek,
        ordersToday: ordersToday.data?.length || 0,
        ordersThisWeek: ordersThisWeek.data?.length || 0,
        activeStores,
        revenueChange,
        weeklyRevenueChange,
        storesChange,
        ordersChange,
        avgTicket: (ordersThisWeek.data?.length || 0) > 0 ? revenueThisWeek / (ordersThisWeek.data?.length || 1) : 0,
      };
    },
    refetchInterval: 30000, // Atualiza a cada 30 segundos
  });

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat("pt-BR", {
      style: "currency",
      currency: "BRL",
    }).format(value);
  };

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
      <MetricCard
        title="Receita Hoje"
        value={formatCurrency(metrics?.revenueToday || 0)}
        change={metrics?.revenueChange}
        changeLabel="vs ontem"
        icon={<DollarSign className="h-4 w-4 text-primary" />}
        loading={isLoading}
      />
      <MetricCard
        title="Receita Semanal"
        value={formatCurrency(metrics?.revenueThisWeek || 0)}
        change={metrics?.weeklyRevenueChange}
        changeLabel="vs semana anterior"
        icon={<TrendingUp className="h-4 w-4 text-primary" />}
        loading={isLoading}
      />
      <MetricCard
        title="Pedidos Hoje"
        value={metrics?.ordersToday || 0}
        icon={<ShoppingCart className="h-4 w-4 text-primary" />}
        loading={isLoading}
      />
      <MetricCard
        title="Pedidos Semana"
        value={metrics?.ordersThisWeek || 0}
        change={metrics?.ordersChange}
        icon={<ShoppingCart className="h-4 w-4 text-primary" />}
        loading={isLoading}
      />
      <MetricCard
        title="Total de Lojas"
        value={metrics?.totalStores || 0}
        change={metrics?.storesChange}
        changeLabel="novas esta semana"
        icon={<Store className="h-4 w-4 text-primary" />}
        loading={isLoading}
      />
      <MetricCard
        title="Lojas Online"
        value={metrics?.activeStores || 0}
        icon={<Activity className="h-4 w-4 text-green-500" />}
        loading={isLoading}
      />
      <MetricCard
        title="Total Clientes"
        value={metrics?.totalCustomers || 0}
        icon={<Users className="h-4 w-4 text-primary" />}
        loading={isLoading}
      />
      <MetricCard
        title="Ticket Médio"
        value={formatCurrency(metrics?.avgTicket || 0)}
        icon={<DollarSign className="h-4 w-4 text-primary" />}
        loading={isLoading}
      />
    </div>
  );
};
