import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { Store, ShoppingBag, Check, Loader2, Crown, MessageCircle, ArrowRight, Sparkles } from "lucide-react";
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
  selectedPlanId?: string;
  onPlanSelect?: (planId: string) => void;
  currentPlanSlug?: string;
  className?: string;
}

const WHATSAPP_NUMBER = "5575992794737";
const WHATSAPP_MESSAGE = encodeURIComponent(
  "Olá! 😊 Tenho interesse no Plano Profissional da Vitrine Digital. Gostaria de saber mais sobre os benefícios e como fazer o upgrade! 🚀"
);
const WHATSAPP_URL = `https://wa.me/${WHATSAPP_NUMBER}?text=${WHATSAPP_MESSAGE}`;

const professionalBenefits = [
  "Loja própria com URL exclusiva",
  "Gestão completa de pedidos",
  "Variantes de produto (tamanhos, cores...)",
  "Zonas de entrega personalizadas",
  "Cupons de desconto",
  "Relatórios e analytics avançados",
  "Notificações por email",
  "Configurações avançadas",
];

export function PlanSelector({ currentPlanSlug, className }: PlanSelectorProps) {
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
      }
      setIsLoading(false);
    };

    fetchPlans();
  }, []);

  if (isLoading) {
    return (
      <div className={cn("space-y-3", className)}>
        <div className="flex items-center justify-center py-8">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      </div>
    );
  }

  const basicPlan = plans.find(p => p.slug === 'basico');
  const proPlan = plans.find(p => p.slug === 'profissional');

  return (
    <div className={cn("space-y-4", className)}>
      {/* Current Plan - Básico */}
      {basicPlan && (
        <div className="p-4 rounded-xl border-2 border-primary/20 bg-primary/5">
          <div className="flex items-start gap-3">
            <div className="p-2 rounded-lg bg-primary text-primary-foreground">
              <ShoppingBag className="h-5 w-5" />
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <h4 className="font-semibold text-foreground">{basicPlan.name}</h4>
                <span className="text-xs bg-primary/10 text-primary px-2 py-0.5 rounded-full font-medium">
                  Seu plano atual
                </span>
              </div>
              {basicPlan.description && (
                <p className="text-sm text-muted-foreground mt-0.5">{basicPlan.description}</p>
              )}
              <p className="text-lg font-bold text-foreground mt-1">
                {basicPlan.price_monthly === 0 || basicPlan.price_monthly === null
                  ? "Grátis"
                  : `R$ ${basicPlan.price_monthly}/mês`}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Upgrade CTA - Profissional */}
      <div className="p-5 rounded-xl border-2 border-amber-300 bg-gradient-to-br from-amber-50 to-orange-50 dark:from-amber-950/30 dark:to-orange-950/20 dark:border-amber-700 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-bl from-amber-200/30 to-transparent rounded-bl-full" />
        
        <div className="relative">
          <div className="flex items-center gap-2 mb-3">
            <div className="p-2 rounded-lg bg-gradient-to-br from-amber-500 to-orange-500 text-white">
              <Crown className="h-5 w-5" />
            </div>
            <div>
              <h4 className="font-bold text-foreground text-lg">
                {proPlan?.name || "Plano Profissional"}
              </h4>
              <p className="text-sm text-muted-foreground">
                Desbloqueie todo o potencial da sua loja
              </p>
            </div>
            {proPlan?.price_monthly && proPlan.price_monthly > 0 && (
              <div className="ml-auto text-right">
                <span className="text-xl font-bold text-foreground">
                  R$ {proPlan.price_monthly}
                </span>
                <span className="text-xs text-muted-foreground block">/mês</span>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 mb-4">
            {professionalBenefits.map((benefit, idx) => (
              <div key={idx} className="flex items-center gap-2 text-sm">
                <Check className="h-4 w-4 text-green-600 flex-shrink-0" />
                <span className="text-foreground/80">{benefit}</span>
              </div>
            ))}
          </div>

          <a
            href={WHATSAPP_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center gap-2 w-full py-3 px-4 rounded-lg bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 text-white font-semibold text-sm transition-all shadow-lg shadow-green-500/25 hover:shadow-green-500/40"
          >
            <MessageCircle className="h-5 w-5" />
            Quero o Plano Profissional 🚀
            <ArrowRight className="h-4 w-4" />
          </a>

          <p className="text-xs text-center text-muted-foreground mt-2">
            Fale com nossa equipe pelo WhatsApp e faça o upgrade agora
          </p>
        </div>
      </div>
    </div>
  );
}
