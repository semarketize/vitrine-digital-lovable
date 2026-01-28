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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { 
  Phone, MessageCircle, Trash2, ShoppingCart, Clock, Info, Mail, User, Package,
  MoreHorizontal, XCircle, CheckCircle, StickyNote, RefreshCw
} from "lucide-react";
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
import { CartStatusBadge } from "./CartStatusBadge";
import { MarkAsLostDialog } from "./MarkAsLostDialog";
import { AddNoteDialog } from "./AddNoteDialog";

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
  status?: string | null;
  notes?: string | null;
  contact_attempts?: number | null;
  last_contact_at?: string | null;
  lost_reason?: string | null;
  recovered_at?: string | null;
}

interface AbandonedCartsTableProps {
  carts: AbandonedCart[];
  storeWhatsapp: string;
  onRefetch: () => void;
}

export const AbandonedCartsTable = ({ carts, storeWhatsapp, onRefetch }: AbandonedCartsTableProps) => {
  const [deleteCartId, setDeleteCartId] = useState<string | null>(null);
  const [detailsCart, setDetailsCart] = useState<AbandonedCart | null>(null);
  const [lostDialogCart, setLostDialogCart] = useState<AbandonedCart | null>(null);
  const [noteDialogCart, setNoteDialogCart] = useState<AbandonedCart | null>(null);
  const isMobile = useIsMobile();

  const handleWhatsApp = async (cart: AbandonedCart) => {
    if (!cart.customer_phone) {
      toast.error("Este carrinho não tem telefone de contato");
      return;
    }
    
    // Update contact tracking
    try {
      await supabase
        .from("abandoned_carts")
        .update({
          status: cart.status === 'abandoned' || !cart.status ? 'contacted' : cart.status,
          contact_attempts: (cart.contact_attempts || 0) + 1,
          last_contact_at: new Date().toISOString(),
        })
        .eq("id", cart.id);
      
      onRefetch();
    } catch (error) {
      console.error("Error updating contact:", error);
      toast.error("Erro ao registrar contato");
    }

    const phone = cart.customer_phone.replace(/\D/g, "");
    const cartItems = parseCartItems(cart.cart_items);
    const itemsList = cartItems.map(item => `• ${item.quantity}x ${item.name}`).join("\n");
    
    const message = encodeURIComponent(
      `Olá${cart.customer_name ? ` ${cart.customer_name}` : ""}! 👋\n\nVi que você deixou alguns itens no carrinho:\n\n${itemsList}\n\n💰 Total: ${formatCurrency(cart.cart_total)}\n\nPosso ajudar a finalizar sua compra?`
    );
    window.open(`https://wa.me/55${phone}?text=${message}`, "_blank");
  };

  const handleMarkAsLost = async (reason: string) => {
    if (!lostDialogCart) return;

    try {
      const { error } = await supabase
        .from("abandoned_carts")
        .update({
          status: "lost",
          lost_reason: reason,
        })
        .eq("id", lostDialogCart.id);

      if (error) throw error;

      toast.success("Carrinho marcado como perdido");
      setLostDialogCart(null);
      onRefetch();
    } catch (error) {
      console.error("Error marking as lost:", error);
      toast.error("Erro ao marcar como perdido");
    }
  };

  const handleMarkAsRecovered = async (cart: AbandonedCart) => {
    try {
      const { error } = await supabase
        .from("abandoned_carts")
        .update({
          status: "recovered",
          recovered_at: new Date().toISOString(),
        })
        .eq("id", cart.id);

      if (error) throw error;

      toast.success("Carrinho marcado como recuperado");
      onRefetch();
    } catch (error) {
      console.error("Error marking as recovered:", error);
      toast.error("Erro ao marcar como recuperado");
    }
  };

  const handleSaveNote = async (note: string) => {
    if (!noteDialogCart) return;

    try {
      const { error } = await supabase
        .from("abandoned_carts")
        .update({ notes: note })
        .eq("id", noteDialogCart.id);

      if (error) throw error;

      toast.success("Nota salva com sucesso");
      setNoteDialogCart(null);
      onRefetch();
    } catch (error) {
      console.error("Error saving note:", error);
      toast.error("Erro ao salvar nota");
    }
  };

  const handleRevertToAbandoned = async (cart: AbandonedCart) => {
    try {
      const { error } = await supabase
        .from("abandoned_carts")
        .update({
          status: "abandoned",
          recovered_at: null,
          lost_reason: null,
        })
        .eq("id", cart.id);

      if (error) throw error;

      toast.success("Status revertido para abandonado");
      onRefetch();
    } catch (error) {
      console.error("Error reverting status:", error);
      toast.error("Erro ao reverter status");
    }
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
      id: item.product_id || item.id || "",
      name: item.product_name || item.name || "Produto",
      quantity: item.quantity || 1,
      price: item.unit_price || item.price || 0,
      variant: item.variant_id || item.variant_name || item.variant_attributes ? {
        name: item.variant_name,
        sku: item.variant_sku,
        attributes: item.variant_attributes,
      } : item.variant,
      image: item.image_url || item.image,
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

  const isActionable = (cart: AbandonedCart) => {
    return cart.status !== 'recovered' && cart.status !== 'lost' && cart.status !== 'expired';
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

  const CartActionsDropdown = ({ cart }: { cart: AbandonedCart }) => (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="sm">
          <MoreHorizontal className="w-4 h-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onClick={() => setDetailsCart(cart)}>
          <Info className="w-4 h-4 mr-2" />
          Ver detalhes
        </DropdownMenuItem>
        
        {cart.customer_phone && isActionable(cart) && (
          <DropdownMenuItem onClick={() => handleWhatsApp(cart)}>
            <MessageCircle className="w-4 h-4 mr-2" />
            Enviar WhatsApp
            {cart.contact_attempts ? (
              <span className="ml-auto text-xs text-muted-foreground">
                ({cart.contact_attempts}x)
              </span>
            ) : null}
          </DropdownMenuItem>
        )}

        <DropdownMenuItem onClick={() => setNoteDialogCart(cart)}>
          <StickyNote className="w-4 h-4 mr-2" />
          {cart.notes ? "Editar nota" : "Adicionar nota"}
        </DropdownMenuItem>

        <DropdownMenuSeparator />

        {isActionable(cart) && (
          <>
            <DropdownMenuItem onClick={() => handleMarkAsRecovered(cart)}>
              <CheckCircle className="w-4 h-4 mr-2 text-green-500" />
              Marcar como recuperado
            </DropdownMenuItem>

            <DropdownMenuItem onClick={() => setLostDialogCart(cart)}>
              <XCircle className="w-4 h-4 mr-2" />
              Marcar como perdido
            </DropdownMenuItem>
          </>
        )}

        {(cart.status === 'lost' || cart.status === 'recovered') && (
          <DropdownMenuItem onClick={() => handleRevertToAbandoned(cart)}>
            <RefreshCw className="w-4 h-4 mr-2" />
            Reverter para abandonado
          </DropdownMenuItem>
        )}

        <DropdownMenuSeparator />

        <DropdownMenuItem
          onClick={() => setDeleteCartId(cart.id)}
          className="text-destructive focus:text-destructive"
        >
          <Trash2 className="w-4 h-4 mr-2" />
          Remover
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );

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
              Detalhes do Carrinho
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4">
            {/* Status & Customer Info */}
            <div className="flex items-center justify-between">
              <CartStatusBadge 
                status={detailsCart.status} 
                recoveredAt={detailsCart.recovered_at} 
              />
              <Badge variant={stepConfig.variant}>{stepConfig.label}</Badge>
            </div>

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

            {/* Contact Tracking */}
            {(detailsCart.contact_attempts || detailsCart.last_contact_at) && (
              <div className="bg-blue-50 dark:bg-blue-950/30 rounded-lg p-3 text-sm">
                <div className="flex items-center gap-2 text-blue-600 dark:text-blue-400">
                  <MessageCircle className="w-4 h-4" />
                  <span>{detailsCart.contact_attempts || 0} tentativa(s) de contato</span>
                </div>
                {detailsCart.last_contact_at && (
                  <div className="text-xs text-muted-foreground mt-1">
                    Último contato: {format(new Date(detailsCart.last_contact_at), "dd/MM 'às' HH:mm", { locale: ptBR })}
                  </div>
                )}
              </div>
            )}

            {/* Lost Reason */}
            {detailsCart.status === 'lost' && detailsCart.lost_reason && (
              <div className="bg-muted rounded-lg p-3 text-sm">
                <div className="flex items-center gap-2 text-muted-foreground mb-1">
                  <XCircle className="w-4 h-4" />
                  <span className="font-medium">Motivo da perda</span>
                </div>
                <p>{detailsCart.lost_reason}</p>
              </div>
            )}

            {/* Notes */}
            {detailsCart.notes && (
              <div className="bg-yellow-50 dark:bg-yellow-950/30 rounded-lg p-3 text-sm">
                <div className="flex items-center gap-2 text-yellow-600 dark:text-yellow-400 mb-1">
                  <StickyNote className="w-4 h-4" />
                  <span className="font-medium">Notas</span>
                </div>
                <p>{detailsCart.notes}</p>
              </div>
            )}

            {/* Timestamp */}
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Clock className="w-4 h-4" />
              {detailsCart.created_at 
                ? format(new Date(detailsCart.created_at), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR })
                : "-"}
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
              {detailsCart.customer_phone && isActionable(detailsCart) && (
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
                  <CartStatusBadge status={cart.status} recoveredAt={cart.recovered_at} />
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
                  {cart.contact_attempts ? (
                    <div className="flex items-center gap-1 text-blue-500">
                      <MessageCircle className="w-3 h-3" />
                      {cart.contact_attempts}x
                    </div>
                  ) : null}
                </div>

                {cart.notes && (
                  <div className="text-xs text-muted-foreground bg-muted/50 rounded p-2 mb-3 truncate">
                    📝 {cart.notes}
                  </div>
                )}

                <div className="flex items-center justify-between">
                  <div className="font-semibold text-primary">
                    {formatCurrency(cart.cart_total)}
                  </div>
                  <div className="flex gap-2">
                    <Button size="sm" variant="outline" onClick={() => setDetailsCart(cart)}>
                      <Info className="w-4 h-4" />
                    </Button>
                    {cart.customer_phone && isActionable(cart) && (
                      <Button size="sm" variant="outline" onClick={() => handleWhatsApp(cart)}>
                        <MessageCircle className="w-4 h-4" />
                      </Button>
                    )}
                    <CartActionsDropdown cart={cart} />
                  </div>
                </div>
              </Card>
            );
          })}
        </div>

        <CartDetailsDialog />
        <MarkAsLostDialog
          open={!!lostDialogCart}
          onOpenChange={(open) => !open && setLostDialogCart(null)}
          onConfirm={handleMarkAsLost}
        />
        <AddNoteDialog
          open={!!noteDialogCart}
          onOpenChange={(open) => !open && setNoteDialogCart(null)}
          onConfirm={handleSaveNote}
          currentNote={noteDialogCart?.notes || ""}
        />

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
              <TableHead>Contatos</TableHead>
              <TableHead>Tempo</TableHead>
              <TableHead>Ações</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {carts.map((cart) => {
              const cartItems = parseCartItems(cart.cart_items);
              const itemCount = cartItems.length;
              
              return (
                <TableRow key={cart.id}>
                  <TableCell>
                    <div className="font-medium">
                      {cart.customer_name || "Anônimo"}
                    </div>
                    {cart.notes && (
                      <div className="text-xs text-muted-foreground truncate max-w-[150px]" title={cart.notes}>
                        📝 {cart.notes}
                      </div>
                    )}
                  </TableCell>
                  <TableCell>
                    {cart.customer_phone || cart.customer_email || "-"}
                  </TableCell>
                  <TableCell>{itemCount}</TableCell>
                  <TableCell className="font-semibold text-primary">
                    {formatCurrency(cart.cart_total)}
                  </TableCell>
                  <TableCell>
                    <CartStatusBadge status={cart.status} recoveredAt={cart.recovered_at} />
                  </TableCell>
                  <TableCell>
                    {cart.contact_attempts ? (
                      <div className="flex items-center gap-1 text-blue-500">
                        <MessageCircle className="w-3 h-3" />
                        {cart.contact_attempts}x
                      </div>
                    ) : (
                      <span className="text-muted-foreground">-</span>
                    )}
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
                      {cart.customer_phone && isActionable(cart) && (
                        <Button 
                          size="sm" 
                          variant="ghost" 
                          onClick={() => handleWhatsApp(cart)} 
                          title="Enviar WhatsApp"
                        >
                          <MessageCircle className="w-4 h-4" />
                        </Button>
                      )}
                      <CartActionsDropdown cart={cart} />
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </Card>

      <CartDetailsDialog />
      <MarkAsLostDialog
        open={!!lostDialogCart}
        onOpenChange={(open) => !open && setLostDialogCart(null)}
        onConfirm={handleMarkAsLost}
      />
      <AddNoteDialog
        open={!!noteDialogCart}
        onOpenChange={(open) => !open && setNoteDialogCart(null)}
        onConfirm={handleSaveNote}
        currentNote={noteDialogCart?.notes || ""}
      />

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
