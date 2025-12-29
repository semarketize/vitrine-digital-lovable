import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { AlertTriangle, Lock, TrendingUp } from "lucide-react";

interface PlanLimitAlertProps {
  type: "limit_reached" | "limit_warning" | "feature_unavailable";
  resourceName?: string;
  current?: number;
  max?: number;
  featureName?: string;
  planName?: string;
}

export function PlanLimitAlert({
  type,
  resourceName,
  current,
  max,
  featureName,
  planName,
}: PlanLimitAlertProps) {
  if (type === "limit_reached") {
    return (
      <Alert variant="destructive" className="mb-4">
        <AlertTriangle className="h-4 w-4" />
        <AlertTitle>Limite atingido</AlertTitle>
        <AlertDescription>
          Você atingiu o limite de {max} {resourceName} do seu plano{" "}
          <Badge variant="secondary">{planName}</Badge>. Entre em contato com o
          suporte para fazer upgrade.
        </AlertDescription>
      </Alert>
    );
  }

  if (type === "limit_warning") {
    const percentage = max ? Math.round((current! / max) * 100) : 0;
    return (
      <Alert className="mb-4 border-yellow-500/50 bg-yellow-500/10">
        <TrendingUp className="h-4 w-4 text-yellow-500" />
        <AlertTitle className="text-yellow-500">Próximo do limite</AlertTitle>
        <AlertDescription>
          Você está usando {current} de {max} {resourceName} ({percentage}%).
          Considere fazer upgrade do seu plano.
        </AlertDescription>
      </Alert>
    );
  }

  if (type === "feature_unavailable") {
    return (
      <Alert className="mb-4">
        <Lock className="h-4 w-4" />
        <AlertTitle>Funcionalidade não disponível</AlertTitle>
        <AlertDescription>
          A funcionalidade "{featureName}" não está disponível no seu plano{" "}
          <Badge variant="secondary">{planName}</Badge>. Entre em contato com o
          suporte para fazer upgrade.
        </AlertDescription>
      </Alert>
    );
  }

  return null;
}

interface ResourceCounterProps {
  current: number;
  max: number | null;
  resourceName: string;
}

export function ResourceCounter({ current, max, resourceName }: ResourceCounterProps) {
  if (max === null) {
    return (
      <span className="text-sm text-muted-foreground">
        {current} {resourceName}
      </span>
    );
  }

  const percentage = Math.round((current / max) * 100);
  const isWarning = percentage >= 80;
  const isLimit = percentage >= 100;

  return (
    <span
      className={`text-sm ${
        isLimit
          ? "text-destructive font-medium"
          : isWarning
          ? "text-yellow-500"
          : "text-muted-foreground"
      }`}
    >
      {current}/{max} {resourceName}
    </span>
  );
}
