import { CheckCircle, Circle, ChevronRight, X, Package, MapPin, Truck, Share2, Sparkles } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";

interface SetupChecklistProps {
  hasProducts: boolean;
  hasLocation: boolean;
  hasDeliveryConfig: boolean;
  completionPercentage: number;
  storeSlug?: string;
  onDismiss: () => void;
  isBasicPlan?: boolean;
}

export function SetupChecklist({
  hasProducts,
  hasLocation,
  hasDeliveryConfig,
  completionPercentage,
  storeSlug,
  onDismiss,
  isBasicPlan = false,
}: SetupChecklistProps) {
  const navigate = useNavigate();

  const steps = [
    {
      id: "account",
      label: "Criar conta",
      completed: true, // Always completed if user is here
      icon: Sparkles,
      action: null,
    },
    {
      id: "products",
      label: "Adicionar produto",
      description: "Cadastre seu primeiro produto para começar a vender",
      completed: hasProducts,
      icon: Package,
      action: () => navigate("/admin/products"),
      actionLabel: "Adicionar Produto",
    },
    {
      id: "location",
      label: "Configurar endereço da loja",
      description: "Informe o CEP e cidade para aparecer no marketplace",
      completed: hasLocation,
      icon: MapPin,
      action: () => navigate("/admin/settings?tab=contact"),
      actionLabel: "Configurar",
    },
    {
      id: "delivery",
      label: "Configurar entrega",
      description: "Defina taxas de entrega ou habilite retirada",
      completed: hasDeliveryConfig,
      icon: Truck,
      action: () => navigate("/admin/settings?tab=delivery"),
      actionLabel: "Configurar",
    },
  ];

  const copyStoreLink = () => {
    if (storeSlug) {
      // For basic plan, copy marketplace link. For professional, copy store link
      const link = isBasicPlan 
        ? `${window.location.origin}/marketplace/business/${storeSlug}`
        : `${window.location.origin}/store/${storeSlug}`;
      navigator.clipboard.writeText(link);
      toast.success("Link copiado!");
    }
  };

  const completedCount = steps.filter(s => s.completed).length;
  const isComplete = completionPercentage === 100;

  if (isComplete) {
    return null;
  }

  return (
    <Card className="border-primary/20 bg-gradient-to-br from-primary/5 to-background mb-6 shadow-sm hover:shadow-md transition-all duration-200">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-primary/10 text-primary">
              <Sparkles className="h-5 w-5" />
            </div>
            <CardTitle className="text-lg">Configure sua loja</CardTitle>
          </div>
          <Button 
            variant="ghost" 
            size="icon" 
            className="h-8 w-8 text-muted-foreground hover:text-foreground transition-colors"
            onClick={onDismiss}
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
        <div className="flex items-center gap-3 mt-2">
          <Progress value={completionPercentage} className="flex-1 h-2" />
          <span className="text-sm font-medium text-muted-foreground">
            {completedCount} de {steps.length}
          </span>
        </div>
      </CardHeader>
      <CardContent className="pt-2">
        <div className="space-y-1">
          {steps.map((step) => (
            <div
              key={step.id}
              className={`flex items-center gap-3 p-3 rounded-lg transition-colors ${
                step.completed 
                  ? "bg-muted/50" 
                  : "bg-background hover:bg-muted/30 cursor-pointer"
              }`}
              onClick={!step.completed && step.action ? step.action : undefined}
            >
              {step.completed ? (
                <div className="p-1.5 rounded-lg bg-green-500/10">
                  <CheckCircle className="h-5 w-5 text-green-600 flex-shrink-0" />
                </div>
              ) : (
                <div className="p-1.5 rounded-lg bg-muted">
                  <Circle className="h-5 w-5 text-muted-foreground flex-shrink-0" />
                </div>
              )}
              <div className="flex-1 min-w-0">
                <p className={`text-sm font-medium ${step.completed ? "text-muted-foreground line-through" : ""}`}>
                  {step.label}
                </p>
                {!step.completed && step.description && (
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {step.description}
                  </p>
                )}
              </div>
              {!step.completed && step.action && (
                <Button 
                  variant="ghost" 
                  size="sm" 
                  className="text-primary hover:text-primary/80 gap-1 shadow-sm hover:shadow-md transition-all"
                  onClick={(e) => {
                    e.stopPropagation();
                    step.action?.();
                  }}
                >
                  {step.actionLabel}
                  <ChevronRight className="h-4 w-4" />
                </Button>
              )}
              {step.completed && step.id === "account" && (
                <span className="text-xs text-green-600 font-medium">Completo</span>
              )}
            </div>
          ))}
          
          {/* Share store link - always available */}
          <div className="flex items-center gap-3 p-3 rounded-lg bg-background hover:bg-muted/30 cursor-pointer mt-2 border border-dashed border-muted-foreground/30 transition-colors">
            <div className="p-1.5 rounded-lg bg-primary/10">
              <Share2 className="h-5 w-5 text-primary flex-shrink-0" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium">
                {isBasicPlan ? "Compartilhar seu negócio" : "Compartilhar sua loja"}
              </p>
              <p className="text-xs text-muted-foreground">
                Envie o link para seus clientes
              </p>
            </div>
            <Button 
              variant="outline" 
              size="sm" 
              className="gap-1"
              onClick={copyStoreLink}
            >
              Copiar Link
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
