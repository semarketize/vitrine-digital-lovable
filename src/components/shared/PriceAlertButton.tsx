import { useState } from "react";
import { TrendingDown, Bell, BellOff, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useAvailabilityAlerts } from "@/hooks/useAvailabilityAlerts";
import { useUnifiedAuth } from "@/hooks/useUnifiedAuth";
import { cn } from "@/lib/utils";

interface PriceAlertButtonProps {
  productId: string;
  currentPrice: number;
  className?: string;
  size?: "sm" | "default" | "lg" | "icon";
  showLabel?: boolean;
}

export function PriceAlertButton({ 
  productId, 
  currentPrice,
  className,
  size = "sm",
  showLabel = true,
}: PriceAlertButtonProps) {
  const { isAuthenticated } = useUnifiedAuth();
  const { hasAlert, getAlert, createAlert, removeAlert, isCreating, isRemoving } = useAvailabilityAlerts();
  const [targetPrice, setTargetPrice] = useState<string>("");
  const [isOpen, setIsOpen] = useState(false);
  
  const hasActiveAlert = hasAlert(productId, 'price_drop');
  const existingAlert = getAlert(productId, 'price_drop');
  const isLoading = isCreating || isRemoving;
  
  const handleRemove = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    removeAlert(productId, 'price_drop');
    setIsOpen(false);
  };
  
  const handleCreate = () => {
    const price = targetPrice ? parseFloat(targetPrice) : undefined;
    createAlert(productId, 'price_drop', price);
    setIsOpen(false);
    setTargetPrice("");
  };
  
  const suggestedPrice = Math.floor(currentPrice * 0.9);
  
  if (!isAuthenticated) {
    return (
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="outline"
              size={size}
              disabled
              className={className}
            >
              <TrendingDown className="h-4 w-4" />
              {showLabel && <span className="ml-1">Alerta de preço</span>}
            </Button>
          </TooltipTrigger>
          <TooltipContent>
            <p>Faça login para criar alertas de preço</p>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    );
  }
  
  if (hasActiveAlert) {
    return (
      <Button
        variant="default"
        size={size}
        onClick={handleRemove}
        disabled={isLoading}
        className={cn("bg-primary text-primary-foreground", className)}
      >
        {isLoading ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <BellOff className="h-4 w-4" />
        )}
        {showLabel && (
          <span className="ml-1">
            Alerta: R$ {existingAlert?.target_price?.toFixed(2) || "Qualquer queda"}
          </span>
        )}
      </Button>
    );
  }
  
  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          size={size}
          className={className}
        >
          <TrendingDown className="h-4 w-4" />
          {showLabel && <span className="ml-1">Alerta de preço</span>}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-72" align="start">
        <div className="space-y-4">
          <div>
            <h4 className="font-medium mb-1">Alerta de Queda de Preço</h4>
            <p className="text-sm text-muted-foreground">
              Receba uma notificação quando o preço baixar
            </p>
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="target-price">Preço alvo (opcional)</Label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">
                  R$
                </span>
                <Input
                  id="target-price"
                  type="number"
                  step="0.01"
                  min="0"
                  max={currentPrice - 0.01}
                  placeholder={suggestedPrice.toString()}
                  value={targetPrice}
                  onChange={(e) => setTargetPrice(e.target.value)}
                  className="pl-9"
                />
              </div>
            </div>
            <p className="text-xs text-muted-foreground">
              Preço atual: R$ {currentPrice.toFixed(2)}
            </p>
          </div>
          
          <div className="flex gap-2">
            <Button 
              variant="outline" 
              size="sm" 
              className="flex-1"
              onClick={() => setIsOpen(false)}
            >
              Cancelar
            </Button>
            <Button 
              size="sm" 
              className="flex-1"
              onClick={handleCreate}
              disabled={isLoading}
            >
              {isLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <>
                  <Bell className="h-4 w-4 mr-1" />
                  Criar Alerta
                </>
              )}
            </Button>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}
