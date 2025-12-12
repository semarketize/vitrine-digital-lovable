import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Phone, MessageCircle, Trash2, ShoppingCart, Clock } from "lucide-react";
import { format, formatDistanceToNow } from "date-fns";
import { ptBR } from "date-fns/locale";
import { formatCurrency } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useIsMobile } from "@/hooks/use-mobile";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

interface AbandonedCart {
  id: string;
  customer_name: string | null;
  customer_phone: string | null;
  customer_email: string | null;
  cart_items: unknown;
  cart_total: number;
  checkout_step: string | null;
  created_at: string | null;
}

interface AbandonedCartsTableProps {
  carts: AbandonedCart[];
  storeWhatsapp: string;
  onRefetch: () => void;
}

export const AbandonedCartsTable = ({ carts, storeWhatsapp, onRefetch }: AbandonedCartsTableProps) => {
  const [deleteCartId, setDeleteCartId] = useState<string | null>(null);
  const isMobile = useIsMobile();

  const handleWhatsApp = (cart: AbandonedCart) => {
    if (!cart.customer_phone) {
      toast.error("Este carrinho não tem telefone de contato");
      return;
    }
    
    const phone = cart.customer_phone.replace(/\D/g, "");
    const message = encodeURIComponent(
      `Olá${cart.customer_name ? ` ${cart.customer_name}` : ""}! Vi que você deixou alguns itens no carrinho. Posso ajudar a finalizar sua compra?`
    );
    window.open(`https://wa.me/55${phone}?text=${message}`, "_blank");
  };

  const handleDelete = async () => {
    if (!deleteCartId) return;
    
    try {
      const { error } = await supabase
        .from("abandoned_carts")
        .delete()
        .eq("id", deleteCartId);
      
      if (error) throw error;
      
      toast.success("Carrinho removido");
      setDeleteCartId(null);
      onRefetch();
    } catch (error) {
      console.error("Error deleting cart:", error);
      toast.error("Erro ao remover carrinho");
    }
  };

  const getStepLabel = (step: string) => {
    const steps: Record<string, { label: string; variant: "default" | "secondary" | "outline" }> = {
      cart_open: { label: "Visualizou", variant: "outline" },
      form_started: { label: "Iniciou dados", variant: "secondary" },
      form_partial: { label: "Dados parciais", variant: "default" },
    };
    return steps[step] || { label: step, variant: "outline" };
  };

  if (carts.length === 0) {
    return (
      <Card className="p-8 text-center">
        <ShoppingCart className="w-12 h-12 mx-auto text-muted-foreground mb-3" />
        <h3 className="font-medium mb-1">Nenhum carrinho abandonado</h3>
        <p className="text-sm text-muted-foreground">
          Quando clientes abandonarem carrinhos com dados de contato, eles aparecerão aqui.
        </p>
      </Card>
    );
  }

  if (isMobile) {
    return (
      <>
        <div className="space-y-3">
          {carts.map((cart) => {
            const stepConfig = getStepLabel(cart.checkout_step || "cart_open");
            const cartItems = Array.isArray(cart.cart_items) ? cart.cart_items : [];
            const itemCount = cartItems.length;
            
            return (
              <Card key={cart.id} className="p-4">
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <div className="font-medium">
                      {cart.customer_name || "Cliente anônimo"}
                    </div>
                    {cart.customer_phone && (
                      <div className="text-sm text-muted-foreground flex items-center gap-1">
                        <Phone className="w-3 h-3" />
                        {cart.customer_phone}
                      </div>
                    )}
                  </div>
                  <Badge variant={stepConfig.variant}>{stepConfig.label}</Badge>
                </div>

                <div className="flex items-center gap-4 text-sm mb-3">
                  <div className="flex items-center gap-1 text-muted-foreground">
                    <ShoppingCart className="w-3 h-3" />
                    {itemCount} {itemCount === 1 ? "item" : "itens"}
                  </div>
                  <div className="flex items-center gap-1 text-muted-foreground">
                    <Clock className="w-3 h-3" />
                    {cart.created_at ? formatDistanceToNow(new Date(cart.created_at), { locale: ptBR, addSuffix: true }) : "-"}
                  </div>
                </div>

                <div className="flex items-center justify-between">
                  <div className="font-semibold text-green-600">
                    {formatCurrency(cart.cart_total)}
                  </div>
                  <div className="flex gap-2">
                    {cart.customer_phone && (
                      <Button size="sm" variant="outline" onClick={() => handleWhatsApp(cart)}>
                        <MessageCircle className="w-4 h-4" />
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant="outline"
                      className="text-destructive"
                      onClick={() => setDeleteCartId(cart.id)}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>

        <AlertDialog open={!!deleteCartId} onOpenChange={(open) => !open && setDeleteCartId(null)}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Remover carrinho?</AlertDialogTitle>
              <AlertDialogDescription>
                O carrinho será removido da lista. Esta ação não pode ser desfeita.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancelar</AlertDialogCancel>
              <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground">
                Remover
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </>
    );
  }

  return (
    <>
      <Card>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Cliente</TableHead>
              <TableHead>Contato</TableHead>
              <TableHead>Itens</TableHead>
              <TableHead>Valor</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Tempo</TableHead>
              <TableHead>Ações</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {carts.map((cart) => {
              const stepConfig = getStepLabel(cart.checkout_step || "cart_open");
              const cartItems = Array.isArray(cart.cart_items) ? cart.cart_items : [];
              const itemCount = cartItems.length;
              
              return (
                <TableRow key={cart.id}>
                  <TableCell className="font-medium">
                    {cart.customer_name || "Anônimo"}
                  </TableCell>
                  <TableCell>
                    {cart.customer_phone || cart.customer_email || "-"}
                  </TableCell>
                  <TableCell>{itemCount}</TableCell>
                  <TableCell className="font-semibold text-green-600">
                    {formatCurrency(cart.cart_total)}
                  </TableCell>
                  <TableCell>
                    <Badge variant={stepConfig.variant}>{stepConfig.label}</Badge>
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {cart.created_at ? formatDistanceToNow(new Date(cart.created_at), { locale: ptBR, addSuffix: true }) : "-"}
                  </TableCell>
                  <TableCell>
                    <div className="flex gap-1">
                      {cart.customer_phone && (
                        <Button size="sm" variant="ghost" onClick={() => handleWhatsApp(cart)} title="Enviar WhatsApp">
                          <MessageCircle className="w-4 h-4" />
                        </Button>
                      )}
                      <Button
                        size="sm"
                        variant="ghost"
                        className="text-destructive hover:text-destructive"
                        onClick={() => setDeleteCartId(cart.id)}
                        title="Remover"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </Card>

      <AlertDialog open={!!deleteCartId} onOpenChange={(open) => !open && setDeleteCartId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remover carrinho?</AlertDialogTitle>
            <AlertDialogDescription>
              O carrinho será removido da lista. Esta ação não pode ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground">
              Remover
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
};
