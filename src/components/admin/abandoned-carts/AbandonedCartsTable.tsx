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
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Phone, MessageCircle, Trash2, ShoppingCart, Clock, Info, Mail, User, Package } from "lucide-react";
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
import { Separator } from "@/components/ui/separator";

interface CartItem {
  id: string;
  name: string;
  quantity: number;
  price: number;
  variant?: {
    name?: string;
    sku?: string;
    attributes?: Record<string, string>;
  };
  image?: string;
}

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
  const [detailsCart, setDetailsCart] = useState<AbandonedCart | null>(null);
  const isMobile = useIsMobile();

  const handleWhatsApp = (cart: AbandonedCart) => {
    if (!cart.customer_phone) {
      toast.error("Este carrinho não tem telefone de contato");
      return;
    }
    
    const phone = cart.customer_phone.replace(/\D/g, "");
    const cartItems = parseCartItems(cart.cart_items);
    const itemsList = cartItems.map(item => `• ${item.quantity}x ${item.name}`).join("\n");
    
    const message = encodeURIComponent(
      `Olá${cart.customer_name ? ` ${cart.customer_name}` : ""}! 👋\n\nVi que você deixou alguns itens no carrinho:\n\n${itemsList}\n\n💰 Total: ${formatCurrency(cart.cart_total)}\n\nPosso ajudar a finalizar sua compra?`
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

  const parseCartItems = (items: unknown): CartItem[] => {
    if (!Array.isArray(items)) return [];
    return items.map((item: any) => ({
      id: item.id || "",
      name: item.name || "Produto",
      quantity: item.quantity || 1,
      price: item.price || 0,
      variant: item.variant,
      image: item.image,
    }));
  };

  const getStepLabel = (step: string) => {
    const steps: Record<string, { label: string; variant: "default" | "secondary" | "outline" }> = {
      cart_open: { label: "Visualizou", variant: "outline" },
      form_started: { label: "Iniciou dados", variant: "secondary" },
      form_partial: { label: "Dados parciais", variant: "default" },
    };
    return steps[step] || { label: step, variant: "outline" };
  };

  const formatVariantAttributes = (variant?: CartItem["variant"]) => {
    if (!variant?.attributes) return null;
    return Object.entries(variant.attributes)
      .map(([key, value]) => `${key}: ${value}`)
      .join(" • ");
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

  const CartDetailsDialog = () => {
    if (!detailsCart) return null;
    
    const cartItems = parseCartItems(detailsCart.cart_items);
    const stepConfig = getStepLabel(detailsCart.checkout_step || "cart_open");

    return (
      <Dialog open={!!detailsCart} onOpenChange={(open) => !open && setDetailsCart(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <ShoppingCart className="w-5 h-5" />
              Detalhes do Carrinho Abandonado
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4">
            {/* Customer Info */}
            <div className="space-y-2">
              <h4 className="text-sm font-medium text-muted-foreground">Dados do Cliente</h4>
              <div className="bg-muted/50 rounded-lg p-3 space-y-2">
                <div className="flex items-center gap-2">
                  <User className="w-4 h-4 text-muted-foreground" />
                  <span className="font-medium">{detailsCart.customer_name || "Não informado"}</span>
                </div>
                {detailsCart.customer_phone && (
                  <div className="flex items-center gap-2">
                    <Phone className="w-4 h-4 text-muted-foreground" />
                    <span>{detailsCart.customer_phone}</span>
                  </div>
                )}
                {detailsCart.customer_email && (
                  <div className="flex items-center gap-2">
                    <Mail className="w-4 h-4 text-muted-foreground" />
                    <span>{detailsCart.customer_email}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Status */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Clock className="w-4 h-4" />
                {detailsCart.created_at 
                  ? format(new Date(detailsCart.created_at), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR })
                  : "-"}
              </div>
              <Badge variant={stepConfig.variant}>{stepConfig.label}</Badge>
            </div>

            <Separator />

            {/* Cart Items */}
            <div className="space-y-2">
              <h4 className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                <Package className="w-4 h-4" />
                Itens do Carrinho ({cartItems.length})
              </h4>
              <div className="space-y-2 max-h-60 overflow-y-auto">
                {cartItems.map((item, idx) => (
                  <div key={idx} className="flex gap-3 p-2 bg-muted/30 rounded-lg">
                    {item.image && (
                      <img 
                        src={item.image} 
                        alt={item.name}
                        className="w-12 h-12 object-cover rounded"
                      />
                    )}
                    <div className="flex-1 min-w-0">
                      <div className="font-medium text-sm truncate">{item.name}</div>
                      {item.variant?.name && (
                        <div className="text-xs text-muted-foreground">{item.variant.name}</div>
                      )}
                      {formatVariantAttributes(item.variant) && (
                        <div className="text-xs text-muted-foreground">
                          {formatVariantAttributes(item.variant)}
                        </div>
                      )}
                      {item.variant?.sku && (
                        <div className="text-xs text-muted-foreground">SKU: {item.variant.sku}</div>
                      )}
                      <div className="flex justify-between items-center mt-1">
                        <span className="text-xs text-muted-foreground">Qtd: {item.quantity}</span>
                        <span className="text-sm font-medium">{formatCurrency(item.price * item.quantity)}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <Separator />

            {/* Total */}
            <div className="flex justify-between items-center text-lg font-semibold">
              <span>Total</span>
              <span className="text-primary">{formatCurrency(detailsCart.cart_total)}</span>
            </div>

            {/* Actions */}
            <div className="flex gap-2">
              {detailsCart.customer_phone && (
                <Button 
                  className="flex-1" 
                  onClick={() => {
                    handleWhatsApp(detailsCart);
                    setDetailsCart(null);
                  }}
                >
                  <MessageCircle className="w-4 h-4 mr-2" />
                  Recuperar via WhatsApp
                </Button>
              )}
              <Button 
                variant="outline" 
                onClick={() => setDetailsCart(null)}
              >
                Fechar
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    );
  };

  if (isMobile) {
    return (
      <>
        <div className="space-y-3">
          {carts.map((cart) => {
            const stepConfig = getStepLabel(cart.checkout_step || "cart_open");
            const cartItems = parseCartItems(cart.cart_items);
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
                  <div className="font-semibold text-primary">
                    {formatCurrency(cart.cart_total)}
                  </div>
                  <div className="flex gap-2">
                    <Button size="sm" variant="outline" onClick={() => setDetailsCart(cart)}>
                      <Info className="w-4 h-4" />
                    </Button>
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

        <CartDetailsDialog />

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
              const cartItems = parseCartItems(cart.cart_items);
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
                  <TableCell className="font-semibold text-primary">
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
                      <Button 
                        size="sm" 
                        variant="ghost" 
                        onClick={() => setDetailsCart(cart)} 
                        title="Ver detalhes"
                      >
                        <Info className="w-4 h-4" />
                      </Button>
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

      <CartDetailsDialog />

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
