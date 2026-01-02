import { AlertCircle, RefreshCw, WifiOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface QueryErrorStateProps {
  title?: string;
  description?: string;
  onRetry?: () => void;
  variant?: "card" | "inline" | "minimal";
  className?: string;
}

export function QueryErrorState({
  title = "Não foi possível carregar",
  description = "Ocorreu um erro ao buscar os dados. Tente novamente.",
  onRetry,
  variant = "card",
  className,
}: QueryErrorStateProps) {
  if (variant === "minimal") {
    return (
      <div className={cn("flex items-center gap-2 text-sm text-muted-foreground", className)}>
        <AlertCircle className="h-4 w-4 text-destructive" />
        <span>{title}</span>
        {onRetry && (
          <button
            onClick={onRetry}
            className="text-primary hover:underline font-medium"
          >
            Tentar novamente
          </button>
        )}
      </div>
    );
  }

  if (variant === "inline") {
    return (
      <div
        className={cn(
          "flex items-center justify-between gap-4 p-4 rounded-xl bg-destructive/5 border border-destructive/20",
          className
        )}
      >
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-full bg-destructive/10">
            <WifiOff className="h-4 w-4 text-destructive" />
          </div>
          <div>
            <p className="text-sm font-medium text-foreground">{title}</p>
            <p className="text-xs text-muted-foreground">{description}</p>
          </div>
        </div>
        {onRetry && (
          <Button
            variant="ghost"
            size="sm"
            onClick={onRetry}
            className="gap-1.5 text-primary hover:text-primary"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Tentar
          </Button>
        )}
      </div>
    );
  }

  // Card variant (default)
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center py-12 px-6 text-center rounded-2xl bg-muted/30 border border-border/50",
        className
      )}
    >
      <div className="p-4 rounded-full bg-destructive/10 mb-4">
        <AlertCircle className="h-8 w-8 text-destructive" />
      </div>
      <h3 className="text-lg font-semibold text-foreground mb-1">{title}</h3>
      <p className="text-sm text-muted-foreground max-w-sm mb-4">{description}</p>
      {onRetry && (
        <Button onClick={onRetry} variant="outline" className="gap-2">
          <RefreshCw className="h-4 w-4" />
          Tentar novamente
        </Button>
      )}
    </div>
  );
}
