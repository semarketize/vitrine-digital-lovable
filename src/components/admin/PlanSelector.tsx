import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { Store, ShoppingBag, Check, Loader2 } from "lucide-react";
import { Json } from "@/integrations/supabase/types";

interface Plan {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  price_monthly: number | null;
  features: Json | null;
  max_products: number | null;
  max_categories: number | null;
}

interface PlanSelectorProps {
  selectedPlanId: string;
  onPlanSelect: (planId: string) => void;
  className?: string;
}

export function PlanSelector({ selectedPlanId, onPlanSelect, className }: PlanSelectorProps) {
  const [plans, setPlans] = useState<Plan[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchPlans = async () => {
      setIsLoading(true);
      const { data, error } = await supabase
        .from("subscription_plans")
        .select("id, name, slug, description, price_monthly, features, max_products, max_categories")
        .eq("is_active", true)
        .order("display_order");

      if (data && !error) {
        setPlans(data);
        // Pre-select default plan if none selected
        if (!selectedPlanId && data.length > 0) {
          const defaultPlan = data.find(p => p.slug === 'profissional') || data[0];
          if (defaultPlan) onPlanSelect(defaultPlan.id);
        }
      }
      setIsLoading(false);
    };

    fetchPlans();
  }, []);

  if (isLoading) {
    return (
      <div className={cn("space-y-3", className)}>
        <Label>Escolha seu Plano</Label>
        <div className="flex items-center justify-center py-8">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      </div>
    );
  }

  if (plans.length === 0) {
    return null;
  }

  const getPlanIcon = (slug: string) => {
    if (slug === 'basico') return ShoppingBag;
    return Store;
  };

  const getPlanFeatures = (plan: Plan) => {
    const features: string[] = [];
    const f = plan.features as Record<string, boolean> | null;
    
    if (f && typeof f === 'object') {
      if (f.marketplace_profile) features.push("Presença no Marketplace");
      if (f.marketplace_coupons) features.push("Cupons no Marketplace");
      if (f.own_store) features.push("Loja Própria Completa");
      if (f.store_orders) features.push("Gestão de Pedidos");
      if (f.delivery_zones) features.push("Zonas de Entrega");
      if (f.advanced_analytics) features.push("Analytics Avançado");
    }
    
    return features;
  };

  return (
    <div className={cn("space-y-3", className)}>
      <Label>Escolha seu Plano *</Label>
      <div className="grid gap-3">
        {plans.map((plan) => {
          const Icon = getPlanIcon(plan.slug);
          const isSelected = selectedPlanId === plan.id;
          const features = getPlanFeatures(plan);
          const isProfessional = plan.slug === 'profissional';

          return (
            <div
              key={plan.id}
              onClick={() => onPlanSelect(plan.id)}
              className={cn(
                "p-4 rounded-xl border-2 cursor-pointer transition-all",
                isSelected
                  ? "border-primary bg-primary/5 shadow-sm"
                  : "border-border hover:border-primary/50 hover:bg-muted/30"
              )}
            >
              <div className="flex items-start gap-3">
                <div className={cn(
                  "p-2 rounded-lg",
                  isSelected ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
                )}>
                  <Icon className="h-5 w-5" />
                </div>
                
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h4 className="font-semibold text-foreground">{plan.name}</h4>
                    {isProfessional && (
                      <span className="text-xs bg-primary text-primary-foreground px-2 py-0.5 rounded-full font-medium">
                        Recomendado
                      </span>
                    )}
                  </div>
                  {plan.description && (
                    <p className="text-sm text-muted-foreground mt-0.5">{plan.description}</p>
                  )}
                  
                  {/* Features list */}
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {features.slice(0, 3).map((feature, idx) => (
                      <span 
                        key={idx}
                        className={cn(
                          "text-xs px-2 py-0.5 rounded-full",
                          isSelected 
                            ? "bg-primary/10 text-primary" 
                            : "bg-muted text-muted-foreground"
                        )}
                      >
                        {feature}
                      </span>
                    ))}
                    {features.length > 3 && (
                      <span className="text-xs text-muted-foreground">
                        +{features.length - 3} mais
                      </span>
                    )}
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <span className="text-lg font-bold text-foreground">
                    {plan.price_monthly === 0 || plan.price_monthly === null 
                      ? "Grátis" 
                      : `R$ ${plan.price_monthly}`}
                  </span>
                  {plan.price_monthly !== 0 && plan.price_monthly !== null && (
                    <span className="text-xs text-muted-foreground block">/mês</span>
                  )}
                </div>
              </div>

              {/* Selection indicator */}
              {isSelected && (
                <div className="absolute top-3 right-3">
                  <Check className="h-5 w-5 text-primary" />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
