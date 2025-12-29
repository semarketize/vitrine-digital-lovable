import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Target, DollarSign, Store, ShoppingCart, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";

export const GoalsProgress = () => {
  const { data: goals, isLoading } = useQuery({
    queryKey: ["platform-goals-current"],
    queryFn: async () => {
      const now = new Date();
      
      // Buscar metas do mês atual
      const { data: goalsData } = await supabase
        .from("platform_goals")
        .select("*")
        .lte("period_start", now.toISOString())
        .gte("period_end", now.toISOString());

      // Se não houver metas, criar algumas simuladas baseadas nos dados reais
      if (!goalsData || goalsData.length === 0) {
        const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
        
        const [storesCount, customersCount, ordersData] = await Promise.all([
          supabase.from("stores").select("id", { count: "exact" }),
          supabase.from("customers").select("id", { count: "exact" }),
          supabase.from("orders").select("total_amount").gte("created_at", startOfMonth.toISOString()),
        ]);

        const monthlyRevenue = ordersData.data?.reduce((sum, o) => sum + (o.total_amount || 0), 0) || 0;
        const ordersCount = ordersData.data?.length || 0;

        return [
          {
            metric_type: 'revenue',
            target_value: Math.max(monthlyRevenue * 1.2, 10000),
            achieved_value: monthlyRevenue,
          },
          {
            metric_type: 'stores',
            target_value: Math.max((storesCount.count || 0) + 10, 50),
            achieved_value: storesCount.count || 0,
          },
          {
            metric_type: 'orders',
            target_value: Math.max(ordersCount * 1.3, 100),
            achieved_value: ordersCount,
          },
          {
            metric_type: 'customers',
            target_value: Math.max((customersCount.count || 0) + 50, 200),
            achieved_value: customersCount.count || 0,
          },
        ];
      }

      return goalsData;
    },
  });

  const getMetricInfo = (type: string) => {
    switch (type) {
      case 'revenue':
        return { 
          label: 'Receita Mensal', 
          icon: <DollarSign className="h-4 w-4" />,
          format: (v: number) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(v)
        };
      case 'stores':
        return { 
          label: 'Total de Lojas', 
          icon: <Store className="h-4 w-4" />,
          format: (v: number) => v.toString()
        };
      case 'orders':
        return { 
          label: 'Pedidos no Mês', 
          icon: <ShoppingCart className="h-4 w-4" />,
          format: (v: number) => v.toString()
        };
      case 'customers':
        return { 
          label: 'Total de Clientes', 
          icon: <Users className="h-4 w-4" />,
          format: (v: number) => v.toString()
        };
      default:
        return { label: type, icon: <Target className="h-4 w-4" />, format: (v: number) => v.toString() };
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Target className="h-5 w-5" />
          Metas do Mês
        </CardTitle>
        <CardDescription>Acompanhe o progresso das metas da plataforma</CardDescription>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="text-center py-4 text-muted-foreground">Carregando metas...</div>
        ) : (
          <div className="space-y-6">
            {goals?.map((goal, index) => {
              const info = getMetricInfo(goal.metric_type);
              const percentage = Math.min((goal.achieved_value / goal.target_value) * 100, 100);
              const isCompleted = percentage >= 100;
              const isNearGoal = percentage >= 80 && percentage < 100;

              return (
                <div key={index} className="space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center">
                        {info.icon}
                      </div>
                      <span className="font-medium text-sm">{info.label}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      {isCompleted && (
                        <Badge className="bg-green-500/10 text-green-600">Meta atingida!</Badge>
                      )}
                      {isNearGoal && (
                        <Badge className="bg-yellow-500/10 text-yellow-600">Quase lá!</Badge>
                      )}
                    </div>
                  </div>
                  <div className="space-y-1">
                    <div className="flex justify-between text-xs text-muted-foreground">
                      <span>{info.format(goal.achieved_value)}</span>
                      <span>Meta: {info.format(goal.target_value)}</span>
                    </div>
                    <Progress 
                      value={percentage} 
                      className={`h-2 ${isCompleted ? '[&>div]:bg-green-500' : isNearGoal ? '[&>div]:bg-yellow-500' : ''}`}
                    />
                    <div className="text-right text-xs font-medium">
                      {percentage.toFixed(1)}%
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
};
