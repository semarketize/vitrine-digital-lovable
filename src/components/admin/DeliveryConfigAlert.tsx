import { AlertTriangle, ArrowRight, Truck } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";

interface DeliveryConfigAlertProps {
  hasDeliveryConfig: boolean;
  className?: string;
}

export function DeliveryConfigAlert({ hasDeliveryConfig, className }: DeliveryConfigAlertProps) {
  const navigate = useNavigate();

  // Don't show if delivery is configured
  if (hasDeliveryConfig) {
    return null;
  }

  return (
    <Alert variant="destructive" className={`border-amber-500/50 bg-amber-50 text-amber-900 dark:bg-amber-950/30 dark:text-amber-200 dark:border-amber-500/30 ${className}`}>
      <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400" />
      <AlertTitle className="text-amber-800 dark:text-amber-300 font-semibold flex items-center gap-2">
        <Truck className="h-4 w-4" />
        Entrega não configurada
      </AlertTitle>
      <AlertDescription className="mt-2 text-amber-700 dark:text-amber-300/90">
        <p className="mb-3">
          Seus clientes verão <strong>"Frete a combinar"</strong> no carrinho porque você ainda não configurou as opções de entrega da sua loja.
        </p>
        <Button 
          variant="outline" 
          size="sm" 
          className="gap-2 border-amber-600/50 text-amber-700 hover:bg-amber-100 dark:border-amber-500/50 dark:text-amber-300 dark:hover:bg-amber-900/50"
          onClick={() => navigate("/admin/settings")}
        >
          Configurar entrega
          <ArrowRight className="h-3 w-3" />
        </Button>
      </AlertDescription>
    </Alert>
  );
}
