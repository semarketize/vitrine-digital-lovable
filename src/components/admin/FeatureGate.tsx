import { ReactNode } from "react";
import { Lock, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import { useSubscription } from "@/hooks/useSubscription";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

type PlanFeature = 
  | "own_store"
  | "orders_management"
  | "reports"
  | "shipping_zones"
  | "advanced_settings"
  | "email_notifications"
  | "activity_logs"
  | "product_variants"
  | "marketplace_profile"
  | "marketplace_highlights"
  | "store_reviews"
  | "coupons";

interface FeatureGateProps {
  feature: PlanFeature;
  featureLabel: string;
  children: ReactNode;
  description?: string;
  benefits?: string[];
  fallback?: ReactNode;
}

export function FeatureGate({ 
  feature, 
  featureLabel, 
  children, 
  description,
  benefits = [],
  fallback 
}: FeatureGateProps) {
  const navigate = useNavigate();
  
  const { data: user } = useQuery({
    queryKey: ["user"],
    queryFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      return user;
    },
  });

  const { hasFeature, isLoading, plan } = useSubscription(user?.id);

  // While loading, show children (optimistic)
  if (isLoading) {
    return <>{children}</>;
  }

  // If user has the feature, render children
  if (hasFeature(feature)) {
    return <>{children}</>;
  }

  // If there's a custom fallback, use it
  if (fallback) {
    return <>{fallback}</>;
  }

  // Default blocked UI
  return (
    <div className="relative min-h-[400px]">
      {/* Blurred preview background */}
      <div className="absolute inset-0 overflow-hidden rounded-lg">
        <div className="blur-sm opacity-30 pointer-events-none scale-95">
          {children}
        </div>
      </div>

      {/* Overlay */}
      <div className="absolute inset-0 bg-background/80 backdrop-blur-sm rounded-lg" />

      {/* Blocked content card */}
      <div className="absolute inset-0 flex items-center justify-center p-4">
        <div className="bg-card border border-border rounded-2xl shadow-xl p-8 max-w-md w-full text-center space-y-6">
          {/* Lock icon */}
          <div className="mx-auto w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center">
            <Lock className="w-8 h-8 text-primary" />
          </div>

          {/* Title */}
          <div className="space-y-2">
            <h3 className="text-xl font-semibold">
              {featureLabel}
            </h3>
            <p className="text-muted-foreground text-sm">
              {description || `Esta funcionalidade está disponível no Plano Profissional.`}
            </p>
          </div>

          {/* Benefits list */}
          {benefits.length > 0 && (
            <ul className="text-left space-y-2">
              {benefits.map((benefit, index) => (
                <li key={index} className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Sparkles className="w-4 h-4 text-primary shrink-0" />
                  {benefit}
                </li>
              ))}
            </ul>
          )}

          {/* Current plan info */}
          {plan && (
            <p className="text-xs text-muted-foreground">
              Seu plano atual: <span className="font-medium">{plan.name}</span>
            </p>
          )}

          {/* Upgrade button */}
          <Button 
            onClick={() => navigate("/admin/my-plan")}
            className="w-full gap-2"
            size="lg"
          >
            <Sparkles className="w-4 h-4" />
            Fazer Upgrade
          </Button>
        </div>
      </div>
    </div>
  );
}

// Hook to check feature access without rendering blocked UI
export function useFeatureAccess(feature: PlanFeature) {
  const { data: user } = useQuery({
    queryKey: ["user"],
    queryFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      return user;
    },
  });

  const { hasFeature, isLoading, plan } = useSubscription(user?.id);

  return {
    hasAccess: hasFeature(feature),
    isLoading,
    plan,
    isBasicPlan: plan?.slug === "basico",
    isProfessionalPlan: plan?.slug === "profissional",
  };
}
