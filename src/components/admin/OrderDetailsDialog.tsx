import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Trash2 } from "lucide-react";

interface OrderDetailsDialogProps {
  orderId: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onRefetch: () => void;
  onDelete: (orderId: string) => void;
}

export const OrderDetailsDialog = ({ orderId, open, onOpenChange, onRefetch, onDelete }: OrderDetailsDialogProps) => {
  const { data: order } = useQuery({
    queryKey: ["order", orderId],
    enabled: !!orderId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("orders")
        .select("*, order_items(*)")
        .eq("id", orderId!)
        .single();
      if (error) throw error;
      return data;
    },
  });

  const handleUpdateStatus = async (status: "pending" | "converted" | "cancelled") => {
    if (!orderId) return;

    const { error } = await supabase
      .from("orders")
      .update({ status })
      .eq("id", orderId);

    if (error) {
      toast.error("Erro ao atualizar status");
      return;
    }

    toast.success("Status atualizado com sucesso");
    onRefetch();
  };

  if (!order) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Detalhes do Pedido #{order.order_number}</DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          <div>
            <h3 className="font-semibold mb-2">Informações do Cliente</h3>
            <div className="space-y-1 text-sm">
              <p><span className="font-medium">Nome:</span> {order.customer_name}</p>
              <p><span className="font-medium">Telefone:</span> {order.customer_phone}</p>
              <p><span className="font-medium">Documento:</span> {order.customer_document}</p>
              <p><span className="font-medium">Tipo:</span> {order.customer_type === "individual" ? "Pessoa Física" : "Pessoa Jurídica"}</p>
            </div>
          </div>

          {order.delivery_option === "delivery" && (
            <div>
              <h3 className="font-semibold mb-2">Endereço de Entrega</h3>
              <div className="space-y-1 text-sm">
                <p>{order.delivery_address}</p>
                <p>CEP: {order.delivery_zip_code}</p>
              </div>
            </div>
          )}

          <div>
            <h3 className="font-semibold mb-2">Itens do Pedido</h3>
            <div className="space-y-2">
              {order.order_items.map((item: any) => (
                <div key={item.id} className="flex justify-between text-sm">
                  <span>{item.quantity}x {item.product_name}</span>
                  <span className="font-medium">R$ {item.total_price.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                </div>
              ))}
            </div>
          </div>

          <Separator />

          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span>Subtotal</span>
              <span>R$ {order.subtotal.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span>Frete</span>
              <span>R$ {order.shipping_fee.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
            </div>
            {order.discount_amount > 0 && (
              <div className="flex justify-between text-sm text-success">
                <span>Desconto {order.coupon_code && `(${order.coupon_code})`}</span>
                <span>- R$ {order.discount_amount.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
              </div>
            )}
            <div className="flex justify-between font-bold">
              <span>Total</span>
              <span>R$ {order.total_amount.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
            </div>
          </div>

          <div>
            <h3 className="font-semibold mb-2">Status do Pedido</h3>
            <div className="flex gap-2">
              <Button
                variant={order.status === "pending" ? "default" : "outline"}
                size="sm"
                onClick={() => handleUpdateStatus("pending")}
              >
                Pendente
              </Button>
              <Button
                variant={order.status === "converted" ? "default" : "outline"}
                size="sm"
                onClick={() => handleUpdateStatus("converted")}
              >
                Convertido
              </Button>
              <Button
                variant={order.status === "cancelled" ? "destructive" : "outline"}
                size="sm"
                onClick={() => handleUpdateStatus("cancelled")}
              >
                Cancelado
              </Button>
            </div>
          </div>

          <Separator />

          <div className="flex items-center justify-between">
            <div className="text-xs text-muted-foreground">
              Criado em {format(new Date(order.created_at), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR })}
            </div>
            <Button
              variant="destructive"
              size="sm"
              onClick={() => {
                onDelete(order.id);
                onOpenChange(false);
              }}
              className="gap-2"
            >
              <Trash2 className="h-4 w-4" />
              Excluir Pedido
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};