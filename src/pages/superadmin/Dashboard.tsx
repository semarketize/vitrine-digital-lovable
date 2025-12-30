import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Store, Users, ShoppingBag, DollarSign, TrendingUp, TrendingDown, AlertTriangle } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

const SuperAdminDashboard = () => {
  // Fetch global metrics
  const { data: metrics, isLoading } = useQuery({
    queryKey: ["superadmin-metrics"],
    queryFn: async () => {
      const [
        { count: totalStores },
        { count: totalCustomers },
        { count: totalOrders },
        { data: ordersData }
      ] = await Promise.all([
        supabase.from("stores").select("*", { count: "exact", head: true }),
        supabase.from("customers").select("*", { count: "exact", head: true }),
        supabase.from("orders").select("*", { count: "exact", head: true }),
        supabase.from("orders").select("total_amount, created_at")
      ]);

      const totalRevenue = ordersData?.reduce((sum, order) => sum + Number(order.total_amount), 0) || 0;
      const avgTicket = totalOrders ? totalRevenue / totalOrders : 0;

      // Calculate growth (mock - would need historical data)
      const storesGrowth = 0; // Placeholder
      const customersGrowth = 0;
      const ordersGrowth = 0;

      return {
        totalStores: totalStores || 0,
        totalCustomers: totalCustomers || 0,
        totalOrders: totalOrders || 0,
        totalRevenue,
        avgTicket,
        storesGrowth,
        customersGrowth,
        ordersGrowth,
      };
    },
  });

  // Fetch recent stores
  const { data: recentStores } = useQuery({
    queryKey: ["recent-stores"],
    queryFn: async () => {
      const { data } = await supabase
        .from("stores")
        .select("name, city, created_at")
        .order("created_at", { ascending: false })
        .limit(5);
      return data || [];
    },
  });

  // Fetch alerts (stores without sales) - optimized to avoid N+1
  const { data: alerts } = useQuery({
    queryKey: ["admin-alerts"],
    queryFn: async () => {
      // Get all stores
      const { data: stores } = await supabase
        .from("stores")
        .select("id, name");

      if (!stores || stores.length === 0) return [];

      // Get all store_ids that have at least one order
      const { data: ordersData } = await supabase
        .from("orders")
        .select("store_id");

      const storesWithOrders = new Set(ordersData?.map(o => o.store_id) || []);

      // Filter stores that have no orders
      return stores.filter(store => !storesWithOrders.has(store.id));
    },
  });

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {[...Array(4)].map((_, i) => (
            <Card key={i}>
              <CardHeader className="pb-2">
                <Skeleton className="h-4 w-24" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-8 w-16" />
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  const statCards = [
    {
      title: "Total de Lojas",
      value: metrics?.totalStores || 0,
      icon: Store,
      growth: metrics?.storesGrowth || 0,
      description: "Lojas ativas na plataforma",
    },
    {
      title: "Total de Clientes",
      value: metrics?.totalCustomers || 0,
      icon: Users,
      growth: metrics?.customersGrowth || 0,
      description: "Clientes cadastrados",
    },
    {
      title: "Total de Pedidos",
      value: metrics?.totalOrders || 0,
      icon: ShoppingBag,
      growth: metrics?.ordersGrowth || 0,
      description: "Pedidos realizados",
    },
    {
      title: "Faturamento Total",
      value: `R$ ${(metrics?.totalRevenue || 0).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      icon: DollarSign,
      growth: 0,
      description: `Ticket médio: R$ ${(metrics?.avgTicket || 0).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold bg-gradient-to-r from-purple-600 to-blue-600 bg-clip-text text-transparent">
          Dashboard Master
        </h1>
        <p className="text-muted-foreground mt-1">
          Visão geral da plataforma Vitrine Digital
        </p>
      </div>

      {/* Metrics Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {statCards.map((stat, index) => {
          const Icon = stat.icon;
          const isPositive = stat.growth >= 0;
          
          return (
            <Card key={index} className="hover:shadow-lg transition-shadow">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">
                  {stat.title}
                </CardTitle>
                <Icon className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stat.value}</div>
                <p className="text-xs text-muted-foreground mt-1">
                  {stat.description}
                </p>
                {stat.growth !== 0 && (
                  <div className={`flex items-center gap-1 mt-2 text-xs ${isPositive ? 'text-green-600' : 'text-red-600'}`}>
                    {isPositive ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                    <span>{Math.abs(stat.growth)}% vs mês anterior</span>
                  </div>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {/* Recent Stores */}
        <Card>
          <CardHeader>
            <CardTitle>Lojas Recentes</CardTitle>
            <CardDescription>Últimas lojas cadastradas na plataforma</CardDescription>
          </CardHeader>
          <CardContent>
            {recentStores && recentStores.length > 0 ? (
              <div className="space-y-3">
                {recentStores.map((store, index) => (
                  <div key={index} className="flex items-center justify-between py-2 border-b last:border-0">
                    <div>
                      <div className="font-medium text-sm">{store.name}</div>
                      <div className="text-xs text-muted-foreground">{store.city || "Sem cidade"}</div>
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {new Date(store.created_at).toLocaleDateString('pt-BR')}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground text-center py-4">
                Nenhuma loja cadastrada ainda
              </p>
            )}
          </CardContent>
        </Card>

        {/* Alerts */}
        <Card>
          <CardHeader>
            <CardTitle>Alertas</CardTitle>
            <CardDescription>Lojas que precisam de atenção</CardDescription>
          </CardHeader>
          <CardContent>
            {alerts && alerts.length > 0 ? (
              <div className="space-y-3">
                {alerts.map((store, index) => (
                  <Alert key={index} variant="destructive" className="py-3">
                    <AlertTriangle className="h-4 w-4" />
                    <AlertTitle className="text-sm font-medium">{store.name}</AlertTitle>
                    <AlertDescription className="text-xs">
                      Loja sem vendas ainda
                    </AlertDescription>
                  </Alert>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground text-center py-4">
                Nenhum alerta no momento
              </p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default SuperAdminDashboard;
