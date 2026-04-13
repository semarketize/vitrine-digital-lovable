import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Phone, Clock, Info, DollarSign, MessageCircle, User } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { ptBR } from "date-fns/locale";
import { formatCurrency } from "@/lib/utils";
import { cn } from "@/lib/utils";
import { normalizePhoneBR } from "@/lib/whatsapp";
import { Badge } from "@/components/ui/badge";

interface AbandonedCart {
  id: string;
  customer_name: string | null;
  customer_phone: string | null;
  customer_email: string | null;
  cart_total: number;
  created_at: string | null;
  status?: string | null;
  contact_attempts?: number | null;
}

interface AbandonedCartPipelineCardProps {
  cart: AbandonedCart;
  onViewDetails: (cart: AbandonedCart) => void;
  onWhatsApp: (cart: AbandonedCart) => void;
  isDragging?: boolean;
}

export const AbandonedCartPipelineCard = ({ cart, onViewDetails, onWhatsApp, isDragging }: AbandonedCartPipelineCardProps) => {
  const timeSinceAbandoned = cart.created_at 
    ? formatDistanceToNow(new Date(cart.created_at), { locale: ptBR, addSuffix: false })
    : "-";

  return (
    <Card 
      className={cn(
        "p-3 cursor-grab active:cursor-grabbing transition-all duration-200 hover:shadow-md",
        isDragging && "opacity-50 rotate-2 scale-105 shadow-lg"
      )}
      draggable
      onDragStart={(e) => {
        e.dataTransfer.setData("cartId", cart.id);
        e.dataTransfer.effectAllowed = "move";
      }}
    >
      <div className="flex items-start justify-between gap-2 mb-2">
        <div className="min-w-0 flex-1">
          <div className="font-medium text-sm truncate flex items-center gap-1">
            <User className="w-3 h-3 shrink-0" />
            {cart.customer_name || "Sem nome"}
          </div>
          {cart.contact_attempts && cart.contact_attempts > 0 && (
            <Badge variant="outline" className="text-[10px] px-1 py-0 mt-0.5">
              {cart.contact_attempts}x contatado
            </Badge>
          )}
        </div>
        <div className="flex items-center gap-0.5 shrink-0">
          {cart.customer_phone && (
            <Button
              variant="ghost"
              size="sm"
              className="h-7 w-7 p-0 text-green-600 hover:text-green-700 hover:bg-green-50"
              onClick={(e) => { e.stopPropagation(); onWhatsApp(cart); }}
              title="Enviar WhatsApp"
            >
              <MessageCircle className="h-4 w-4" />
            </Button>
          )}
          <Button
            variant="ghost"
            size="sm"
            className="h-7 w-7 p-0 shrink-0"
            onClick={(e) => { e.stopPropagation(); onViewDetails(cart); }}
          >
            <Info className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {cart.customer_phone && (
        <div className="flex items-center gap-2 text-xs text-muted-foreground mb-2">
          <Phone className="w-3 h-3" />
          <span className="truncate">{cart.customer_phone}</span>
        </div>
      )}

      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1 text-sm font-semibold text-green-600">
          <DollarSign className="w-3 h-3" />
          {formatCurrency(cart.cart_total)}
        </div>
        <div className="flex items-center gap-1 text-xs text-muted-foreground">
          <Clock className="w-3 h-3" />
          {timeSinceAbandoned}
        </div>
      </div>
    </Card>
  );
};
