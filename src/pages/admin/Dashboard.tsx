import { Calendar, Copy, DollarSign, FileText, TrendingUp, Bell, Package, BarChart3 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { SEOHead } from "@/components/SEOHead";
import { LoadingCard } from "@/components/ui/loading-skeleton";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useEffect, useState } from "react";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar } from "recharts";
import { SetupChecklist } from "@/components/admin/SetupChecklist";
import { QuickSetupWizard } from "@/components/admin/QuickSetupWizard";
import { useOnboardingProgress } from "@/hooks/useOnboardingProgress";

const Dashboard = () => {
  const navigate = useNavigate();
  const [newOrdersCount, setNewOrdersCount] = useState(0);
  const [dateRange, setDateRange] = useState("30");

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

  const {
    setupStatus,
    progress,
    shouldShowWizard,
    shouldShowChecklist,
    completeWizard,
    dismissChecklist,
    isLoading: isLoadingOnboarding,
  } = useOnboardingProgress(store?.id);

  const { data: orders, isLoading: isLoadingOrders } = useQuery({
    queryKey: ["dashboard-orders", store?.id, dateRange],
    enabled: !!store?.id,
    queryFn: async () => {
      const now = new Date();
      const daysAgo = parseInt(dateRange);
      const startDate = new Date(now.setDate(now.getDate() - daysAgo));
      
      const { data, error } = await supabase
        .from("orders")
        .select("*, order_items(product_name, quantity, unit_price)")
        .eq("store_id", store!.id)
        .gte("created_at", startDate.toISOString())
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  // Realtime notifications for new orders
  useEffect(() => {
    if (!store?.id) return;

    const channel = supabase
      .channel("orders-changes")
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "orders",
          filter: `store_id=eq.${store.id}`,
        },
        (payload) => {
          setNewOrdersCount((prev) => prev + 1);
          toast.success("🎉 Novo pedido recebido!", {
            description: `Pedido ${payload.new.order_number}`,
            duration: 5000,
          });
          // Play notification sound
          const audio = new Audio("data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdJivrJBhNjVgodDbq2EcBj+a2/LDciUFLIHO8tiJNwgZaLvt559NEAxQp+PwtmMcBjiR1/LMeSwFJHfH8N2QQAoUXrTp66hVFApGn+DyvmwhBSuBzvLZiTcIGWi77eefTRAMUKfj8LZjHAY4ktfyy3ksBSR3x/DdkEAKFF606+uoVRQKRp/g8r5sIQUrgs7y2Ik3CBlou+3nn00QDFCn4/C2YxwGOJLX8st5LAUkd8fw3ZBAC=");
          audio.play().catch(() => {});
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [store?.id]);

  const totalRevenue = orders?.filter(o => o.status === "converted").reduce((sum, o) => sum + Number(o.total_amount), 0) || 0;
  const pendingOrders = orders?.filter(o => o.status === "pending").length || 0;
  const pendingValue = orders?.filter(o => o.status === "pending").reduce((sum, o) => sum + Number(o.total_amount), 0) || 0;
  const avgTicket = orders?.filter(o => o.status === "converted").length ? totalRevenue / orders.filter(o => o.status === "converted").length : 0;
  const conversionRate = orders?.length ? (orders.filter(o => o.status === "converted").length / orders.length) * 100 : 0;

  // Sales chart data
  const salesChartData = orders
    ?.filter(o => o.status === "converted")
    .reduce((acc: any[], order) => {
      const date = new Date(order.created_at).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });
      const existing = acc.find(item => item.date === date);
      if (existing) {
        existing.value += Number(order.total_amount);
      } else {
        acc.push({ date, value: Number(order.total_amount) });
      }
      return acc;
    }, [])
    .slice(-7) || [];

  // Top products data
  const topProducts = orders
    ?.flatMap(o => o.order_items || [])
    .reduce((acc: any[], item) => {
      const existing = acc.find(p => p.name === item.product_name);
      if (existing) {
        existing.quantity += item.quantity;
        existing.revenue += Number(item.unit_price) * item.quantity;
      } else {
        acc.push({
          name: item.product_name,
          quantity: item.quantity,
          revenue: Number(item.unit_price) * item.quantity,
        });
      }
      return acc;
    }, [])
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 5) || [];

  const copyStoreLink = () => {
    if (store?.slug) {
      const link = `${window.location.origin}/store/${store.slug}`;
      navigator.clipboard.writeText(link);
      toast.success("Link copiado!");
    }
  };

  return (
    <div className="space-y-5">
      <SEOHead
        title="Dashboard - Admin"
        description="Visão geral das suas vendas e métricas"
        noindex={true}
      />
      
      {/* Quick Setup Wizard for new stores */}
      {store && shouldShowWizard && !isLoadingOnboarding && (
        <QuickSetupWizard
          open={true}
          onComplete={completeWizard}
          storeId={store.id}
          storeSlug={store.slug}
        />
      )}
      
      {/* Setup Checklist for incomplete setups */}
      {store && shouldShowChecklist && setupStatus && !shouldShowWizard && !isLoadingOnboarding && (
        <SetupChecklist
          hasProducts={setupStatus.hasProducts}
          hasLocation={setupStatus.hasLocation}
          hasDeliveryConfig={setupStatus.hasDeliveryConfig}
          completionPercentage={setupStatus.completionPercentage}
          storeSlug={store.slug}
          onDismiss={dismissChecklist}
        />
      )}
      
      <div className="flex flex-col gap-4">
        <div>
          <h1 className="text-2xl font-bold">Olá, {user?.email?.split("@")[0] || "Usuário"} 👋</h1>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {newOrdersCount > 0 && (
            <Button variant="default" size="sm" className="gap-2 animate-pulse" onClick={() => setNewOrdersCount(0)}>
              <Bell className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{newOrdersCount} {newOrdersCount === 1 ? "novo pedido" : "novos pedidos"}</span>
              <span className="sm:hidden">{newOrdersCount}</span>
            </Button>
          )}
          <Select value={dateRange} onValueChange={setDateRange}>
            <SelectTrigger className="w-full sm:w-44">
              <Calendar className="w-3.5 h-3.5 mr-2" />
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="7">Últimos 7 dias</SelectItem>
              <SelectItem value="30">Últimos 30 dias</SelectItem>
              <SelectItem value="90">Últimos 90 dias</SelectItem>
            </SelectContent>
          </Select>
          <Button variant="outline" size="sm" className="gap-2 flex-1 sm:flex-initial" onClick={copyStoreLink}>
            <Copy className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Copiar Link</span>
          </Button>
        </div>
      </div>

      {isLoadingOrders ? (
        <div className="grid gap-4 md:grid-cols-4">
          <LoadingCard />
          <LoadingCard />
          <LoadingCard />
          <LoadingCard />
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-4">
          <Card className="border-border">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-xs font-medium text-muted-foreground tracking-wide">
                FATURAMENTO TOTAL
              </CardTitle>
              <DollarSign className="w-3.5 h-3.5 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">R$ {totalRevenue.toFixed(2)}</div>
              <p className="text-xs text-muted-foreground mt-1">
                {orders?.filter(o => o.status === "converted").length || 0} vendas
              </p>
            </CardContent>
          </Card>

          <Card className="border-primary/50 bg-primary/5">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-xs font-medium text-muted-foreground tracking-wide">
                OPORTUNIDADES
              </CardTitle>
              <FileText className="w-3.5 h-3.5 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{pendingOrders}</div>
              <p className="text-xs text-primary mt-1 font-medium">
                Valor total: R$ {pendingValue.toFixed(2)}
              </p>
            </CardContent>
          </Card>

          <Card className="border-border">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-xs font-medium text-muted-foreground tracking-wide">
                TICKET MÉDIO
              </CardTitle>
              <TrendingUp className="w-3.5 h-3.5 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">R$ {avgTicket.toFixed(2)}</div>
              <p className="text-xs text-muted-foreground mt-1">
                {orders?.filter(o => o.status === "converted").length || 0} vendas convertidas
              </p>
            </CardContent>
          </Card>

          <Card className="border-border">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-xs font-medium text-muted-foreground tracking-wide">
                TAXA DE CONVERSÃO
              </CardTitle>
              <Package className="w-3.5 h-3.5 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{conversionRate.toFixed(1)}%</div>
              <p className="text-xs text-muted-foreground mt-1">
                {orders?.filter(o => o.status === "converted").length || 0} de {orders?.length || 0} pedidos
              </p>
            </CardContent>
          </Card>
        </div>
      )}

      {!isLoadingOrders && salesChartData.length > 0 && (
        <div className="grid gap-4 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <TrendingUp className="w-4 h-4" />
                Vendas dos Últimos 7 Dias
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={200}>
                <LineChart data={salesChartData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" />
                  <YAxis />
                  <Tooltip formatter={(value: number) => `R$ ${value.toFixed(2)}`} />
                  <Line type="monotone" dataKey="value" stroke="hsl(var(--primary))" strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Package className="w-4 h-4" />
                Top 5 Produtos
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={topProducts}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                  <YAxis />
                  <Tooltip formatter={(value: number) => `R$ ${value.toFixed(2)}`} />
                  <Bar dataKey="revenue" fill="hsl(var(--primary))" />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <FileText className="w-4 h-4" />
              Últimos Pedidos
            </CardTitle>
          </CardHeader>
          <CardContent>
            {orders && orders.length > 0 ? (
              <div className="space-y-3">
                {orders.slice(0, 5).map((order) => (
                  <div key={order.id} className="flex items-center justify-between border-b pb-2.5 last:border-0">
                    <div>
                      <div className="font-semibold text-sm">{order.order_number}</div>
                      <div className="text-xs text-muted-foreground">{order.customer_name}</div>
                    </div>
                    <div className="text-right">
                      <div className="font-semibold text-sm">R$ {Number(order.total_amount).toFixed(2)}</div>
                      <div className="text-xs text-muted-foreground">
                        {order.status === "pending" && "Pendente"}
                        {order.status === "converted" && "Convertido"}
                        {order.status === "cancelled" && "Cancelado"}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-6 text-sm text-muted-foreground">
                Nenhum pedido encontrado
              </div>
            )}
          </CardContent>
        </Card>

        <Card 
          className="cursor-pointer hover:shadow-lg transition-shadow border-primary/50 bg-gradient-to-br from-primary/5 to-primary/10"
          onClick={() => navigate("/admin/reports")}
        >
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <BarChart3 className="w-4 h-4" />
              Relatórios Financeiros
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-sm text-muted-foreground mb-4">
              Análise detalhada de custos, lucros e produtos mais rentáveis
            </div>
            <Button variant="outline" className="w-full">
              Ver Relatório Completo
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Dashboard;
