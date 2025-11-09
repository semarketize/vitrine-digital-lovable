import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { DollarSign, TrendingUp, Package, Percent, AlertCircle } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export default function Reports() {
  const [dateRange, setDateRange] = useState("30");

  const { data: store } = useQuery({
    queryKey: ["store"],
    queryFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");
      
      const { data, error } = await supabase
        .from("stores")
        .select("*")
        .eq("user_id", user.id)
        .single();
      
      if (error) throw error;
      return data;
    },
  });

  const { data: ordersData } = useQuery({
    queryKey: ["reports-orders", store?.id, dateRange],
    enabled: !!store?.id,
    queryFn: async () => {
      const now = new Date();
      const daysAgo = parseInt(dateRange);
      const startDate = new Date(now.setDate(now.getDate() - daysAgo));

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
        .eq("status", "converted")
        .gte("created_at", startDate.toISOString())
        .order("created_at", { ascending: false });
      
      if (error) throw error;
      return data;
    },
  });

  // Calcular métricas
  const revenue = ordersData?.reduce((sum, o) => sum + Number(o.total_amount), 0) || 0;
  
  const totalCost = ordersData?.reduce((sum, o) => {
    const orderCost = o.order_items.reduce((s: number, i: any) => 
      s + (i.cost_price ? Number(i.cost_price) * i.quantity : 0), 0
    );
    return sum + orderCost;
  }, 0) || 0;

  const profit = revenue - totalCost;
  const profitMargin = revenue > 0 ? (profit / revenue) * 100 : 0;

  // Produtos mais lucrativos
  const profitableProducts = ordersData
    ?.flatMap(o => o.order_items)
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
    .slice(0, 10) || [];

  const hasProductsWithoutCost = ordersData?.some(o => 
    o.order_items.some((i: any) => !i.cost_price)
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Relatórios Financeiros</h1>
          <p className="text-muted-foreground">
            Análise de custos, lucros e margens
          </p>
        </div>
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
      </div>

      {/* Cards de Métricas */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium flex items-center gap-2 text-muted-foreground">
              <DollarSign className="w-4 h-4" />
              FATURAMENTO
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">R$ {revenue.toFixed(2)}</div>
            <p className="text-xs text-muted-foreground mt-1">
              {ordersData?.length || 0} vendas
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium flex items-center gap-2 text-muted-foreground">
              <Package className="w-4 h-4" />
              CUSTO TOTAL
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-600">
              R$ {totalCost.toFixed(2)}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Produtos vendidos
            </p>
          </CardContent>
        </Card>

        <Card className="border-green-500/50 bg-green-50 dark:bg-green-950">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium flex items-center gap-2 text-muted-foreground">
              <TrendingUp className="w-4 h-4" />
              LUCRO LÍQUIDO
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">
              R$ {profit.toFixed(2)}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Faturamento - Custos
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
            <div className="text-2xl font-bold">
              {profitMargin.toFixed(1)}%
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Margem de lucro
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Alerta se houver produtos sem custo definido */}
      {hasProductsWithoutCost && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Atenção</AlertTitle>
          <AlertDescription>
            Alguns produtos vendidos não têm preço de custo cadastrado.
            Os cálculos de lucro podem estar incompletos. Configure o custo dos produtos em Produtos → Editar.
          </AlertDescription>
        </Alert>
      )}

      {/* Tabela de Produtos Mais Lucrativos */}
      <Card>
        <CardHeader>
          <CardTitle>Top 10 Produtos Mais Lucrativos</CardTitle>
        </CardHeader>
        <CardContent>
          {profitableProducts.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Produto</TableHead>
                  <TableHead className="text-right">Quantidade</TableHead>
                  <TableHead className="text-right">Faturamento</TableHead>
                  <TableHead className="text-right">Custo</TableHead>
                  <TableHead className="text-right">Lucro</TableHead>
                  <TableHead className="text-right">Margem</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {profitableProducts.map((product, index) => (
                  <TableRow key={index}>
                    <TableCell className="font-medium">{product.name}</TableCell>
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
              <p>Nenhum dado disponível para o período selecionado.</p>
              <p className="text-sm mt-2">
                Configure o preço de custo dos produtos para visualizar os lucros.
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}