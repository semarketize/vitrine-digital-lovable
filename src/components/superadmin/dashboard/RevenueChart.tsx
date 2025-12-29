import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar } from "recharts";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";

export const RevenueChart = () => {
  const { data: hourlyData, isLoading: loadingHourly } = useQuery({
    queryKey: ["superadmin-hourly-revenue"],
    queryFn: async () => {
      const now = new Date();
      const twentyFourHoursAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);
      
      const { data: orders } = await supabase
        .from("orders")
        .select("total_amount, created_at")
        .gte("created_at", twentyFourHoursAgo.toISOString())
        .order("created_at", { ascending: true });

      // Agrupar por hora
      const hourlyMap = new Map<string, { revenue: number; orders: number }>();
      
      for (let i = 0; i < 24; i++) {
        const hour = new Date(now.getTime() - (23 - i) * 60 * 60 * 1000);
        const key = hour.getHours().toString().padStart(2, '0') + ':00';
        hourlyMap.set(key, { revenue: 0, orders: 0 });
      }

      orders?.forEach(order => {
        const hour = new Date(order.created_at).getHours().toString().padStart(2, '0') + ':00';
        const current = hourlyMap.get(hour) || { revenue: 0, orders: 0 };
        hourlyMap.set(hour, {
          revenue: current.revenue + (order.total_amount || 0),
          orders: current.orders + 1
        });
      });

      return Array.from(hourlyMap.entries()).map(([hour, data]) => ({
        hour,
        revenue: data.revenue,
        orders: data.orders
      }));
    },
    refetchInterval: 60000,
  });

  const { data: weeklyData, isLoading: loadingWeekly } = useQuery({
    queryKey: ["superadmin-weekly-revenue"],
    queryFn: async () => {
      const now = new Date();
      const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      const fourteenDaysAgo = new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000);
      
      const [thisWeek, lastWeek] = await Promise.all([
        supabase.from("orders").select("total_amount, created_at").gte("created_at", sevenDaysAgo.toISOString()),
        supabase.from("orders").select("total_amount, created_at").gte("created_at", fourteenDaysAgo.toISOString()).lt("created_at", sevenDaysAgo.toISOString()),
      ]);

      const days = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
      const result = [];

      for (let i = 6; i >= 0; i--) {
        const date = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
        const dayName = days[date.getDay()];
        const dateStr = date.toISOString().split('T')[0];
        
        const dayRevenue = thisWeek.data?.filter(o => o.created_at.startsWith(dateStr))
          .reduce((sum, o) => sum + (o.total_amount || 0), 0) || 0;

        const lastWeekDate = new Date(date.getTime() - 7 * 24 * 60 * 60 * 1000);
        const lastWeekDateStr = lastWeekDate.toISOString().split('T')[0];
        const lastWeekRevenue = lastWeek.data?.filter(o => o.created_at.startsWith(lastWeekDateStr))
          .reduce((sum, o) => sum + (o.total_amount || 0), 0) || 0;

        result.push({
          day: dayName,
          thisWeek: dayRevenue,
          lastWeek: lastWeekRevenue,
        });
      }

      return result;
    },
  });

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat("pt-BR", {
      style: "currency",
      currency: "BRL",
      notation: "compact",
    }).format(value);
  };

  if (loadingHourly || loadingWeekly) {
    return (
      <Card>
        <CardHeader>
          <Skeleton className="h-6 w-48" />
          <Skeleton className="h-4 w-64" />
        </CardHeader>
        <CardContent>
          <Skeleton className="h-[300px] w-full" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Análise de Receita</CardTitle>
        <CardDescription>Acompanhe a evolução das vendas em tempo real</CardDescription>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="hourly">
          <TabsList className="mb-4">
            <TabsTrigger value="hourly">Últimas 24h</TabsTrigger>
            <TabsTrigger value="weekly">Comparativo Semanal</TabsTrigger>
          </TabsList>
          
          <TabsContent value="hourly">
            <ResponsiveContainer width="100%" height={300}>
              <AreaChart data={hourlyData}>
                <defs>
                  <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                <XAxis dataKey="hour" tick={{ fontSize: 12 }} />
                <YAxis tickFormatter={formatCurrency} tick={{ fontSize: 12 }} />
                <Tooltip 
                  formatter={(value: number) => [formatCurrency(value), 'Receita']}
                  labelFormatter={(label) => `Hora: ${label}`}
                  contentStyle={{ backgroundColor: 'hsl(var(--background))', border: '1px solid hsl(var(--border))' }}
                />
                <Area 
                  type="monotone" 
                  dataKey="revenue" 
                  stroke="hsl(var(--primary))" 
                  fillOpacity={1} 
                  fill="url(#colorRevenue)" 
                />
              </AreaChart>
            </ResponsiveContainer>
          </TabsContent>

          <TabsContent value="weekly">
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={weeklyData}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                <XAxis dataKey="day" tick={{ fontSize: 12 }} />
                <YAxis tickFormatter={formatCurrency} tick={{ fontSize: 12 }} />
                <Tooltip 
                  formatter={(value: number, name: string) => [
                    formatCurrency(value), 
                    name === 'thisWeek' ? 'Esta semana' : 'Semana anterior'
                  ]}
                  contentStyle={{ backgroundColor: 'hsl(var(--background))', border: '1px solid hsl(var(--border))' }}
                />
                <Bar dataKey="thisWeek" name="Esta semana" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                <Bar dataKey="lastWeek" name="Semana anterior" fill="hsl(var(--muted-foreground))" opacity={0.5} radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
};
