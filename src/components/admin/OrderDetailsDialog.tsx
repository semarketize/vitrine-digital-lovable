import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Trash2, StickyNote, Save, ShoppingBag, User, MapPin, Package, MessageCircle, Printer } from "lucide-react";
import { normalizePhoneBR } from "@/lib/whatsapp";
import { useState, useEffect } from "react";
import { OrderPrintReceipt } from "./OrderPrintReceipt";

interface OrderDetailsDialogProps {
  orderId: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onRefetch: () => void;
  onDelete: (orderId: string) => void;
}

export const OrderDetailsDialog = ({ orderId, open, onOpenChange, onRefetch, onDelete }: OrderDetailsDialogProps) => {
  const queryClient = useQueryClient();
  const [internalNotes, setInternalNotes] = useState("");
  const [isSavingNotes, setIsSavingNotes] = useState(false);
  const [printOpen, setPrintOpen] = useState(false);

  const { data: order } = useQuery({
    queryKey: ["order", orderId],
    enabled: !!orderId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("orders")
        .select("*, order_items(*)")
        .eq("id", orderId!)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  useEffect(() => {
    if (order?.internal_notes) {
      setInternalNotes(order.internal_notes);
    } else {
      setInternalNotes("");
    }
  }, [order?.internal_notes]);

  const handleSaveNotes = async () => {
    if (!orderId) return;
    setIsSavingNotes(true);

    const { error } = await supabase
      .from("orders")
      .update({ internal_notes: internalNotes || null })
      .eq("id", orderId);

    setIsSavingNotes(false);

    if (error) {
      toast.error("Erro ao salvar observação");
      return;
    }

    toast.success("Observação salva com sucesso");
    queryClient.invalidateQueries({ queryKey: ["order", orderId] });
  };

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
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-primary/10 text-primary">
              <ShoppingBag className="h-5 w-5" />
            </div>
            <DialogTitle>Detalhes do Pedido #{order.order_number}</DialogTitle>
          </div>
          <DialogDescription className="sr-only">
            Detalhes completos do pedido
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          <div className="p-4 rounded-lg border bg-muted/30">
            <div className="flex items-center gap-2 mb-3">
              <div className="p-1.5 rounded-lg bg-blue-500/10 text-blue-600">
                <User className="h-4 w-4" />
              </div>
              <h3 className="font-semibold">Informações do Cliente</h3>
            </div>
            <div className="space-y-1 text-sm">
              <p><span className="font-medium">Nome:</span> {order.customer_name}</p>
              <p><span className="font-medium">Telefone:</span> {order.customer_phone}</p>
              <p><span className="font-medium">Documento:</span> {order.customer_document}</p>
              <p><span className="font-medium">Tipo:</span> {order.customer_type === "individual" ? "Pessoa Física" : "Pessoa Jurídica"}</p>
            </div>
            <div className="flex gap-2 mt-2">
              {order.customer_phone && (
                <Button
                  variant="outline"
                  size="sm"
                  className="gap-2 text-green-600 border-green-200 hover:bg-green-50 hover:text-green-700"
                  onClick={() => {
                    const phone = normalizePhoneBR(order.customer_phone);
                    if (!phone) return;
                    const message = encodeURIComponent(
                      `Olá ${order.customer_name}! 👋\n\nReferente ao pedido #${order.order_number}.\n\nComo posso ajudar?`
                    );
                    window.open(`https://wa.me/${phone}?text=${message}`, "_blank");
                  }}
                >
                  <MessageCircle className="h-4 w-4" />
                  Enviar WhatsApp
                </Button>
              )}
              <Button
                variant="outline"
                size="sm"
                className="gap-2"
                onClick={() => setPrintOpen(true)}
              >
                <Printer className="h-4 w-4" />
                Imprimir
              </Button>
            </div>
          </div>

          {order.delivery_option === "delivery" && (
            <div className="p-4 rounded-lg border bg-muted/30">
              <div className="flex items-center gap-2 mb-3">
                <div className="p-1.5 rounded-lg bg-green-500/10 text-green-600">
                  <MapPin className="h-4 w-4" />
                </div>
                <h3 className="font-semibold">Endereço de Entrega</h3>
              </div>
              <div className="space-y-1 text-sm">
                <p>{order.delivery_address}</p>
                <p>CEP: {order.delivery_zip_code}</p>
              </div>
            </div>
          )}

          <div className="p-4 rounded-lg border bg-muted/30">
            <div className="flex items-center gap-2 mb-3">
              <div className="p-1.5 rounded-lg bg-purple-500/10 text-purple-600">
                <Package className="h-4 w-4" />
              </div>
              <h3 className="font-semibold">Itens do Pedido</h3>
            </div>
            <div className="space-y-2">
              {order.order_items.map((item: any) => (
                <div key={item.id} className="flex justify-between text-sm p-2 rounded-lg hover:bg-muted/50 transition-colors">
                  <div className="flex-1 min-w-0">
                    <span>{item.quantity}x {item.product_name}</span>
                    {item.variant_name && (
                      <div className="text-xs text-muted-foreground mt-0.5">
                        {item.variant_name}
                      </div>
                    )}
                  </div>
                  <span className="font-medium flex-shrink-0 ml-2">R$ {item.total_price.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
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
                className="shadow-sm hover:shadow-md transition-all"
              >
                Pendente
              </Button>
              <Button
                variant={order.status === "converted" ? "default" : "outline"}
                size="sm"
                onClick={() => handleUpdateStatus("converted")}
                className="shadow-sm hover:shadow-md transition-all"
              >
                Convertido
              </Button>
              <Button
                variant={order.status === "cancelled" ? "destructive" : "outline"}
                size="sm"
                onClick={() => handleUpdateStatus("cancelled")}
                className="shadow-sm hover:shadow-md transition-all"
              >
                Cancelado
              </Button>
            </div>
          </div>

          <Separator />

          <div>
            <h3 className="font-semibold mb-2 flex items-center gap-2">
              <StickyNote className="h-4 w-4" />
              Observações Internas
            </h3>
            <div className="space-y-2">
              <Textarea
                placeholder="Adicione observações internas sobre este pedido..."
                value={internalNotes}
                onChange={(e) => setInternalNotes(e.target.value)}
                rows={3}
                className="resize-none"
              />
              <Button
                size="sm"
                onClick={handleSaveNotes}
                disabled={isSavingNotes}
                className="gap-2 shadow-sm hover:shadow-md transition-all"
              >
                <Save className="h-4 w-4" />
                {isSavingNotes ? "Salvando..." : "Salvar Observação"}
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

        <OrderPrintReceipt
          order={order}
          open={printOpen}
          onOpenChange={setPrintOpen}
        />
      </DialogContent>
    </Dialog>
  );
};