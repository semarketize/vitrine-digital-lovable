import { Calendar, Copy, DollarSign, FileText, TrendingUp } from "lucide-react";
import { SEOHead } from "@/components/SEOHead";
import { LoadingCard } from "@/components/ui/loading-skeleton";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

const Dashboard = () => {
  const { data: user } = useQuery({
    queryKey: ["user"],
    queryFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");
      return user;
    },
  });

  const { data: store } = useQuery({
    queryKey: ["store", user?.id],
    enabled: !!user?.id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("stores")
        .select("*")
        .eq("user_id", user!.id)
        .single();
      if (error) throw error;
      return data;
    },
  });

  const { data: orders, isLoading: isLoadingOrders } = useQuery({
    queryKey: ["dashboard-orders", store?.id],
    enabled: !!store?.id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("orders")
        .select("*")
        .eq("store_id", store!.id)
        .order("created_at", { ascending: false })
        .limit(10);
      if (error) throw error;
      return data;
    },
  });

  const totalRevenue = orders?.filter(o => o.status === "converted").reduce((sum, o) => sum + Number(o.total_amount), 0) || 0;
  const pendingOrders = orders?.filter(o => o.status === "pending").length || 0;
  const pendingValue = orders?.filter(o => o.status === "pending").reduce((sum, o) => sum + Number(o.total_amount), 0) || 0;
  const avgTicket = orders?.filter(o => o.status === "converted").length ? totalRevenue / orders.filter(o => o.status === "converted").length : 0;

  const copyStoreLink = () => {
    if (store?.slug) {
      const link = `${window.location.origin}/store/${store.slug}`;
      navigator.clipboard.writeText(link);
      toast.success("Link copiado!");
    }
  };
  return (
    <div className="space-y-6">
      <SEOHead
        title="Dashboard - Admin"
        description="Visão geral das suas vendas e métricas"
        noindex={true}
      />
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Olá, {user?.email?.split("@")[0] || "Usuário"} 👋</h1>
        </div>
        <div className="flex items-center gap-4">
          <Select defaultValue="30">
            <SelectTrigger className="w-48">
              <Calendar className="w-4 h-4 mr-2" />
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="today">Hoje</SelectItem>
              <SelectItem value="yesterday">Ontem</SelectItem>
              <SelectItem value="7">Últimos 7 dias</SelectItem>
              <SelectItem value="30">Últimos 30 dias</SelectItem>
              <SelectItem value="90">Últimos 90 dias</SelectItem>
            </SelectContent>
          </Select>
          <Button variant="outline" size="sm" className="gap-2" onClick={copyStoreLink}>
            <Copy className="w-4 h-4" />
            Copiar Link
          </Button>
        </div>
      </div>

      {isLoadingOrders ? (
        <div className="grid gap-6 md:grid-cols-3">
          <LoadingCard />
          <LoadingCard />
          <LoadingCard />
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-3">
          <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              FATURAMENTO TOTAL
            </CardTitle>
            <DollarSign className="w-4 h-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">R$ {totalRevenue.toFixed(2)}</div>
            <p className="text-sm text-muted-foreground mt-1">
              {orders?.filter(o => o.status === "converted").length || 0} vendas
            </p>
          </CardContent>
        </Card>

        <Card className="border-primary">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              OPORTUNIDADES
            </CardTitle>
            <FileText className="w-4 h-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{pendingOrders}</div>
            <p className="text-sm text-primary mt-1">
              Valor total: R$ {pendingValue.toFixed(2)}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              TICKET MÉDIO
            </CardTitle>
            <TrendingUp className="w-4 h-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">R$ {avgTicket.toFixed(2)}</div>
            <p className="text-sm text-muted-foreground mt-1">
              {orders?.filter(o => o.status === "converted").length || 0} vendas convertidas
            </p>
          </CardContent>
        </Card>
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="w-5 h-5" />
            Últimos Pedidos
          </CardTitle>
        </CardHeader>
        <CardContent>
          {orders && orders.length > 0 ? (
            <div className="space-y-4">
              {orders.slice(0, 5).map((order) => (
                <div key={order.id} className="flex items-center justify-between border-b pb-3 last:border-0">
                  <div>
                    <div className="font-semibold">{order.order_number}</div>
                    <div className="text-sm text-muted-foreground">{order.customer_name}</div>
                  </div>
                  <div className="text-right">
                    <div className="font-semibold">R$ {Number(order.total_amount).toFixed(2)}</div>
                    <div className="text-sm text-muted-foreground">
                      {order.status === "pending" && "Pendente"}
                      {order.status === "converted" && "Convertido"}
                      {order.status === "cancelled" && "Cancelado"}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              Nenhum pedido encontrado
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default Dashboard;
