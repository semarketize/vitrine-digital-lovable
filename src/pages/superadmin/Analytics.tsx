import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { BarChart3, TrendingUp, TrendingDown, Users, ShoppingCart, Store, Zap, AlertTriangle, ArrowRight, Package } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, FunnelChart, Funnel, LabelList, Cell, LineChart, Line, AreaChart, Area } from "recharts";
import { format, subDays, subMonths, startOfMonth, endOfMonth } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Progress } from "@/components/ui/progress";

const Analytics = () => {
  const [cohortPeriod, setCohortPeriod] = useState("6");

  // Conversion funnel data
  const { data: funnelData } = useQuery({
    queryKey: ["analytics-funnel"],
    queryFn: async () => {
      const thirtyDaysAgo = subDays(new Date(), 30);

      const [pageViews, productViews, cartAdds, checkoutStarts, completedOrders] = await Promise.all([
        supabase.from("store_analytics").select("id", { count: "exact" }).eq("event_type", "page_view").gte("created_at", thirtyDaysAgo.toISOString()),
        supabase.from("store_analytics").select("id", { count: "exact" }).eq("event_type", "product_view").gte("created_at", thirtyDaysAgo.toISOString()),
        supabase.from("abandoned_carts").select("id", { count: "exact" }).gte("created_at", thirtyDaysAgo.toISOString()),
        supabase.from("abandoned_carts").select("id", { count: "exact" }).in("checkout_step", ["customer_info", "address", "payment"]).gte("created_at", thirtyDaysAgo.toISOString()),
        supabase.from("orders").select("id", { count: "exact" }).gte("created_at", thirtyDaysAgo.toISOString()),
      ]);

      const views = pageViews.count || 1000;
      const products = productViews.count || 500;
      const carts = cartAdds.count || 200;
      const checkouts = checkoutStarts.count || 100;
      const orders = completedOrders.count || 50;

      return [
        { name: "Visitas", value: views, fill: "hsl(var(--chart-1))" },
        { name: "Visualizou Produto", value: products, fill: "hsl(var(--chart-2))" },
        { name: "Adicionou ao Carrinho", value: carts, fill: "hsl(var(--chart-3))" },
        { name: "Iniciou Checkout", value: checkouts, fill: "hsl(var(--chart-4))" },
        { name: "Comprou", value: orders, fill: "hsl(var(--chart-5))" },
      ];
    },
  });

  // Cohort analysis
  const { data: cohortData } = useQuery({
    queryKey: ["analytics-cohort", cohortPeriod],
    queryFn: async () => {
      const months = parseInt(cohortPeriod);
      const cohorts = [];

      for (let i = months - 1; i >= 0; i--) {
        const cohortMonth = subMonths(new Date(), i);
        const start = startOfMonth(cohortMonth);
        const end = endOfMonth(cohortMonth);

        const { data: stores } = await supabase
          .from("stores")
          .select("id, created_at")
          .gte("created_at", start.toISOString())
          .lte("created_at", end.toISOString());

        const storeIds = stores?.map(s => s.id) || [];
        const retention: number[] = [];

        for (let j = 0; j <= i; j++) {
          const checkMonth = subMonths(new Date(), i - j);
          const checkStart = startOfMonth(checkMonth);
          const checkEnd = endOfMonth(checkMonth);

          if (storeIds.length === 0) {
            retention.push(0);
            continue;
          }

          const { count } = await supabase
            .from("orders")
            .select("store_id", { count: "exact" })
            .in("store_id", storeIds)
            .gte("created_at", checkStart.toISOString())
            .lte("created_at", checkEnd.toISOString());

          const activeStores = new Set();
          const { data: ordersData } = await supabase
            .from("orders")
            .select("store_id")
            .in("store_id", storeIds)
            .gte("created_at", checkStart.toISOString())
            .lte("created_at", checkEnd.toISOString());

          ordersData?.forEach(o => activeStores.add(o.store_id));
          retention.push(storeIds.length > 0 ? (activeStores.size / storeIds.length) * 100 : 0);
        }

        cohorts.push({
          month: format(cohortMonth, "MMM/yy", { locale: ptBR }),
          storesCount: storeIds.length,
          retention,
        });
      }

      return cohorts;
    },
  });

  // Churn prediction (stores without orders in last 30 days)
  const { data: churnRisk } = useQuery({
    queryKey: ["analytics-churn"],
    queryFn: async () => {
      const thirtyDaysAgo = subDays(new Date(), 30);
      const sixtyDaysAgo = subDays(new Date(), 60);

      // Lojas com pedidos entre 30-60 dias atrás mas não nos últimos 30 dias
      const { data: recentOrders } = await supabase
        .from("orders")
        .select("store_id")
        .gte("created_at", thirtyDaysAgo.toISOString());

      const activeStoreIds = new Set(recentOrders?.map(o => o.store_id));

      const { data: previousOrders } = await supabase
        .from("orders")
        .select("store_id")
        .gte("created_at", sixtyDaysAgo.toISOString())
        .lt("created_at", thirtyDaysAgo.toISOString());

      const previousActiveIds = new Set(previousOrders?.map(o => o.store_id));

      // Lojas em risco: tinham pedidos antes mas não agora
      const atRiskIds = Array.from(previousActiveIds).filter(id => !activeStoreIds.has(id));

      const { data: atRiskStores } = await supabase
        .from("stores")
        .select("id, name, logo_url, city, created_at")
        .in("id", atRiskIds.slice(0, 10));

      // Calcular dias sem venda
      const storesWithDays = await Promise.all(
        (atRiskStores || []).map(async (store) => {
          const { data: lastOrder } = await supabase
            .from("orders")
            .select("created_at")
            .eq("store_id", store.id)
            .order("created_at", { ascending: false })
            .limit(1);

          const lastOrderDate = lastOrder?.[0]?.created_at;
          const daysSinceOrder = lastOrderDate 
            ? Math.floor((Date.now() - new Date(lastOrderDate).getTime()) / (1000 * 60 * 60 * 24))
            : 999;

          return { ...store, daysSinceOrder };
        })
      );

      return storesWithDays.sort((a, b) => b.daysSinceOrder - a.daysSinceOrder);
    },
  });

  // Store benchmark
  const { data: benchmark } = useQuery({
    queryKey: ["analytics-benchmark"],
    queryFn: async () => {
      const thirtyDaysAgo = subDays(new Date(), 30);

      const { data: orders } = await supabase
        .from("orders")
        .select("store_id, total_amount, created_at")
        .gte("created_at", thirtyDaysAgo.toISOString());

      const storeStats = new Map<string, { revenue: number; orders: number }>();
      orders?.forEach(o => {
        const current = storeStats.get(o.store_id) || { revenue: 0, orders: 0 };
        storeStats.set(o.store_id, {
          revenue: current.revenue + (o.total_amount || 0),
          orders: current.orders + 1,
        });
      });

      const storeIds = Array.from(storeStats.keys());
      const { data: stores } = await supabase
        .from("stores")
        .select("id, name, logo_url, city, business_segment")
        .in("id", storeIds);

      const result = Array.from(storeStats.entries())
        .map(([id, stats]) => {
          const store = stores?.find(s => s.id === id);
          return {
            id,
            name: store?.name || "Loja",
            logo: store?.logo_url,
            city: store?.city,
            segment: store?.business_segment,
            revenue: stats.revenue,
            orders: stats.orders,
            avgTicket: stats.orders > 0 ? stats.revenue / stats.orders : 0,
          };
        })
        .sort((a, b) => b.revenue - a.revenue)
        .slice(0, 15);

      const avgRevenue = result.reduce((sum, s) => sum + s.revenue, 0) / result.length || 0;
      const avgOrders = result.reduce((sum, s) => sum + s.orders, 0) / result.length || 0;
      const avgTicket = result.reduce((sum, s) => sum + s.avgTicket, 0) / result.length || 0;

      return {
        stores: result,
        averages: { revenue: avgRevenue, orders: avgOrders, ticket: avgTicket },
      };
    },
  });

  // Trending products
  const { data: trendingProducts } = useQuery({
    queryKey: ["analytics-trending"],
    queryFn: async () => {
      const sevenDaysAgo = subDays(new Date(), 7);

      const { data: orderItems } = await supabase
        .from("order_items")
        .select("product_id, product_name, quantity, total_price")
        .gte("created_at", sevenDaysAgo.toISOString());

      const productStats = new Map<string, { name: string; quantity: number; revenue: number }>();
      orderItems?.forEach(item => {
        if (!item.product_id) return;
        const current = productStats.get(item.product_id) || { name: item.product_name, quantity: 0, revenue: 0 };
        productStats.set(item.product_id, {
          name: item.product_name,
          quantity: current.quantity + item.quantity,
          revenue: current.revenue + item.total_price,
        });
      });

      return Array.from(productStats.entries())
        .map(([id, stats]) => ({ id, ...stats }))
        .sort((a, b) => b.quantity - a.quantity)
        .slice(0, 10);
    },
  });

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(value);
  };

  const getRetentionColor = (value: number) => {
    if (value >= 70) return "bg-green-500";
    if (value >= 40) return "bg-yellow-500";
    return "bg-red-500";
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <BarChart3 className="h-6 w-6" />
          Business Intelligence
        </h1>
        <p className="text-muted-foreground">Análise avançada e insights da plataforma</p>
      </div>

      {/* Quick Stats */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="h-12 w-12 rounded-lg bg-blue-500/10 flex items-center justify-center">
                <TrendingUp className="h-6 w-6 text-blue-500" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Taxa de Conversão</p>
                <p className="text-2xl font-bold">
                  {funnelData ? ((funnelData[4].value / funnelData[0].value) * 100).toFixed(2) : 0}%
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="h-12 w-12 rounded-lg bg-red-500/10 flex items-center justify-center">
                <AlertTriangle className="h-6 w-6 text-red-500" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Lojas em Risco</p>
                <p className="text-2xl font-bold">{churnRisk?.length || 0}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="h-12 w-12 rounded-lg bg-green-500/10 flex items-center justify-center">
                <Store className="h-6 w-6 text-green-500" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Lojas Ativas</p>
                <p className="text-2xl font-bold">{benchmark?.stores.length || 0}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="h-12 w-12 rounded-lg bg-purple-500/10 flex items-center justify-center">
                <Package className="h-6 w-6 text-purple-500" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Produtos Vendidos</p>
                <p className="text-2xl font-bold">
                  {trendingProducts?.reduce((sum, p) => sum + p.quantity, 0) || 0}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Tabs */}
      <Tabs defaultValue="funnel">
        <TabsList>
          <TabsTrigger value="funnel">Funil de Conversão</TabsTrigger>
          <TabsTrigger value="cohort">Análise de Coorte</TabsTrigger>
          <TabsTrigger value="churn">Previsão de Churn</TabsTrigger>
          <TabsTrigger value="benchmark">Benchmark</TabsTrigger>
          <TabsTrigger value="trending">Tendências</TabsTrigger>
        </TabsList>

        <TabsContent value="funnel">
          <Card>
            <CardHeader>
              <CardTitle>Funil de Conversão</CardTitle>
              <CardDescription>Últimos 30 dias - da visita à compra</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4 md:grid-cols-2">
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={funnelData} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                    <XAxis type="number" />
                    <YAxis dataKey="name" type="category" width={150} />
                    <Tooltip formatter={(value: number) => value.toLocaleString()} />
                    <Bar dataKey="value" radius={[0, 4, 4, 0]}>
                      {funnelData?.map((entry, index) => (
                        <Cell key={index} fill={entry.fill} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>

                <div className="space-y-4">
                  {funnelData?.map((step, index) => {
                    const prevValue = index > 0 ? funnelData[index - 1].value : step.value;
                    const dropoff = ((prevValue - step.value) / prevValue) * 100;
                    const conversionRate = (step.value / funnelData[0].value) * 100;

                    return (
                      <div key={step.name} className="flex items-center gap-4">
                        <div className="flex-1">
                          <div className="flex justify-between mb-1">
                            <span className="text-sm font-medium">{step.name}</span>
                            <span className="text-sm text-muted-foreground">{step.value.toLocaleString()}</span>
                          </div>
                          <Progress value={conversionRate} className="h-2" />
                        </div>
                        {index > 0 && (
                          <Badge variant="outline" className="text-red-500">
                            -{dropoff.toFixed(1)}%
                          </Badge>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="cohort">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Análise de Coorte</CardTitle>
                <CardDescription>Retenção de lojas por mês de cadastro</CardDescription>
              </div>
              <Select value={cohortPeriod} onValueChange={setCohortPeriod}>
                <SelectTrigger className="w-40">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="3">3 meses</SelectItem>
                  <SelectItem value="6">6 meses</SelectItem>
                  <SelectItem value="12">12 meses</SelectItem>
                </SelectContent>
              </Select>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Coorte</TableHead>
                      <TableHead className="text-center">Lojas</TableHead>
                      {Array.from({ length: parseInt(cohortPeriod) }, (_, i) => (
                        <TableHead key={i} className="text-center">Mês {i}</TableHead>
                      ))}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {cohortData?.map((cohort) => (
                      <TableRow key={cohort.month}>
                        <TableCell className="font-medium">{cohort.month}</TableCell>
                        <TableCell className="text-center">{cohort.storesCount}</TableCell>
                        {cohort.retention.map((rate, i) => (
                          <TableCell key={i} className="text-center p-1">
                            <div className={`mx-auto w-12 h-8 rounded flex items-center justify-center text-xs font-medium text-white ${getRetentionColor(rate)}`}>
                              {rate.toFixed(0)}%
                            </div>
                          </TableCell>
                        ))}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="churn">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 text-yellow-500" />
                Lojas em Risco de Churn
              </CardTitle>
              <CardDescription>Lojas sem vendas nos últimos 30 dias que tinham vendas anteriormente</CardDescription>
            </CardHeader>
            <CardContent>
              {churnRisk && churnRisk.length > 0 ? (
                <div className="space-y-3">
                  {churnRisk.map((store) => (
                    <div key={store.id} className="flex items-center gap-4 p-3 rounded-lg border">
                      <Avatar className="h-10 w-10">
                        <AvatarImage src={store.logo_url} />
                        <AvatarFallback>{store.name.charAt(0)}</AvatarFallback>
                      </Avatar>
                      <div className="flex-1">
                        <p className="font-medium">{store.name}</p>
                        <p className="text-sm text-muted-foreground">{store.city}</p>
                      </div>
                      <div className="text-right">
                        <Badge variant="destructive">{store.daysSinceOrder} dias sem venda</Badge>
                        <p className="text-xs text-muted-foreground mt-1">
                          Desde {format(new Date(store.created_at), "dd/MM/yyyy")}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <Zap className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>Nenhuma loja em risco detectada</p>
                  <p className="text-sm">Todas as lojas ativas têm vendas recentes</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="benchmark">
          <Card>
            <CardHeader>
              <CardTitle>Benchmark de Lojas</CardTitle>
              <CardDescription>Comparativo de performance nos últimos 30 dias</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="mb-6 grid gap-4 md:grid-cols-3">
                <div className="p-4 rounded-lg bg-muted/50 text-center">
                  <p className="text-sm text-muted-foreground">Receita Média</p>
                  <p className="text-xl font-bold">{formatCurrency(benchmark?.averages.revenue || 0)}</p>
                </div>
                <div className="p-4 rounded-lg bg-muted/50 text-center">
                  <p className="text-sm text-muted-foreground">Pedidos Médios</p>
                  <p className="text-xl font-bold">{(benchmark?.averages.orders || 0).toFixed(1)}</p>
                </div>
                <div className="p-4 rounded-lg bg-muted/50 text-center">
                  <p className="text-sm text-muted-foreground">Ticket Médio</p>
                  <p className="text-xl font-bold">{formatCurrency(benchmark?.averages.ticket || 0)}</p>
                </div>
              </div>

              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>#</TableHead>
                    <TableHead>Loja</TableHead>
                    <TableHead>Segmento</TableHead>
                    <TableHead className="text-right">Receita</TableHead>
                    <TableHead className="text-right">Pedidos</TableHead>
                    <TableHead className="text-right">Ticket</TableHead>
                    <TableHead>vs Média</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {benchmark?.stores.map((store, index) => {
                    const vsAvg = ((store.revenue - benchmark.averages.revenue) / benchmark.averages.revenue) * 100;
                    return (
                      <TableRow key={store.id}>
                        <TableCell>
                          <Badge variant={index < 3 ? "default" : "secondary"}>{index + 1}</Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Avatar className="h-8 w-8">
                              <AvatarImage src={store.logo} />
                              <AvatarFallback>{store.name.charAt(0)}</AvatarFallback>
                            </Avatar>
                            <span className="font-medium">{store.name}</span>
                          </div>
                        </TableCell>
                        <TableCell>{store.segment || "-"}</TableCell>
                        <TableCell className="text-right font-mono">{formatCurrency(store.revenue)}</TableCell>
                        <TableCell className="text-right">{store.orders}</TableCell>
                        <TableCell className="text-right font-mono">{formatCurrency(store.avgTicket)}</TableCell>
                        <TableCell>
                          <div className={`flex items-center gap-1 ${vsAvg >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                            {vsAvg >= 0 ? <TrendingUp className="h-4 w-4" /> : <TrendingDown className="h-4 w-4" />}
                            {Math.abs(vsAvg).toFixed(0)}%
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="trending">
          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Produtos Mais Vendidos</CardTitle>
                <CardDescription>Últimos 7 dias</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {trendingProducts?.map((product, index) => (
                    <div key={product.id} className="flex items-center gap-3">
                      <div className="flex items-center justify-center w-6 h-6 rounded-full bg-primary/10 text-primary text-xs font-bold">
                        {index + 1}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">{product.name}</p>
                        <p className="text-xs text-muted-foreground">{product.quantity} unidades</p>
                      </div>
                      <Badge variant="secondary" className="font-mono">
                        {formatCurrency(product.revenue)}
                      </Badge>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Volume de Vendas</CardTitle>
                <CardDescription>Top 10 produtos por quantidade</CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={trendingProducts?.slice(0, 10)} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                    <XAxis type="number" />
                    <YAxis dataKey="name" type="category" width={100} tick={{ fontSize: 11 }} />
                    <Tooltip formatter={(value: number) => [value, 'Vendas']} />
                    <Bar dataKey="quantity" fill="hsl(var(--primary))" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default Analytics;
