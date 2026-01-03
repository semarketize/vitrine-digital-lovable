import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { CheckCircle, Info, Truck, Store as StoreIcon, Copy } from "lucide-react";
import { motion } from "framer-motion";
import { formatOrderMessage, generateWhatsAppURL, OrderItemForWhatsApp } from "@/lib/whatsapp";
import { useCustomerAuth } from "@/hooks/useCustomerAuth";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";

interface OrderSuccessModalProps {
  open: boolean;
  onClose: () => void;
  orderData: any;
  store: any;
}

export const OrderSuccessModal = ({
  open,
  onClose,
  orderData,
  store,
}: OrderSuccessModalProps) => {
  const { isAuthenticated } = useCustomerAuth();
  const navigate = useNavigate();

  if (!orderData) return null;

  // Build order items with variant info for WhatsApp message
  const orderItemsForWhatsApp: OrderItemForWhatsApp[] = (orderData.items || []).map((item: any) => ({
    product_name: item.product_name,
    variant_name: item.variant_name || undefined,
    variant_attributes: item.variant_attributes || undefined,
    quantity: item.quantity,
    unit_price: item.unit_price,
    total_price: item.total_price,
  }));

  // Format complete WhatsApp message
  const whatsappMessage = formatOrderMessage({
    order_number: orderData.order_number,
    customer_name: orderData.customer_name,
    customer_phone: orderData.customer_phone,
    delivery_option: orderData.delivery_option,
    delivery_address: orderData.delivery_address,
    subtotal: orderData.subtotal,
    shipping_fee: orderData.shipping_fee,
    discount_amount: orderData.discount_amount || 0,
    total_amount: orderData.total_amount,
    order_items: orderItemsForWhatsApp,
  }, store?.name || "Loja");

  // Validate store WhatsApp before generating URL
  const storeWhatsapp = store?.whatsapp?.trim();
  const whatsappUrl = storeWhatsapp ? generateWhatsAppURL(storeWhatsapp, whatsappMessage) : null;

  const handleCopyOrderDetails = () => {
    navigator.clipboard.writeText(whatsappMessage);
    toast.success("Detalhes do pedido copiados!");
  };

  const handleCreateAccount = () => {
    const searchParams = new URLSearchParams({
      name: orderData.customer_name || "",
      email: orderData.customer_email || "",
      phone: orderData.customer_phone || "",
      order_id: orderData.id || "",
    });
    navigate(`/cliente/auth?${searchParams.toString()}`);
    onClose();
  };

  const formatCurrency = (value: number) => 
    value.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-[95%] sm:max-w-lg max-h-[90vh] overflow-y-auto bg-card border-border rounded-xl">
        <DialogHeader className="space-y-2">
          <div className="flex flex-col items-center text-center space-y-2">
            {/* Success icon */}
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: "spring", duration: 0.5 }}
              className="w-16 h-16 bg-gradient-to-br from-green-400 to-emerald-500 rounded-full flex items-center justify-center shadow-lg"
            >
              <CheckCircle className="w-9 h-9 text-white" />
            </motion.div>

            <DialogTitle className="text-xl md:text-2xl font-bold">
              Pedido Enviado!
            </DialogTitle>

            <DialogDescription className="text-muted-foreground text-sm">
              Seu pedido #{orderData.order_number} foi registrado
            </DialogDescription>
          </div>
        </DialogHeader>

        {/* Account creation prompt */}
        {!isAuthenticated && (
          <Alert className="bg-blue-50 border-blue-200 dark:bg-blue-950/30 dark:border-blue-800">
            <Info className="h-4 w-4 text-blue-600 dark:text-blue-400" />
            <AlertDescription className="text-sm">
              <p className="font-semibold text-blue-900 dark:text-blue-100 mb-2">
                💡 Quer acompanhar seu pedido?
              </p>
              <p className="text-blue-700 dark:text-blue-300 mb-3 text-xs sm:text-sm">
                Crie uma conta agora (rápido e grátis). Seus dados já estão preenchidos.
              </p>
              <Button
                size="sm"
                onClick={handleCreateAccount}
                className="bg-blue-600 hover:bg-blue-700"
              >
                Criar uma conta agora
              </Button>
            </AlertDescription>
          </Alert>
        )}

        {/* Order summary */}
        <div className="space-y-3 py-2">
          <Separator />

          {/* Delivery info */}
          <div className="flex items-start gap-2 p-2 bg-muted/50 rounded-lg">
            {orderData.delivery_option === 'delivery' ? (
              <>
                <Truck className="h-4 w-4 text-muted-foreground mt-0.5 flex-shrink-0" />
                <div className="text-xs">
                  <p className="font-medium">Entrega</p>
                  <p className="text-muted-foreground line-clamp-2">{orderData.delivery_address}</p>
                </div>
              </>
            ) : (
              <>
                <StoreIcon className="h-4 w-4 text-muted-foreground mt-0.5 flex-shrink-0" />
                <div className="text-xs">
                  <p className="font-medium">Retirada na loja</p>
                </div>
              </>
            )}
          </div>

          <div className="space-y-2">
            <h4 className="font-semibold text-sm">Resumo do Pedido</h4>

            <div className="bg-muted/30 rounded-lg p-3 space-y-2">
              {orderData.items?.map((item: any, index: number) => (
                <div key={`${item.product_id}-${index}`} className="space-y-0.5">
                  <div className="flex justify-between text-xs gap-2">
                    <span className="text-foreground font-medium flex-1 min-w-0">
                      {item.quantity}x {item.product_name}
                    </span>
                    <span className="font-semibold flex-shrink-0">
                      R$ {formatCurrency(item.total_price)}
                    </span>
                  </div>
                  {/* Variant info */}
                  {(item.variant_attributes || item.variant_name) && (
                    <p className="text-[10px] text-muted-foreground pl-4">
                      ↳ {item.variant_attributes || item.variant_name}
                    </p>
                  )}
                </div>
              ))}

              <Separator className="my-2" />

              {/* Subtotal */}
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>Subtotal</span>
                <span>R$ {formatCurrency(orderData.subtotal)}</span>
              </div>

              {/* Shipping */}
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>Frete</span>
                <span>
                  {orderData.shipping_fee === null 
                    ? 'A combinar' 
                    : `R$ ${formatCurrency(orderData.shipping_fee)}`}
                </span>
              </div>

              {/* Discount */}
              {orderData.discount_amount > 0 && (
                <div className="flex justify-between text-xs text-red-500">
                  <span>Desconto</span>
                  <span>-R$ {formatCurrency(orderData.discount_amount)}</span>
                </div>
              )}

              <Separator className="my-2" />

              {/* Total */}
              <div className="flex justify-between text-sm font-bold">
                <span>Total</span>
                <span className="text-green-600">
                  R$ {formatCurrency(orderData.total_amount)}
                </span>
              </div>
            </div>
          </div>
        </div>

        <DialogFooter className="flex flex-col-reverse sm:flex-row gap-2 pt-3 mt-2">
          <Button
            variant="outline"
            onClick={onClose}
            className="w-full sm:flex-1"
          >
            Voltar ao Catálogo
          </Button>

          {whatsappUrl ? (
            <Button
              asChild
              className="w-full sm:flex-1 bg-green-600 hover:bg-green-700"
            >
              <a href={whatsappUrl} target="_blank" rel="noopener noreferrer">
                <svg
                  className="w-4 h-4 mr-2"
                  fill="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z" />
                </svg>
                Confirmar Pedido no WhatsApp
              </a>
            </Button>
          ) : (
            <Button
              onClick={handleCopyOrderDetails}
              className="w-full sm:flex-1 bg-blue-600 hover:bg-blue-700"
            >
              <Copy className="w-4 h-4 mr-2" />
              Copiar Detalhes do Pedido
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
