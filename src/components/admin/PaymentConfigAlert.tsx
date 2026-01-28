import { ArrowRight, CreditCard } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";

interface PaymentConfigAlertProps {
  hasPaymentConfig: boolean;
  className?: string;
}

export function PaymentConfigAlert({ hasPaymentConfig, className }: PaymentConfigAlertProps) {
  const navigate = useNavigate();

  // Don't show if already configured
  if (hasPaymentConfig) {
    return null;
  }

  return (
    <Alert className={`border-blue-500/50 bg-blue-50 text-blue-900 dark:bg-blue-950/30 dark:text-blue-200 dark:border-blue-500/30 ${className}`}>
      <CreditCard className="h-4 w-4 text-blue-600 dark:text-blue-400" />
      <AlertTitle className="text-blue-800 dark:text-blue-300 font-semibold">
        Configure as formas de pagamento
      </AlertTitle>
      <AlertDescription className="mt-2 text-blue-700 dark:text-blue-300/90">
        <p className="mb-3">
          Defina quais formas de pagamento você aceita (PIX, cartão, boleto, dinheiro) 
          e configure descontos especiais para incentivar seus clientes.
        </p>
        <Button 
          variant="outline" 
          size="sm" 
          className="gap-2 border-blue-600/50 text-blue-700 hover:bg-blue-100 dark:border-blue-500/50 dark:text-blue-300 dark:hover:bg-blue-900/50"
          onClick={() => navigate("/admin/settings?tab=payments")}
        >
          Configurar pagamentos
          <ArrowRight className="h-3 w-3" />
        </Button>
      </AlertDescription>
    </Alert>
  );
}
