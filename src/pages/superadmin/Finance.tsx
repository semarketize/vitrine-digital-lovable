import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DollarSign, TrendingUp, TrendingDown, Store, MapPin, Calendar, Target, Plus, Download } from "lucide-react";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, PieChart, Pie, Cell, LineChart, Line } from "recharts";
import { format, subMonths, startOfMonth, endOfMonth, subDays } from "date-fns";
import { ptBR } from "date-fns/locale";
import { toast } from "sonner";
import { Label } from "@/components/ui/label";

const Finance = () => {
  const queryClient = useQueryClient();
  const [selectedPeriod, setSelectedPeriod] = useState("30");
  const [goalDialogOpen, setGoalDialogOpen] = useState(false);
  const [newGoal, setNewGoal] = useState({ metric_type: "revenue", target_value: "", period_type: "monthly" });

  // Overview metrics
  const { data: overview, isLoading: loadingOverview } = useQuery({
    queryKey: ["finance-overview", selectedPeriod],
    queryFn: async () => {
      const days = parseInt(selectedPeriod);
      const startDate = subDays(new Date(), days);
      const previousStartDate = subDays(startDate, days);

      const [currentOrders, previousOrders, storesData] = await Promise.all([
        supabase.from("orders").select("total_amount, subtotal, shipping_fee, discount_amount, created_at").gte("created_at", startDate.toISOString()),
        supabase.from("orders").select("total_amount").gte("created_at", previousStartDate.toISOString()).lt("created_at", startDate.toISOString()),
        supabase.from("stores").select("id", { count: "exact" }),
      ]);

      const currentRevenue = currentOrders.data?.reduce((sum, o) => sum + (o.total_amount || 0), 0) || 0;
      const previousRevenue = previousOrders.data?.reduce((sum, o) => sum + (o.total_amount || 0), 0) || 0;
      const grossRevenue = currentOrders.data?.reduce((sum, o) => sum + (o.subtotal || 0), 0) || 0;
      const shippingTotal = currentOrders.data?.reduce((sum, o) => sum + (o.shipping_fee || 0), 0) || 0;
      const discountsTotal = currentOrders.data?.reduce((sum, o) => sum + (o.discount_amount || 0), 0) || 0;

      const revenueChange = previousRevenue > 0 ? ((currentRevenue - previousRevenue) / previousRevenue) * 100 : 0;
      const avgTicket = (currentOrders.data?.length || 0) > 0 ? currentRevenue / (currentOrders.data?.length || 1) : 0;

      return {
        currentRevenue,
        previousRevenue,
        grossRevenue,
        shippingTotal,
        discountsTotal,
        revenueChange,
        ordersCount: currentOrders.data?.length || 0,
        avgTicket,
        storesCount: storesData.count || 0,
      };
    },
  });

  // Monthly revenue data
  const { data: monthlyData } = useQuery({
    queryKey: ["finance-monthly"],
    queryFn: async () => {
      const months = [];
      for (let i = 11; i >= 0; i--) {
        const date = subMonths(new Date(), i);
        const start = startOfMonth(date);
        const end = endOfMonth(date);

        const { data: orders } = await supabase
          .from("orders")
          .select("total_amount")
          .gte("created_at", start.toISOString())
          .lte("created_at", end.toISOString());

        months.push({
          month: format(date, "MMM", { locale: ptBR }),
          revenue: orders?.reduce((sum, o) => sum + (o.total_amount || 0), 0) || 0,
          orders: orders?.length || 0,
        });
      }
      return months;
    },
  });

  // Revenue by store
  const { data: storeRevenue } = useQuery({
    queryKey: ["finance-by-store", selectedPeriod],
    queryFn: async () => {
      const days = parseInt(selectedPeriod);
      const startDate = subDays(new Date(), days);

      const { data: orders } = await supabase
        .from("orders")
        .select("store_id, total_amount")
        .gte("created_at", startDate.toISOString());

      const storeMap = new Map<string, number>();
      orders?.forEach(o => {
        storeMap.set(o.store_id, (storeMap.get(o.store_id) || 0) + (o.total_amount || 0));
      });

      const storeIds = Array.from(storeMap.keys());
      const { data: stores } = await supabase
        .from("stores")
        .select("id, name, city")
        .in("id", storeIds);

      return Array.from(storeMap.entries())
        .map(([id, revenue]) => {
          const store = stores?.find(s => s.id === id);
          return { id, name: store?.name || "Loja", city: store?.city || "-", revenue };
        })
        .sort((a, b) => b.revenue - a.revenue)
        .slice(0, 20);
    },
  });

  // Revenue by city
  const { data: cityRevenue } = useQuery({
    queryKey: ["finance-by-city", selectedPeriod],
    queryFn: async () => {
      const days = parseInt(selectedPeriod);
      const startDate = subDays(new Date(), days);

      const { data: orders } = await supabase
        .from("orders")
        .select("store_id, total_amount")
        .gte("created_at", startDate.toISOString());

      const storeIds = [...new Set(orders?.map(o => o.store_id))];
      const { data: stores } = await supabase
        .from("stores")
        .select("id, city")
        .in("id", storeIds);

      const storeCity = new Map<string, string>();
      stores?.forEach(s => storeCity.set(s.id, s.city || "Desconhecida"));

      const cityMap = new Map<string, number>();
      orders?.forEach(o => {
        const city = storeCity.get(o.store_id) || "Desconhecida";
        cityMap.set(city, (cityMap.get(city) || 0) + (o.total_amount || 0));
      });

      return Array.from(cityMap.entries())
        .map(([city, revenue]) => ({ city, revenue }))
        .sort((a, b) => b.revenue - a.revenue)
        .slice(0, 10);
    },
  });

  // Goals
  const { data: goals } = useQuery({
    queryKey: ["platform-goals"],
    queryFn: async () => {
      const { data } = await supabase
        .from("platform_goals")
        .select("*")
        .order("created_at", { ascending: false });
      return data || [];
    },
  });

  const createGoal = useMutation({
    mutationFn: async () => {
      const now = new Date();
      const { data: { user } } = await supabase.auth.getUser();
      
      let periodStart, periodEnd;
      if (newGoal.period_type === "monthly") {
        periodStart = startOfMonth(now);
        periodEnd = endOfMonth(now);
      } else if (newGoal.period_type === "quarterly") {
        const quarter = Math.floor(now.getMonth() / 3);
        periodStart = new Date(now.getFullYear(), quarter * 3, 1);
        periodEnd = new Date(now.getFullYear(), quarter * 3 + 3, 0);
      } else {
        periodStart = new Date(now.getFullYear(), 0, 1);
        periodEnd = new Date(now.getFullYear(), 11, 31);
      }

      const { error } = await supabase.from("platform_goals").insert({
        metric_type: newGoal.metric_type,
        target_value: parseFloat(newGoal.target_value),
        period_type: newGoal.period_type,
        period_start: periodStart.toISOString().split('T')[0],
        period_end: periodEnd.toISOString().split('T')[0],
        created_by: user?.id,
      });

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["platform-goals"] });
      setGoalDialogOpen(false);
      setNewGoal({ metric_type: "revenue", target_value: "", period_type: "monthly" });
      toast.success("Meta criada com sucesso!");
    },
    onError: () => {
      toast.error("Erro ao criar meta");
    },
  });

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(value);
  };

  const COLORS = ['hsl(var(--primary))', 'hsl(var(--chart-2))', 'hsl(var(--chart-3))', 'hsl(var(--chart-4))', 'hsl(var(--chart-5))'];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <DollarSign className="h-6 w-6" />
            Gestão Financeira
          </h1>
          <p className="text-muted-foreground">Análise completa de receita e faturamento</p>
        </div>
        <div className="flex items-center gap-2">
          <Select value={selectedPeriod} onValueChange={setSelectedPeriod}>
            <SelectTrigger className="w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="7">Últimos 7 dias</SelectItem>
              <SelectItem value="30">Últimos 30 dias</SelectItem>
              <SelectItem value="90">Últimos 90 dias</SelectItem>
              <SelectItem value="365">Último ano</SelectItem>
            </SelectContent>
          </Select>
          <Button variant="outline" size="icon">
            <Download className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Overview Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Receita Total</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatCurrency(overview?.currentRevenue || 0)}</div>
            <div className="flex items-center text-xs text-muted-foreground">
              {(overview?.revenueChange || 0) >= 0 ? (
                <TrendingUp className="h-3 w-3 text-green-500 mr-1" />
              ) : (
                <TrendingDown className="h-3 w-3 text-red-500 mr-1" />
              )}
              <span className={(overview?.revenueChange || 0) >= 0 ? "text-green-500" : "text-red-500"}>
                {(overview?.revenueChange || 0).toFixed(1)}%
              </span>
              <span className="ml-1">vs período anterior</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Ticket Médio</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatCurrency(overview?.avgTicket || 0)}</div>
            <p className="text-xs text-muted-foreground">Por pedido</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total de Pedidos</CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{overview?.ordersCount || 0}</div>
            <p className="text-xs text-muted-foreground">No período selecionado</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Descontos Aplicados</CardTitle>
            <TrendingDown className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatCurrency(overview?.discountsTotal || 0)}</div>
            <p className="text-xs text-muted-foreground">Total em cupons</p>
          </CardContent>
        </Card>
      </div>

      {/* Tabs */}
      <Tabs defaultValue="overview">
        <TabsList>
          <TabsTrigger value="overview">Visão Geral</TabsTrigger>
          <TabsTrigger value="stores">Por Loja</TabsTrigger>
          <TabsTrigger value="cities">Por Cidade</TabsTrigger>
          <TabsTrigger value="goals">Metas</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Receita Mensal</CardTitle>
              <CardDescription>Evolução da receita nos últimos 12 meses</CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={350}>
                <AreaChart data={monthlyData}>
                  <defs>
                    <linearGradient id="colorRevenueFinance" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                  <XAxis dataKey="month" />
                  <YAxis tickFormatter={(v) => formatCurrency(v)} />
                  <Tooltip formatter={(value: number) => [formatCurrency(value), 'Receita']} />
                  <Area type="monotone" dataKey="revenue" stroke="hsl(var(--primary))" fillOpacity={1} fill="url(#colorRevenueFinance)" />
                </AreaChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="stores">
          <Card>
            <CardHeader>
              <CardTitle>Receita por Loja</CardTitle>
              <CardDescription>Top 20 lojas por faturamento</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>#</TableHead>
                    <TableHead>Loja</TableHead>
                    <TableHead>Cidade</TableHead>
                    <TableHead className="text-right">Receita</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {storeRevenue?.map((store, index) => (
                    <TableRow key={store.id}>
                      <TableCell>
                        <Badge variant={index < 3 ? "default" : "secondary"}>{index + 1}</Badge>
                      </TableCell>
                      <TableCell className="font-medium">{store.name}</TableCell>
                      <TableCell>{store.city}</TableCell>
                      <TableCell className="text-right font-mono">{formatCurrency(store.revenue)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="cities">
          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Receita por Cidade</CardTitle>
                <CardDescription>Distribuição geográfica</CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={cityRevenue}
                      dataKey="revenue"
                      nameKey="city"
                      cx="50%"
                      cy="50%"
                      outerRadius={100}
                      label={({ name, percent }) => `${name} (${(percent * 100).toFixed(0)}%)`}
                    >
                      {cityRevenue?.map((_, index) => (
                        <Cell key={index} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value: number) => formatCurrency(value)} />
                  </PieChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Ranking de Cidades</CardTitle>
                <CardDescription>Top 10 cidades por receita</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {cityRevenue?.map((city, index) => (
                    <div key={city.city} className="flex items-center gap-3">
                      <div className="flex items-center justify-center w-6 h-6 rounded-full bg-primary/10 text-primary text-xs font-bold">
                        {index + 1}
                      </div>
                      <div className="flex-1">
                        <div className="flex justify-between">
                          <span className="text-sm font-medium">{city.city}</span>
                          <span className="text-sm font-mono">{formatCurrency(city.revenue)}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="goals">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Metas Financeiras</CardTitle>
                <CardDescription>Defina e acompanhe metas da plataforma</CardDescription>
              </div>
              <Dialog open={goalDialogOpen} onOpenChange={setGoalDialogOpen}>
                <DialogTrigger asChild>
                  <Button>
                    <Plus className="h-4 w-4 mr-2" />
                    Nova Meta
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Criar Nova Meta</DialogTitle>
                    <DialogDescription>Defina uma meta para acompanhar o desempenho</DialogDescription>
                  </DialogHeader>
                  <div className="space-y-4 py-4">
                    <div className="space-y-2">
                      <Label>Tipo de Métrica</Label>
                      <Select value={newGoal.metric_type} onValueChange={(v) => setNewGoal(prev => ({ ...prev, metric_type: v }))}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="revenue">Receita</SelectItem>
                          <SelectItem value="orders">Pedidos</SelectItem>
                          <SelectItem value="stores">Lojas</SelectItem>
                          <SelectItem value="customers">Clientes</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label>Valor da Meta</Label>
                      <Input 
                        type="number" 
                        placeholder="Ex: 100000" 
                        value={newGoal.target_value}
                        onChange={(e) => setNewGoal(prev => ({ ...prev, target_value: e.target.value }))}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Período</Label>
                      <Select value={newGoal.period_type} onValueChange={(v) => setNewGoal(prev => ({ ...prev, period_type: v }))}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="monthly">Mensal</SelectItem>
                          <SelectItem value="quarterly">Trimestral</SelectItem>
                          <SelectItem value="yearly">Anual</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <DialogFooter>
                    <Button variant="outline" onClick={() => setGoalDialogOpen(false)}>Cancelar</Button>
                    <Button onClick={() => createGoal.mutate()} disabled={!newGoal.target_value || createGoal.isPending}>
                      Criar Meta
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </CardHeader>
            <CardContent>
              {goals && goals.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Métrica</TableHead>
                      <TableHead>Período</TableHead>
                      <TableHead>Meta</TableHead>
                      <TableHead>Atingido</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {goals.map((goal) => {
                      const percentage = (goal.achieved_value / goal.target_value) * 100;
                      return (
                        <TableRow key={goal.id}>
                          <TableCell className="capitalize">{goal.metric_type}</TableCell>
                          <TableCell>
                            {format(new Date(goal.period_start), "dd/MM/yyyy")} - {format(new Date(goal.period_end), "dd/MM/yyyy")}
                          </TableCell>
                          <TableCell>{goal.metric_type === 'revenue' ? formatCurrency(goal.target_value) : goal.target_value}</TableCell>
                          <TableCell>{goal.metric_type === 'revenue' ? formatCurrency(goal.achieved_value) : goal.achieved_value}</TableCell>
                          <TableCell>
                            <Badge variant={percentage >= 100 ? "default" : percentage >= 50 ? "secondary" : "destructive"}>
                              {percentage.toFixed(0)}%
                            </Badge>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <Target className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>Nenhuma meta definida</p>
                  <p className="text-sm">Crie metas para acompanhar o desempenho</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default Finance;
