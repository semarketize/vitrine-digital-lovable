import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Download, TrendingUp, TrendingDown, Users, Store, ShoppingCart, DollarSign } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { LineChart, Line, BarChart, Bar, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from "recharts";
import { toast } from "sonner";
import { useState } from "react";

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

  // Calculate metrics
  const totalRevenue = (salesData as any[] | undefined)?.reduce((sum: number, d: any) => sum + Number(d.revenue || 0), 0) || 0;
  const totalOrders = (salesData as any[] | undefined)?.reduce((sum: number, d: any) => sum + Number(d.orders || 0), 0) || 0;
  const avgTicket = totalOrders > 0 ? totalRevenue / totalOrders : 0;

  const exportToCSV = (data: any[], filename: string) => {
    if (!data || data.length === 0) {
      toast.error("Sem dados para exportar");
      return;
    }

    const headers = Object.keys(data[0]);
    const csvContent = [
      headers.join(","),
      ...data.map((row) => headers.map((h) => `"${row[h] || 0}"`).join(",")),
    ].join("\n");

    const blob = new Blob(["\ufeff" + csvContent], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", filename);
    link.style.visibility = "hidden";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success("Exportado com sucesso!");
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
        <TabsList>
          <TabsTrigger value="sales">Vendas</TabsTrigger>
          <TabsTrigger value="cities">Cidades</TabsTrigger>
          <TabsTrigger value="stores">Lojas</TabsTrigger>
          <TabsTrigger value="growth">Crescimento</TabsTrigger>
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

        {/* Export Tab */}
        <TabsContent value="export" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Exportar Dados</CardTitle>
              <CardDescription>Baixe relatórios em formato CSV</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <Button
                onClick={() => exportToCSV(salesData as any[] || [], "vendas.csv")}
                className="w-full justify-start"
              >
                <Download className="mr-2 h-4 w-4" />
                Exportar Vendas ({period} dias)
              </Button>
              <Button
                onClick={() => exportToCSV(cityRanking as any[] || [], "cidades.csv")}
                className="w-full justify-start"
                variant="outline"
              >
                <Download className="mr-2 h-4 w-4" />
                Exportar Ranking de Cidades
              </Button>
              <Button
                onClick={() => exportToCSV(storeRanking as any[] || [], "lojas.csv")}
                className="w-full justify-start"
                variant="outline"
              >
                <Download className="mr-2 h-4 w-4" />
                Exportar Ranking de Lojas
              </Button>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}