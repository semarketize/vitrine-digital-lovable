import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Download, TrendingUp, Users, ShoppingCart, DollarSign, Rocket, CheckCircle, XCircle, Clock, ArrowRight, FileText } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { LineChart, Line, BarChart, Bar, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, FunnelChart, Funnel, LabelList, Cell } from "recharts";
import { toast } from "sonner";
import { useState } from "react";
import { Progress } from "@/components/ui/progress";
import { exportReportToPDF } from "@/lib/exports";

export default function SuperAdminReports() {
  const [period, setPeriod] = useState<7 | 30 | 90>(30);

  // Fetch sales data
  const { data: salesData } = useQuery({
    queryKey: ["sales-data", period],
    queryFn: async () => {
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - period);

      const { data, error } = await supabase
        .from("orders")
        .select("created_at, total_amount, status")
        .gte("created_at", startDate.toISOString())
        .order("created_at", { ascending: true });

      if (error) throw error;

      // Group by day
      const grouped = data.reduce((acc: any, order) => {
        const date = new Date(order.created_at).toLocaleDateString("pt-BR");
        if (!acc[date]) {
          acc[date] = { date, revenue: 0, orders: 0 };
        }
        acc[date].revenue += Number(order.total_amount);
        acc[date].orders += 1;
        return acc;
      }, {});

      return Object.values(grouped);
    },
  });

  // Fetch city ranking
  const { data: cityRanking } = useQuery({
    queryKey: ["city-ranking"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("stores")
        .select(`
          city,
          orders(total_amount)
        `);

      if (error) throw error;

      const grouped = data.reduce((acc: any, store) => {
        if (!store.city) return acc;
        if (!acc[store.city]) {
          acc[store.city] = { city: store.city, revenue: 0, orders: 0, stores: 0 };
        }
        acc[store.city].stores += 1;
        store.orders.forEach((order: any) => {
          acc[store.city].revenue += Number(order.total_amount);
          acc[store.city].orders += 1;
        });
        return acc;
      }, {});

      return Object.values(grouped).sort((a: any, b: any) => b.revenue - a.revenue).slice(0, 10);
    },
  });

  // Fetch store ranking
  const { data: storeRanking } = useQuery({
    queryKey: ["store-ranking"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("stores")
        .select(`
          id,
          name,
          city,
          orders(total_amount)
        `);

      if (error) throw error;

      const storesWithMetrics = data.map((store) => {
        const revenue = store.orders.reduce((sum: number, order: any) => sum + Number(order.total_amount), 0);
        const orders = store.orders.length;
        const avgTicket = orders > 0 ? revenue / orders : 0;

        return {
          name: store.name,
          city: store.city,
          orders,
          revenue,
          avgTicket,
        };
      });

      return storesWithMetrics.sort((a, b) => b.revenue - a.revenue).slice(0, 20);
    },
  });

  // Fetch growth metrics
  const { data: growthData } = useQuery({
    queryKey: ["growth-data"],
    queryFn: async () => {
      const { data: customers } = await supabase
        .from("customers")
        .select("created_at")
        .order("created_at", { ascending: true });

      const { data: stores } = await supabase
        .from("stores")
        .select("created_at")
        .order("created_at", { ascending: true });

      // Group by month
      const monthlyData: any = {};

      customers?.forEach((c) => {
        const month = new Date(c.created_at).toLocaleDateString("pt-BR", { year: "numeric", month: "short" });
        if (!monthlyData[month]) monthlyData[month] = { month, customers: 0, stores: 0 };
        monthlyData[month].customers += 1;
      });

      stores?.forEach((s) => {
        const month = new Date(s.created_at).toLocaleDateString("pt-BR", { year: "numeric", month: "short" });
        if (!monthlyData[month]) monthlyData[month] = { month, customers: 0, stores: 0 };
        monthlyData[month].stores += 1;
      });

      return Object.values(monthlyData);
    },
  });

  // Fetch onboarding analytics
  const { data: onboardingData } = useQuery({
    queryKey: ["onboarding-analytics"],
    queryFn: async () => {
      // Get all stores with their setup status
      const { data: stores, error: storesError } = await supabase
        .from("stores")
        .select("id, name, city, zip_code, created_at");

      if (storesError) throw storesError;

      // Get onboarding progress records
      const { data: progressRecords, error: progressError } = await supabase
        .from("store_onboarding_progress")
        .select("*");

      if (progressError) throw progressError;

      // Get product counts per store
      const { data: productCounts, error: productsError } = await supabase
        .from("products")
        .select("store_id");

      if (productsError) throw productsError;

      // Get delivery zone counts per store
      const { data: deliveryZones, error: zonesError } = await supabase
        .from("delivery_zones")
        .select("store_id");

      if (zonesError) throw zonesError;

      // Get city fee counts per store
      const { data: cityFees, error: feesError } = await supabase
        .from("city_delivery_fees")
        .select("store_id");

      if (feesError) throw feesError;

      // Count products per store
      const productCountMap: Record<string, number> = {};
      productCounts?.forEach((p) => {
        productCountMap[p.store_id] = (productCountMap[p.store_id] || 0) + 1;
      });

      // Count delivery config per store
      const deliveryConfigMap: Record<string, boolean> = {};
      deliveryZones?.forEach((z) => {
        deliveryConfigMap[z.store_id] = true;
      });
      cityFees?.forEach((f) => {
        deliveryConfigMap[f.store_id] = true;
      });

      // Build progress map
      const progressMap: Record<string, any> = {};
      progressRecords?.forEach((p) => {
        progressMap[p.store_id] = p;
      });

      // Calculate metrics per store
      const storeMetrics = stores?.map((store) => {
        const hasProducts = (productCountMap[store.id] || 0) > 0;
        const hasLocation = !!(store.city && store.zip_code);
        const hasDelivery = deliveryConfigMap[store.id] || false;
        const progress = progressMap[store.id];

        let completedSteps = 1; // Account always created
        if (hasProducts) completedSteps++;
        if (hasLocation) completedSteps++;
        if (hasDelivery) completedSteps++;

        const completionPercentage = (completedSteps / 4) * 100;
        const isComplete = completedSteps === 4;
        const wizardCompleted = progress?.wizard_completed || false;

        return {
          storeId: store.id,
          storeName: store.name,
          createdAt: store.created_at,
          hasProducts,
          hasLocation,
          hasDelivery,
          completedSteps,
          completionPercentage,
          isComplete,
          wizardCompleted,
          abandoned: !wizardCompleted && completedSteps < 4 && 
            new Date(store.created_at) < new Date(Date.now() - 7 * 24 * 60 * 60 * 1000), // Older than 7 days
        };
      }) || [];

      // Calculate funnel data
      const totalStores = storeMetrics.length;
      const withProducts = storeMetrics.filter((s) => s.hasProducts).length;
      const withLocation = storeMetrics.filter((s) => s.hasLocation).length;
      const withDelivery = storeMetrics.filter((s) => s.hasDelivery).length;
      const fullyComplete = storeMetrics.filter((s) => s.isComplete).length;
      const abandoned = storeMetrics.filter((s) => s.abandoned).length;

      const funnelData = [
        { name: "Conta Criada", value: totalStores, fill: "#3b82f6" },
        { name: "Produto Adicionado", value: withProducts, fill: "#8b5cf6" },
        { name: "Localização Config.", value: withLocation, fill: "#a855f7" },
        { name: "Entrega Config.", value: withDelivery, fill: "#d946ef" },
        { name: "Completo", value: fullyComplete, fill: "#22c55e" },
      ];

      // Group by week for trend
      const weeklyTrend = storeMetrics.reduce((acc: any, store) => {
        const week = new Date(store.createdAt).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });
        if (!acc[week]) {
          acc[week] = { week, total: 0, complete: 0, incomplete: 0 };
        }
        acc[week].total += 1;
        if (store.isComplete) {
          acc[week].complete += 1;
        } else {
          acc[week].incomplete += 1;
        }
        return acc;
      }, {});

      // Recent incomplete stores
      const recentIncomplete = storeMetrics
        .filter((s) => !s.isComplete)
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        .slice(0, 10);

      return {
        totalStores,
        withProducts,
        withLocation,
        withDelivery,
        fullyComplete,
        abandoned,
        completionRate: totalStores > 0 ? (fullyComplete / totalStores) * 100 : 0,
        abandonmentRate: totalStores > 0 ? (abandoned / totalStores) * 100 : 0,
        funnelData,
        weeklyTrend: Object.values(weeklyTrend).slice(-10),
        recentIncomplete,
        avgCompletionPercentage: storeMetrics.length > 0 
          ? storeMetrics.reduce((sum, s) => sum + s.completionPercentage, 0) / storeMetrics.length 
          : 0,
      };
    },
  });

  // Calculate metrics
  const totalRevenue = (salesData as any[] | undefined)?.reduce((sum: number, d: any) => sum + Number(d.revenue || 0), 0) || 0;
  const totalOrders = (salesData as any[] | undefined)?.reduce((sum: number, d: any) => sum + Number(d.orders || 0), 0) || 0;
  const avgTicket = totalOrders > 0 ? totalRevenue / totalOrders : 0;

  const exportToPDF = (data: any[], columns: { header: string; key: string; format?: (value: any) => string }[], title: string, filename: string) => {
    if (!data || data.length === 0) {
      toast.error("Sem dados para exportar");
      return;
    }
    exportReportToPDF(data, columns, title, filename);
    toast.success("PDF gerado com sucesso!");
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight bg-gradient-to-r from-purple-600 to-blue-600 bg-clip-text text-transparent">
            📊 Relatórios da Plataforma
          </h1>
          <p className="text-muted-foreground">Análises completas e exportação de dados</p>
        </div>
      </div>

      <Tabs defaultValue="sales" className="space-y-4">
        <TabsList className="flex-wrap">
          <TabsTrigger value="sales">Vendas</TabsTrigger>
          <TabsTrigger value="cities">Cidades</TabsTrigger>
          <TabsTrigger value="stores">Lojas</TabsTrigger>
          <TabsTrigger value="growth">Crescimento</TabsTrigger>
          <TabsTrigger value="onboarding">Onboarding</TabsTrigger>
          <TabsTrigger value="export">Exportação</TabsTrigger>
        </TabsList>

        {/* Sales Tab */}
        <TabsContent value="sales" className="space-y-4">
          <div className="flex gap-2 mb-4">
            <Button variant={period === 7 ? "default" : "outline"} onClick={() => setPeriod(7)}>7 dias</Button>
            <Button variant={period === 30 ? "default" : "outline"} onClick={() => setPeriod(30)}>30 dias</Button>
            <Button variant={period === 90 ? "default" : "outline"} onClick={() => setPeriod(90)}>90 dias</Button>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Faturamento Total</CardTitle>
                <DollarSign className="h-4 w-4 text-green-600" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  R$ {totalRevenue.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Pedidos</CardTitle>
                <ShoppingCart className="h-4 w-4 text-blue-600" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{totalOrders}</div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Ticket Médio</CardTitle>
                <TrendingUp className="h-4 w-4 text-purple-600" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  R$ {avgTicket.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                </div>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Faturamento por Dia</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={salesData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Line type="monotone" dataKey="revenue" stroke="#8b5cf6" name="Faturamento" />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Cities Tab */}
        <TabsContent value="cities" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Top 10 Cidades por Faturamento</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={400}>
                <BarChart data={cityRanking}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="city" />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="revenue" fill="#8b5cf6" name="Faturamento" />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Detalhamento por Cidade</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {cityRanking?.map((city: any) => (
                  <div key={city.city} className="flex items-center justify-between p-3 border rounded-lg">
                    <div>
                      <div className="font-medium">{city.city}</div>
                      <div className="text-sm text-muted-foreground">
                        {city.stores} lojas • {city.orders} pedidos
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-bold text-green-600">
                        R$ {city.revenue.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                      </div>
                      <div className="text-sm text-muted-foreground">
                        Ticket: R$ {(city.revenue / city.orders).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Stores Tab */}
        <TabsContent value="stores" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Top 20 Lojas por Faturamento</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {storeRanking?.map((store: any, index: number) => (
                  <div key={index} className="flex items-center justify-between p-3 border rounded-lg">
                    <div>
                      <div className="font-medium">{store.name}</div>
                      <div className="text-sm text-muted-foreground">
                        {store.city} • {store.orders} pedidos
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-bold text-green-600">
                        R$ {store.revenue.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                      </div>
                      <div className="text-sm text-muted-foreground">
                        Ticket: R$ {store.avgTicket.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Growth Tab */}
        <TabsContent value="growth" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Crescimento Mensal</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <AreaChart data={growthData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="month" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Area type="monotone" dataKey="customers" stackId="1" stroke="#3b82f6" fill="#3b82f6" name="Clientes" />
                  <Area type="monotone" dataKey="stores" stackId="1" stroke="#8b5cf6" fill="#8b5cf6" name="Lojas" />
                </AreaChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Onboarding Tab */}
        <TabsContent value="onboarding" className="space-y-4">
          {/* KPI Cards */}
          <div className="grid gap-4 md:grid-cols-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total de Lojas</CardTitle>
                <Rocket className="h-4 w-4 text-blue-600" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{onboardingData?.totalStores || 0}</div>
                <p className="text-xs text-muted-foreground">lojas cadastradas</p>
              </CardContent>
            </Card>

            <Card className="border-green-200 bg-green-50/50">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Taxa de Conclusão</CardTitle>
                <CheckCircle className="h-4 w-4 text-green-600" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-green-600">
                  {onboardingData?.completionRate.toFixed(1) || 0}%
                </div>
                <p className="text-xs text-muted-foreground">
                  {onboardingData?.fullyComplete || 0} lojas completas
                </p>
              </CardContent>
            </Card>

            <Card className="border-amber-200 bg-amber-50/50">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Taxa de Abandono</CardTitle>
                <XCircle className="h-4 w-4 text-amber-600" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-amber-600">
                  {onboardingData?.abandonmentRate.toFixed(1) || 0}%
                </div>
                <p className="text-xs text-muted-foreground">
                  {onboardingData?.abandoned || 0} lojas abandonadas
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Progresso Médio</CardTitle>
                <Clock className="h-4 w-4 text-purple-600" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {onboardingData?.avgCompletionPercentage.toFixed(0) || 0}%
                </div>
                <Progress 
                  value={onboardingData?.avgCompletionPercentage || 0} 
                  className="mt-2 h-2"
                />
              </CardContent>
            </Card>
          </div>

          {/* Funnel Chart */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Rocket className="h-5 w-5" />
                Funil de Onboarding
              </CardTitle>
              <CardDescription>
                Progressão dos lojistas através das etapas de configuração
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4 md:grid-cols-2">
                {/* Visual Funnel */}
                <div className="space-y-2">
                  {onboardingData?.funnelData.map((step: any, index: number) => {
                    const percentage = onboardingData?.totalStores > 0 
                      ? (step.value / onboardingData.totalStores) * 100 
                      : 0;
                    const prevValue = index > 0 ? onboardingData.funnelData[index - 1].value : step.value;
                    const dropoff = prevValue > 0 ? ((prevValue - step.value) / prevValue) * 100 : 0;
                    
                    return (
                      <div key={step.name} className="space-y-1">
                        <div className="flex items-center justify-between text-sm">
                          <span className="font-medium">{step.name}</span>
                          <span className="text-muted-foreground">
                            {step.value} ({percentage.toFixed(1)}%)
                          </span>
                        </div>
                        <div className="relative">
                          <div 
                            className="h-8 rounded-md transition-all"
                            style={{ 
                              width: `${Math.max(percentage, 5)}%`,
                              backgroundColor: step.fill,
                            }}
                          />
                          {index > 0 && dropoff > 0 && (
                            <span className="absolute right-0 top-1/2 -translate-y-1/2 text-xs text-red-500 font-medium">
                              -{dropoff.toFixed(0)}%
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Bar Chart */}
                <ResponsiveContainer width="100%" height={250}>
                  <BarChart data={onboardingData?.funnelData} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis type="number" />
                    <YAxis dataKey="name" type="category" width={120} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="value" name="Lojas">
                      {onboardingData?.funnelData.map((entry: any, index: number) => (
                        <Cell key={`cell-${index}`} fill={entry.fill} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          {/* Trend Chart */}
          <Card>
            <CardHeader>
              <CardTitle>Tendência de Onboarding</CardTitle>
              <CardDescription>Lojas completas vs incompletas por período</CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={250}>
                <BarChart data={onboardingData?.weeklyTrend}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="week" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="complete" stackId="a" fill="#22c55e" name="Completo" />
                  <Bar dataKey="incomplete" stackId="a" fill="#f59e0b" name="Incompleto" />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Recent Incomplete Stores */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="h-5 w-5" />
                Lojas com Onboarding Incompleto
              </CardTitle>
              <CardDescription>
                Últimas 10 lojas que ainda não completaram a configuração
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {onboardingData?.recentIncomplete.map((store: any) => (
                  <div key={store.storeId} className="flex items-center justify-between p-3 border rounded-lg">
                    <div className="flex-1">
                      <div className="font-medium">{store.storeName}</div>
                      <div className="text-sm text-muted-foreground">
                        Criada em {new Date(store.createdAt).toLocaleDateString("pt-BR")}
                      </div>
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="flex items-center gap-1 text-xs">
                        {store.hasProducts ? (
                          <CheckCircle className="h-4 w-4 text-green-500" />
                        ) : (
                          <XCircle className="h-4 w-4 text-muted-foreground" />
                        )}
                        <span className="hidden sm:inline">Produto</span>
                      </div>
                      <div className="flex items-center gap-1 text-xs">
                        {store.hasLocation ? (
                          <CheckCircle className="h-4 w-4 text-green-500" />
                        ) : (
                          <XCircle className="h-4 w-4 text-muted-foreground" />
                        )}
                        <span className="hidden sm:inline">Local</span>
                      </div>
                      <div className="flex items-center gap-1 text-xs">
                        {store.hasDelivery ? (
                          <CheckCircle className="h-4 w-4 text-green-500" />
                        ) : (
                          <XCircle className="h-4 w-4 text-muted-foreground" />
                        )}
                        <span className="hidden sm:inline">Entrega</span>
                      </div>
                      <div className="text-right min-w-[60px]">
                        <div className="font-bold text-sm">{store.completionPercentage.toFixed(0)}%</div>
                        <Progress value={store.completionPercentage} className="h-1.5 w-12" />
                      </div>
                    </div>
                  </div>
                ))}
                {(!onboardingData?.recentIncomplete || onboardingData.recentIncomplete.length === 0) && (
                  <div className="text-center py-8 text-muted-foreground">
                    Todas as lojas completaram o onboarding! 🎉
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Export Tab */}
        <TabsContent value="export" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Exportar Dados</CardTitle>
              <CardDescription>Baixe relatórios em formato PDF</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <Button
                onClick={() => exportToPDF(
                  salesData as any[] || [],
                  [
                    { header: 'Data', key: 'date' },
                    { header: 'Receita', key: 'revenue', format: (v) => `R$ ${Number(v || 0).toFixed(2)}` },
                    { header: 'Pedidos', key: 'orders' },
                  ],
                  `Relatório de Vendas - Últimos ${period} dias`,
                  "vendas.pdf"
                )}
                className="w-full justify-start"
              >
                <FileText className="mr-2 h-4 w-4" />
                Exportar Vendas ({period} dias)
              </Button>
              <Button
                onClick={() => exportToPDF(
                  cityRanking as any[] || [],
                  [
                    { header: 'Cidade', key: 'city' },
                    { header: 'Estado', key: 'state' },
                    { header: 'Receita', key: 'revenue', format: (v) => `R$ ${Number(v || 0).toFixed(2)}` },
                    { header: 'Pedidos', key: 'orders' },
                  ],
                  'Ranking de Cidades',
                  "cidades.pdf"
                )}
                className="w-full justify-start"
                variant="outline"
              >
                <FileText className="mr-2 h-4 w-4" />
                Exportar Ranking de Cidades
              </Button>
              <Button
                onClick={() => exportToPDF(
                  storeRanking as any[] || [],
                  [
                    { header: 'Loja', key: 'store_name' },
                    { header: 'Receita', key: 'revenue', format: (v) => `R$ ${Number(v || 0).toFixed(2)}` },
                    { header: 'Pedidos', key: 'orders' },
                  ],
                  'Ranking de Lojas',
                  "lojas.pdf"
                )}
                className="w-full justify-start"
                variant="outline"
              >
                <FileText className="mr-2 h-4 w-4" />
                Exportar Ranking de Lojas
              </Button>
              <Button
                onClick={() => exportToPDF(
                  onboardingData?.recentIncomplete || [],
                  [
                    { header: 'Loja', key: 'name' },
                    { header: 'Cidade', key: 'city' },
                    { header: 'Progresso', key: 'completionPercentage', format: (v) => `${Number(v || 0).toFixed(0)}%` },
                  ],
                  'Onboarding Incompleto',
                  "onboarding-incompleto.pdf"
                )}
                className="w-full justify-start"
                variant="outline"
              >
                <FileText className="mr-2 h-4 w-4" />
                Exportar Onboarding Incompleto
              </Button>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
