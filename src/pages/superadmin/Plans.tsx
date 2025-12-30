import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Plus, Edit, Crown, Star, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { PlanDialog } from "@/components/superadmin/PlanDialog";

interface Plan {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  is_active: boolean;
  is_default: boolean;
  display_order: number;
  max_products: number | null;
  max_images_per_product: number | null;
  max_categories: number | null;
  max_coupons: number | null;
  max_banners: number | null;
  features: Record<string, boolean>;
  price_monthly: number;
  price_yearly: number;
  created_at: string;
}

const featureLabels: Record<string, string> = {
  marketplace_profile: "Perfil no Marketplace",
  marketplace_highlights: "Destaques",
  store_reviews: "Avaliações",
  coupons: "Cupons",
  own_store: "Loja Própria",
  orders_management: "Gestão de Pedidos",
  reports: "Relatórios",
  shipping_zones: "Zonas de Entrega",
  advanced_settings: "Config. Avançadas",
  email_notifications: "Notificações Email",
  activity_logs: "Logs de Atividade",
  product_variants: "Variantes de Produto",
};

export default function Plans() {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<Plan | null>(null);

  const { data: plans, refetch } = useQuery({
    queryKey: ["subscription-plans"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("subscription_plans")
        .select("*")
        .order("display_order", { ascending: true });

      if (error) throw error;
      return data as Plan[];
    },
  });

  const { data: subscriptionCounts } = useQuery({
    queryKey: ["subscription-counts"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("store_subscriptions")
        .select("plan_id");

      if (error) throw error;

      const counts: Record<string, number> = {};
      data.forEach((sub) => {
        counts[sub.plan_id] = (counts[sub.plan_id] || 0) + 1;
      });
      return counts;
    },
  });

  const toggleActiveMutation = useMutation({
    mutationFn: async (plan: Plan) => {
      const { error } = await supabase
        .from("subscription_plans")
        .update({ is_active: !plan.is_active })
        .eq("id", plan.id);
      if (error) throw error;
      return plan;
    },
    onSuccess: (plan) => {
      toast.success(`Plano ${plan.is_active ? "desativado" : "ativado"}`);
      refetch();
    },
    onError: () => {
      toast.error("Erro ao atualizar plano");
    },
  });

  const setDefaultMutation = useMutation({
    mutationFn: async (plan: Plan) => {
      // First, remove default from all plans
      await supabase
        .from("subscription_plans")
        .update({ is_default: false })
        .neq("id", plan.id);

      // Then set this plan as default
      const { error } = await supabase
        .from("subscription_plans")
        .update({ is_default: true })
        .eq("id", plan.id);

      if (error) throw error;
      return plan;
    },
    onSuccess: (plan) => {
      toast.success(`${plan.name} definido como plano padrão`);
      refetch();
    },
    onError: () => {
      toast.error("Erro ao definir plano padrão");
    },
  });

  const handleEdit = (plan: Plan) => {
    setSelectedPlan(plan);
    setIsDialogOpen(true);
  };

  const handleCreate = () => {
    setSelectedPlan(null);
    setIsDialogOpen(true);
  };

  const formatLimit = (value: number | null) => {
    return value === null ? "Ilimitado" : value.toString();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Planos</h1>
          <p className="text-muted-foreground">
            Gerencie os planos de assinatura disponíveis
          </p>
        </div>
        <Button onClick={handleCreate}>
          <Plus className="mr-2 h-4 w-4" />
          Novo Plano
        </Button>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {plans?.map((plan) => (
          <Card
            key={plan.id}
            className={`relative ${
              plan.is_default ? "ring-2 ring-primary" : ""
            } ${!plan.is_active ? "opacity-60" : ""}`}
          >
            {plan.is_default && (
              <div className="absolute -top-3 left-4">
                <Badge className="bg-primary">
                  <Star className="mr-1 h-3 w-3" />
                  Padrão
                </Badge>
              </div>
            )}

            <CardHeader>
              <div className="flex items-start justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    {plan.slug === "profissional" && (
                      <Crown className="h-5 w-5 text-yellow-500" />
                    )}
                    {plan.name}
                  </CardTitle>
                  <CardDescription>{plan.description}</CardDescription>
                </div>
                <Switch
                  checked={plan.is_active}
                  onCheckedChange={() => toggleActiveMutation.mutate(plan)}
                  disabled={toggleActiveMutation.isPending}
                />
              </div>
            </CardHeader>

            <CardContent className="space-y-4">
              {/* Subscription count */}
              <div className="text-sm text-muted-foreground">
                {subscriptionCounts?.[plan.id] || 0} lojas usando este plano
              </div>

              {/* Limits */}
              <div className="space-y-2">
                <h4 className="text-sm font-medium">Limites</h4>
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <div>Produtos: {formatLimit(plan.max_products)}</div>
                  <div>Imagens/Prod: {formatLimit(plan.max_images_per_product)}</div>
                  <div>Categorias: {formatLimit(plan.max_categories)}</div>
                  <div>Cupons: {formatLimit(plan.max_coupons)}</div>
                  <div>Banners: {formatLimit(plan.max_banners)}</div>
                </div>
              </div>

              {/* Features */}
              <div className="space-y-2">
                <h4 className="text-sm font-medium">Funcionalidades</h4>
                <div className="flex flex-wrap gap-1">
                  {Object.entries(plan.features || {}).map(([key, enabled]) => (
                    <Badge
                      key={key}
                      variant={enabled ? "default" : "outline"}
                      className={`text-xs ${!enabled ? "opacity-50" : ""}`}
                    >
                      {featureLabels[key] || key}
                    </Badge>
                  ))}
                </div>
              </div>

              {/* Actions */}
              <div className="flex gap-2 pt-2">
                <Button
                  variant="outline"
                  size="sm"
                  className="flex-1"
                  onClick={() => handleEdit(plan)}
                >
                  <Edit className="mr-2 h-4 w-4" />
                  Editar
                </Button>
                {!plan.is_default && plan.is_active && (
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setDefaultMutation.mutate(plan)}
                    disabled={setDefaultMutation.isPending}
                  >
                    {setDefaultMutation.isPending ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      "Definir Padrão"
                    )}
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <PlanDialog
        open={isDialogOpen}
        onOpenChange={setIsDialogOpen}
        plan={selectedPlan}
        onSuccess={refetch}
      />
    </div>
  );
}
