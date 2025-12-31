import { Badge } from "@/components/ui/badge";
import { ShoppingCart, MessageCircle, CheckCircle, XCircle, Clock } from "lucide-react";

type CartStatus = "abandoned" | "contacted" | "recovered" | "lost" | "expired";

interface CartStatusBadgeProps {
  status?: string | null;
  recoveredAt?: string | null;
}

const statusConfig: Record<CartStatus, {
  label: string;
  variant: "default" | "secondary" | "destructive" | "outline";
  icon: typeof ShoppingCart;
  className?: string;
}> = {
  abandoned: {
    label: "Abandonado",
    variant: "destructive",
    icon: ShoppingCart,
    className: "bg-orange-500/10 text-orange-600 border-orange-200 hover:bg-orange-500/20",
  },
  contacted: {
    label: "Contatado",
    variant: "secondary",
    icon: MessageCircle,
    className: "bg-blue-500/10 text-blue-600 border-blue-200 hover:bg-blue-500/20",
  },
  recovered: {
    label: "Recuperado",
    variant: "default",
    icon: CheckCircle,
    className: "bg-green-500/10 text-green-600 border-green-200 hover:bg-green-500/20",
  },
  lost: {
    label: "Perdido",
    variant: "outline",
    icon: XCircle,
    className: "bg-muted text-muted-foreground",
  },
  expired: {
    label: "Expirado",
    variant: "outline",
    icon: Clock,
    className: "bg-muted/50 text-muted-foreground",
  },
};

export const CartStatusBadge = ({ status, recoveredAt }: CartStatusBadgeProps) => {
  // Determine effective status
  let effectiveStatus: CartStatus = "abandoned";
  
  if (recoveredAt) {
    effectiveStatus = "recovered";
  } else if (status && status in statusConfig) {
    effectiveStatus = status as CartStatus;
  }

  const config = statusConfig[effectiveStatus];
  const Icon = config.icon;

  return (
    <Badge variant={config.variant} className={`gap-1 ${config.className || ""}`}>
      <Icon className="w-3 h-3" />
      {config.label}
    </Badge>
  );
};

export const getStatusLabel = (status?: string | null, recoveredAt?: string | null): string => {
  if (recoveredAt) return "Recuperado";
  if (status && status in statusConfig) {
    return statusConfig[status as CartStatus].label;
  }
  return "Abandonado";
};
