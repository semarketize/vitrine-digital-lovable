import { Bell, BellOff, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAvailabilityAlerts } from "@/hooks/useAvailabilityAlerts";
import { useUnifiedAuth } from "@/hooks/useUnifiedAuth";
import { cn } from "@/lib/utils";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

interface AvailabilityAlertButtonProps {
  productId: string;
  isOutOfStock: boolean;
  className?: string;
  size?: "sm" | "default" | "lg" | "icon";
  showLabel?: boolean;
}

export function AvailabilityAlertButton({ 
  productId, 
  isOutOfStock,
  className,
  size = "sm",
  showLabel = true,
}: AvailabilityAlertButtonProps) {
  const { isAuthenticated } = useUnifiedAuth();
  const { hasAlert, toggleAlert, isToggling } = useAvailabilityAlerts();
  
  // Only show for out-of-stock products
  if (!isOutOfStock) return null;
  
  const hasActiveAlert = hasAlert(productId, 'back_in_stock');
  
  const handleClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    
    if (!isAuthenticated) {
      return;
    }
    
    toggleAlert(productId, 'back_in_stock');
  };
  
  const button = (
    <Button
      variant={hasActiveAlert ? "default" : "outline"}
      size={size}
      onClick={handleClick}
      disabled={isToggling || !isAuthenticated}
      className={cn(
        hasActiveAlert && "bg-primary text-primary-foreground",
        className
      )}
    >
      {isToggling ? (
        <Loader2 className="h-4 w-4 animate-spin" />
      ) : hasActiveAlert ? (
        <BellOff className="h-4 w-4" />
      ) : (
        <Bell className="h-4 w-4" />
      )}
      {showLabel && (
        <span className="ml-1">
          {hasActiveAlert ? "Alerta ativo" : "Avisar-me"}
        </span>
      )}
    </Button>
  );
  
  if (!isAuthenticated) {
    return (
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            {button}
          </TooltipTrigger>
          <TooltipContent>
            <p>Faça login para receber alertas</p>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    );
  }
  
  return button;
}
