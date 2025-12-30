import { useState, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { DollarSign, TrendingUp, TrendingDown, Package, Percent, AlertCircle, Users, ShoppingCart, FileText, ArrowUp, ArrowDown, Calendar, BarChart3, Target } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { format, subDays, startOfDay, parseISO, getDay, getHours } from "date-fns";
import { ptBR } from "date-fns/locale";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, PieChart, Pie, Cell } from "recharts";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { toast } from "sonner";

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#06b6d4'];
const DAY_NAMES = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

export default function Reports() {
  const [dateRange, setDateRange] = useState("30");
  const [activeTab, setActiveTab] = useState("overview");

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
        .maybeSingle();
      
      if (error) throw error;
      return data;
    },
  });

  const daysAgo = parseInt(dateRange);
  const currentStartDate = subDays(new Date(), daysAgo);
  const previousStartDate = subDays(currentStartDate, daysAgo);

  // Current period orders
  const { data: ordersData } = useQuery({
    queryKey: ["reports-orders", store?.id, dateRange],
    enabled: !!store?.id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("orders")
        .select(`
          *,
          order_items(
            product_name,
            quantity,
            unit_price,
            cost_price,
            total_price
          )
        `)
        .eq("store_id", store!.id)
        .gte("created_at", currentStartDate.toISOString())
        .order("created_at", { ascending: false });
      
      if (error) throw error;
      return data;
    },
  });

  // Previous period orders for comparison
  const { data: previousOrdersData } = useQuery({
    queryKey: ["reports-orders-previous", store?.id, dateRange],
    enabled: !!store?.id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("orders")
        .select(`*, order_items(quantity, unit_price, cost_price, total_price)`)
        .eq("store_id", store!.id)
        .gte("created_at", previousStartDate.toISOString())
        .lt("created_at", currentStartDate.toISOString());
      
      if (error) throw error;
      return data;
    },
  });

  // Calculate metrics
  const currentMetrics = useMemo(() => {
    if (!ordersData) return null;

    const allOrders = ordersData;
    const convertedOrders = allOrders.filter(o => o.status === 'converted');
    const cancelledOrders = allOrders.filter(o => o.status === 'cancelled');
    
    const revenue = convertedOrders.reduce((sum, o) => sum + Number(o.total_amount), 0);
    const totalCost = convertedOrders.reduce((sum, o) => {
      const orderCost = o.order_items.reduce((s: number, i: any) => 
        s + (i.cost_price ? Number(i.cost_price) * i.quantity : 0), 0
      );
      return sum + orderCost;
    }, 0);
    const profit = revenue - totalCost;
    const profitMargin = revenue > 0 ? (profit / revenue) * 100 : 0;
    const averageTicket = convertedOrders.length > 0 ? revenue / convertedOrders.length : 0;
    const conversionRate = allOrders.length > 0 ? (convertedOrders.length / allOrders.length) * 100 : 0;
    
    // Unique customers
    const uniqueCustomers = new Set(convertedOrders.map(o => o.customer_phone)).size;
    
    return {
      revenue,
      totalCost,
      profit,
      profitMargin,
      averageTicket,
      conversionRate,
      totalOrders: allOrders.length,
      convertedOrders: convertedOrders.length,
      cancelledOrders: cancelledOrders.length,
      uniqueCustomers,
    };
  }, [ordersData]);

  const previousMetrics = useMemo(() => {
    if (!previousOrdersData) return null;

    const convertedOrders = previousOrdersData.filter(o => o.status === 'converted');
    const revenue = convertedOrders.reduce((sum, o) => sum + Number(o.total_amount), 0);
    const averageTicket = convertedOrders.length > 0 ? revenue / convertedOrders.length : 0;
    const uniqueCustomers = new Set(convertedOrders.map(o => o.customer_phone)).size;

    return { revenue, convertedOrders: convertedOrders.length, averageTicket, uniqueCustomers };
  }, [previousOrdersData]);

  // Calculate comparison percentages
  const comparisons = useMemo(() => {
    if (!currentMetrics || !previousMetrics) return null;

    const calcChange = (current: number, previous: number) => {
      if (previous === 0) return current > 0 ? 100 : 0;
      return ((current - previous) / previous) * 100;
    };

    return {
      revenue: calcChange(currentMetrics.revenue, previousMetrics.revenue),
      orders: calcChange(currentMetrics.convertedOrders, previousMetrics.convertedOrders),
      averageTicket: calcChange(currentMetrics.averageTicket, previousMetrics.averageTicket),
      customers: calcChange(currentMetrics.uniqueCustomers, previousMetrics.uniqueCustomers),
    };
  }, [currentMetrics, previousMetrics]);

  // Sales by day of week
  const salesByDayOfWeek = useMemo(() => {
    if (!ordersData) return [];

    const convertedOrders = ordersData.filter(o => o.status === 'converted');
    const dayData = Array(7).fill(0).map((_, i) => ({ day: DAY_NAMES[i], total: 0, count: 0 }));

    convertedOrders.forEach(order => {
      const dayIndex = getDay(parseISO(order.created_at));
      dayData[dayIndex].total += Number(order.total_amount);
      dayData[dayIndex].count += 1;
    });

    return dayData;
  }, [ordersData]);

  // Sales by hour
  const salesByHour = useMemo(() => {
    if (!ordersData) return [];

    const convertedOrders = ordersData.filter(o => o.status === 'converted');
    const hourData = Array(24).fill(0).map((_, i) => ({ hour: `${i}h`, total: 0, count: 0 }));

    convertedOrders.forEach(order => {
      const hourIndex = getHours(parseISO(order.created_at));
      hourData[hourIndex].total += Number(order.total_amount);
      hourData[hourIndex].count += 1;
    });

    return hourData.filter(h => h.count > 0);
  }, [ordersData]);

  // Top profitable products
  const profitableProducts = useMemo(() => {
    if (!ordersData) return [];

    const convertedOrders = ordersData.filter(o => o.status === 'converted');
    
    return convertedOrders
      .flatMap(o => o.order_items)
      .reduce((acc: any[], item: any) => {
        if (!item.cost_price) return acc;
        
        const itemProfit = (Number(item.unit_price) - Number(item.cost_price)) * item.quantity;
        const existing = acc.find(p => p.name === item.product_name);
        
        if (existing) {
          existing.profit += itemProfit;
          existing.revenue += Number(item.total_price);
          existing.quantity += item.quantity;
          existing.cost += Number(item.cost_price) * item.quantity;
        } else {
          acc.push({
            name: item.product_name,
            profit: itemProfit,
            revenue: Number(item.total_price),
            cost: Number(item.cost_price) * item.quantity,
            quantity: item.quantity
          });
        }
        return acc;
      }, [])
      .sort((a, b) => b.profit - a.profit)
      .slice(0, 10);
  }, [ordersData]);

  const hasProductsWithoutCost = ordersData?.some(o => 
    o.order_items.some((i: any) => !i.cost_price)
  );

  // Export to PDF
  const exportToPDF = () => {
    if (!currentMetrics) {
      toast.error("Nenhum dado para exportar");
      return;
    }

    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.width;

    // Header
    doc.setFontSize(20);
    doc.text("Relatório Financeiro", pageWidth / 2, 20, { align: "center" });
    
    doc.setFontSize(12);
    doc.text(store?.name || "Loja", pageWidth / 2, 28, { align: "center" });
    
    doc.setFontSize(10);
    doc.text(`Período: Últimos ${dateRange} dias`, pageWidth / 2, 35, { align: "center" });
    doc.text(`Gerado em: ${format(new Date(), "dd/MM/yyyy HH:mm", { locale: ptBR })}`, pageWidth / 2, 41, { align: "center" });

    // Metrics summary
    doc.setFontSize(14);
    doc.text("Resumo", 14, 55);

    autoTable(doc, {
      startY: 60,
      head: [["Métrica", "Valor"]],
      body: [
        ["Faturamento", `R$ ${currentMetrics.revenue.toFixed(2)}`],
        ["Lucro Líquido", `R$ ${currentMetrics.profit.toFixed(2)}`],
        ["Margem de Lucro", `${currentMetrics.profitMargin.toFixed(1)}%`],
        ["Ticket Médio", `R$ ${currentMetrics.averageTicket.toFixed(2)}`],
        ["Pedidos Convertidos", String(currentMetrics.convertedOrders)],
        ["Taxa de Conversão", `${currentMetrics.conversionRate.toFixed(1)}%`],
        ["Clientes Únicos", String(currentMetrics.uniqueCustomers)],
      ],
      theme: "striped",
    });

    // Top products
    if (profitableProducts.length > 0) {
      const finalY = (doc as any).lastAutoTable.finalY || 100;
      doc.setFontSize(14);
      doc.text("Top 10 Produtos Mais Lucrativos", 14, finalY + 15);

      autoTable(doc, {
        startY: finalY + 20,
        head: [["Produto", "Qtd", "Faturamento", "Custo", "Lucro", "Margem"]],
        body: profitableProducts.map(p => [
          p.name.substring(0, 25),
          String(p.quantity),
          `R$ ${p.revenue.toFixed(2)}`,
          `R$ ${p.cost.toFixed(2)}`,
          `R$ ${p.profit.toFixed(2)}`,
          `${((p.profit / p.revenue) * 100).toFixed(1)}%`,
        ]),
        theme: "striped",
      });
    }

    doc.save(`relatorio-${format(new Date(), "dd-MM-yyyy")}.pdf`);
    toast.success("PDF gerado com sucesso!");
  };

  const ComparisonBadge = ({ value }: { value: number }) => {
    if (value === 0) return null;
    const isPositive = value > 0;
    return (
      <Badge variant={isPositive ? "default" : "destructive"} className="gap-1">
        {isPositive ? <ArrowUp className="w-3 h-3" /> : <ArrowDown className="w-3 h-3" />}
        {Math.abs(value).toFixed(1)}%
      </Badge>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
            <span className="text-gradient-primary">Relatórios</span>
          </h1>
          <p className="text-muted-foreground text-sm mt-1">
            Análise completa de vendas, lucros e performance
          </p>
        </div>
        <div className="flex gap-2">
          <Select value={dateRange} onValueChange={setDateRange}>
            <SelectTrigger className="w-44">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="7">Últimos 7 dias</SelectItem>
              <SelectItem value="30">Últimos 30 dias</SelectItem>
              <SelectItem value="90">Últimos 90 dias</SelectItem>
            </SelectContent>
          </Select>
          <Button variant="outline" onClick={exportToPDF} className="shadow-sm hover:shadow-md transition-all">
            <FileText className="w-4 h-4 mr-2" />
            PDF
          </Button>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="overview" className="gap-2">
            <BarChart3 className="w-4 h-4" />
            Visão Geral
          </TabsTrigger>
          <TabsTrigger value="products" className="gap-2">
            <Package className="w-4 h-4" />
            Produtos
          </TabsTrigger>
          <TabsTrigger value="trends" className="gap-2">
            <TrendingUp className="w-4 h-4" />
            Tendências
          </TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6 mt-6">
          {/* Main Metrics Cards */}
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <Card className="group hover:shadow-md transition-all duration-200 hover:-translate-y-0.5">
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <div className="p-2.5 rounded-xl bg-blue-500/10 text-blue-600 group-hover:bg-blue-500 group-hover:text-white transition-colors">
                    <DollarSign className="w-5 h-5" />
                  </div>
                </div>
                <CardTitle className="text-xs font-medium text-muted-foreground mt-2">
                  FATURAMENTO
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold tracking-tight">
                  R$ {currentMetrics?.revenue.toFixed(2) || "0.00"}
                </div>
                <div className="flex items-center gap-2 mt-1">
                  <p className="text-xs text-muted-foreground">
                    {currentMetrics?.convertedOrders || 0} vendas
                  </p>
                  {comparisons && <ComparisonBadge value={comparisons.revenue} />}
                </div>
              </CardContent>
            </Card>

            <Card className="group border-green-500/50 bg-green-50 dark:bg-green-950/30 hover:shadow-md transition-all duration-200 hover:-translate-y-0.5">
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <div className="p-2.5 rounded-xl bg-green-500/20 text-green-600 group-hover:bg-green-500 group-hover:text-white transition-colors">
                    <TrendingUp className="w-5 h-5" />
                  </div>
                </div>
                <CardTitle className="text-xs font-medium text-muted-foreground mt-2">
                  LUCRO LÍQUIDO
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold tracking-tight text-green-600">
                  R$ {currentMetrics?.profit.toFixed(2) || "0.00"}
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  Margem: {currentMetrics?.profitMargin.toFixed(1) || 0}%
                </p>
              </CardContent>
            </Card>

            <Card className="group hover:shadow-md transition-all duration-200 hover:-translate-y-0.5">
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <div className="p-2.5 rounded-xl bg-purple-500/10 text-purple-600 group-hover:bg-purple-500 group-hover:text-white transition-colors">
                    <ShoppingCart className="w-5 h-5" />
                  </div>
                </div>
                <CardTitle className="text-xs font-medium text-muted-foreground mt-2">
                  TICKET MÉDIO
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold tracking-tight">
                  R$ {currentMetrics?.averageTicket.toFixed(2) || "0.00"}
                </div>
                <div className="flex items-center gap-2 mt-1">
                  <p className="text-xs text-muted-foreground">por pedido</p>
                  {comparisons && <ComparisonBadge value={comparisons.averageTicket} />}
                </div>
              </CardContent>
            </Card>

            <Card className="group hover:shadow-md transition-all duration-200 hover:-translate-y-0.5">
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <div className="p-2.5 rounded-xl bg-amber-500/10 text-amber-600 group-hover:bg-amber-500 group-hover:text-white transition-colors">
                    <Users className="w-5 h-5" />
                  </div>
                </div>
                <CardTitle className="text-xs font-medium text-muted-foreground mt-2">
                  CLIENTES
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold tracking-tight">
                  {currentMetrics?.uniqueCustomers || 0}
                </div>
                <div className="flex items-center gap-2 mt-1">
                  <p className="text-xs text-muted-foreground">únicos</p>
                  {comparisons && <ComparisonBadge value={comparisons.customers} />}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Secondary Metrics */}
          <div className="grid gap-4 md:grid-cols-3">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-xs font-medium flex items-center gap-2 text-muted-foreground">
                  <Package className="w-4 h-4" />
                  CUSTO TOTAL
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-xl font-bold text-orange-600">
                  R$ {currentMetrics?.totalCost.toFixed(2) || "0.00"}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-xs font-medium flex items-center gap-2 text-muted-foreground">
                  <Target className="w-4 h-4" />
                  TAXA DE CONVERSÃO
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-xl font-bold">
                  {currentMetrics?.conversionRate.toFixed(1) || 0}%
                </div>
                <p className="text-xs text-muted-foreground">
                  {currentMetrics?.convertedOrders || 0} de {currentMetrics?.totalOrders || 0} pedidos
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-xs font-medium flex items-center gap-2 text-muted-foreground">
                  <Percent className="w-4 h-4" />
                  MARGEM
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-xl font-bold">
                  {currentMetrics?.profitMargin.toFixed(1) || 0}%
                </div>
                <p className="text-xs text-muted-foreground">margem de lucro</p>
              </CardContent>
            </Card>
          </div>

          {hasProductsWithoutCost && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertTitle>Atenção</AlertTitle>
              <AlertDescription>
                Alguns produtos não têm preço de custo. Os cálculos de lucro podem estar incompletos.
              </AlertDescription>
            </Alert>
          )}
        </TabsContent>

        <TabsContent value="products" className="space-y-6 mt-6">
          <Card>
            <CardHeader>
              <CardTitle>Top 10 Produtos Mais Lucrativos</CardTitle>
              <CardDescription>
                Produtos ordenados por lucro total no período
              </CardDescription>
            </CardHeader>
            <CardContent>
              {profitableProducts.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Produto</TableHead>
                      <TableHead className="text-right">Qtd</TableHead>
                      <TableHead className="text-right">Faturamento</TableHead>
                      <TableHead className="text-right">Custo</TableHead>
                      <TableHead className="text-right">Lucro</TableHead>
                      <TableHead className="text-right">Margem</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {profitableProducts.map((product, index) => (
                      <TableRow key={index}>
                        <TableCell className="font-medium max-w-[200px] truncate">
                          {product.name}
                        </TableCell>
                        <TableCell className="text-right">{product.quantity}</TableCell>
                        <TableCell className="text-right">
                          R$ {product.revenue.toFixed(2)}
                        </TableCell>
                        <TableCell className="text-right text-orange-600">
                          R$ {product.cost.toFixed(2)}
                        </TableCell>
                        <TableCell className="text-right text-green-600 font-semibold">
                          R$ {product.profit.toFixed(2)}
                        </TableCell>
                        <TableCell className="text-right">
                          {((product.profit / product.revenue) * 100).toFixed(1)}%
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <Package className="w-12 h-12 mx-auto mb-4 opacity-50" />
                  <p>Nenhum dado disponível</p>
                  <p className="text-sm mt-2">
                    Configure o preço de custo dos produtos para visualizar os lucros.
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="trends" className="space-y-6 mt-6">
          <div className="grid gap-6 lg:grid-cols-2">
            {/* Sales by Day of Week */}
            <Card>
              <CardHeader>
                <CardTitle>Vendas por Dia da Semana</CardTitle>
                <CardDescription>Faturamento e quantidade de pedidos</CardDescription>
              </CardHeader>
              <CardContent>
                {salesByDayOfWeek.some(d => d.count > 0) ? (
                  <ResponsiveContainer width="100%" height={250}>
                    <BarChart data={salesByDayOfWeek}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="day" />
                      <YAxis />
                      <Tooltip 
                        formatter={(value: number, name: string) => [
                          name === 'total' ? `R$ ${value.toFixed(2)}` : value,
                          name === 'total' ? 'Faturamento' : 'Pedidos'
                        ]}
                      />
                      <Bar dataKey="total" fill="#3b82f6" name="Faturamento" />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-[250px] flex items-center justify-center text-muted-foreground">
                    Sem dados para exibir
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Sales by Hour */}
            <Card>
              <CardHeader>
                <CardTitle>Horários de Pico</CardTitle>
                <CardDescription>Distribuição de pedidos por hora</CardDescription>
              </CardHeader>
              <CardContent>
                {salesByHour.length > 0 ? (
                  <ResponsiveContainer width="100%" height={250}>
                    <LineChart data={salesByHour}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="hour" />
                      <YAxis />
                      <Tooltip 
                        formatter={(value: number) => [value, 'Pedidos']}
                      />
                      <Line type="monotone" dataKey="count" stroke="#10b981" strokeWidth={2} />
                    </LineChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-[250px] flex items-center justify-center text-muted-foreground">
                    Sem dados para exibir
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Period Comparison */}
          {comparisons && (
            <Card>
              <CardHeader>
                <CardTitle>Comparativo com Período Anterior</CardTitle>
                <CardDescription>
                  Comparando os últimos {dateRange} dias com os {dateRange} dias anteriores
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid gap-4 md:grid-cols-4">
                  <div className="p-4 border rounded-lg">
                    <p className="text-sm text-muted-foreground">Faturamento</p>
                    <div className="flex items-center gap-2 mt-1">
                      {comparisons.revenue >= 0 ? (
                        <TrendingUp className="w-5 h-5 text-green-500" />
                      ) : (
                        <TrendingDown className="w-5 h-5 text-red-500" />
                      )}
                      <span className={`text-xl font-bold ${comparisons.revenue >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                        {comparisons.revenue >= 0 ? '+' : ''}{comparisons.revenue.toFixed(1)}%
                      </span>
                    </div>
                  </div>
                  <div className="p-4 border rounded-lg">
                    <p className="text-sm text-muted-foreground">Pedidos</p>
                    <div className="flex items-center gap-2 mt-1">
                      {comparisons.orders >= 0 ? (
                        <TrendingUp className="w-5 h-5 text-green-500" />
                      ) : (
                        <TrendingDown className="w-5 h-5 text-red-500" />
                      )}
                      <span className={`text-xl font-bold ${comparisons.orders >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                        {comparisons.orders >= 0 ? '+' : ''}{comparisons.orders.toFixed(1)}%
                      </span>
                    </div>
                  </div>
                  <div className="p-4 border rounded-lg">
                    <p className="text-sm text-muted-foreground">Ticket Médio</p>
                    <div className="flex items-center gap-2 mt-1">
                      {comparisons.averageTicket >= 0 ? (
                        <TrendingUp className="w-5 h-5 text-green-500" />
                      ) : (
                        <TrendingDown className="w-5 h-5 text-red-500" />
                      )}
                      <span className={`text-xl font-bold ${comparisons.averageTicket >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                        {comparisons.averageTicket >= 0 ? '+' : ''}{comparisons.averageTicket.toFixed(1)}%
                      </span>
                    </div>
                  </div>
                  <div className="p-4 border rounded-lg">
                    <p className="text-sm text-muted-foreground">Clientes</p>
                    <div className="flex items-center gap-2 mt-1">
                      {comparisons.customers >= 0 ? (
                        <TrendingUp className="w-5 h-5 text-green-500" />
                      ) : (
                        <TrendingDown className="w-5 h-5 text-red-500" />
                      )}
                      <span className={`text-xl font-bold ${comparisons.customers >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                        {comparisons.customers >= 0 ? '+' : ''}{comparisons.customers.toFixed(1)}%
                      </span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
