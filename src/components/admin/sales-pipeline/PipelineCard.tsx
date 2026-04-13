import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Phone, Calendar, Info, DollarSign, MessageCircle, Printer } from "lucide-react";
import { useState } from "react";
import { OrderPrintReceipt } from "@/components/admin/OrderPrintReceipt";
import { format, formatDistanceToNow } from "date-fns";
import { ptBR } from "date-fns/locale";
import { formatCurrency } from "@/lib/utils";
import { cn } from "@/lib/utils";
import { normalizePhoneBR } from "@/lib/whatsapp";

interface Order {
  id: string;
  order_number: string;
  customer_name: string;
  customer_phone: string;
  total_amount: number;
  created_at: string;
  status: string;
}

interface PipelineCardProps {
  order: Order;
  onViewDetails: (orderId: string) => void;
  isDragging?: boolean;
}

export const PipelineCard = ({ order, onViewDetails, isDragging }: PipelineCardProps) => {
  const [printOpen, setPrintOpen] = useState(false);
  const timeInStage = formatDistanceToNow(new Date(order.created_at), { 
    locale: ptBR,
    addSuffix: false 
  });

  const handleWhatsApp = (e: React.MouseEvent) => {
    e.stopPropagation();
    const phone = normalizePhoneBR(order.customer_phone);
    if (!phone) return;
    const message = encodeURIComponent(
      `Olá ${order.customer_name}! 👋\n\nReferente ao pedido #${order.order_number} no valor de ${formatCurrency(order.total_amount)}.\n\nComo posso ajudar?`
    );
    window.open(`https://wa.me/${phone}?text=${message}`, "_blank");
  };

  return (
    <Card 
      className={cn(
        "p-3 cursor-grab active:cursor-grabbing transition-all duration-200 hover:shadow-md",
        isDragging && "opacity-50 rotate-2 scale-105 shadow-lg"
      )}
      draggable
      onDragStart={(e) => {
        e.dataTransfer.setData("orderId", order.id);
        e.dataTransfer.effectAllowed = "move";
      }}
    >
      <div className="flex items-start justify-between gap-2 mb-2">
        <div className="min-w-0 flex-1">
          <div className="font-medium text-sm truncate">{order.customer_name}</div>
          <div className="text-xs text-muted-foreground">{order.order_number}</div>
        </div>
        <div className="flex items-center gap-0.5 shrink-0">
          {order.customer_phone && (
            <Button
              variant="ghost"
              size="sm"
              className="h-7 w-7 p-0 text-green-600 hover:text-green-700 hover:bg-green-50"
              onClick={handleWhatsApp}
              title="Enviar WhatsApp"
            >
              <MessageCircle className="h-4 w-4" />
            </Button>
          )}
          <Button
            variant="ghost"
            size="sm"
            className="h-7 w-7 p-0"
            onClick={(e) => { e.stopPropagation(); setPrintOpen(true); }}
            title="Imprimir Pedido"
          >
            <Printer className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="h-7 w-7 p-0 shrink-0"
            onClick={() => onViewDetails(order.id)}
          >
            <Info className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <div className="flex items-center gap-2 text-xs text-muted-foreground mb-2">
        <Phone className="w-3 h-3" />
        <span className="truncate">{order.customer_phone}</span>
      </div>

      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1 text-sm font-semibold text-green-600">
          <DollarSign className="w-3 h-3" />
          {formatCurrency(order.total_amount)}
        </div>
        <div className="flex items-center gap-1 text-xs text-muted-foreground">
          <Calendar className="w-3 h-3" />
          {timeInStage}
        </div>
      </div>
      <OrderPrintReceipt
        order={{ ...order, subtotal: order.total_amount, shipping_fee: 0, discount_amount: 0, order_items: [] }}
        open={printOpen}
        onOpenChange={setPrintOpen}
      />
    </Card>
  );
};
