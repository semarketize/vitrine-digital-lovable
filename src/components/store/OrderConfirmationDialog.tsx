import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { CheckCircle, MessageCircle, Copy } from "lucide-react";
import { toast } from "sonner";
import { normalizePhoneBR } from "@/lib/whatsapp";

interface OrderConfirmationDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  orderData: any;
  storeWhatsapp?: string;
  storeName?: string;
}

export const OrderConfirmationDialog = ({ 
  open, 
  onOpenChange, 
  orderData, 
  storeWhatsapp,
  storeName 
}: OrderConfirmationDialogProps) => {
  
  const generateMessage = () => {
    if (!orderData) return '';
    
    const itemsList = orderData.items
      .map((item: any, index: number) => {
        // Use unit_price que já inclui ajuste de variantes, com fallback para product.current_price
        const price = item.unit_price || item.product?.current_price || 0;
        const productName = item.product_name || item.product?.name || 'Produto';
        const variantInfo = item.variant_name ? ` (${item.variant_name})` : '';
        
        return `${index + 1}. ${productName}${variantInfo} - ${item.quantity}x R$ ${price.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
      })
      .join('\n');
    
    return `🛍️ *Novo Pedido - ${storeName || 'Loja'}*

👤 *Dados do Cliente:*
Nome: ${orderData.customer_name}
Telefone: ${orderData.customer_phone}${orderData.customer_document ? `\n${orderData.customer_type === 'individual' ? 'CPF' : 'CNPJ'}: ${orderData.customer_document}` : ''}

📦 *Produtos:*
${itemsList}

🚚 *Entrega:*
${orderData.delivery_option === 'delivery' 
  ? `Entrega no endereço\nCEP: ${orderData.delivery_zip_code}\nEndereço: ${orderData.delivery_address}` 
  : 'Retirar na loja'}

💰 *Valores:*
Subtotal: R$ ${orderData.subtotal.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
Frete: R$ ${orderData.shipping_fee.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
${orderData.discount_amount > 0 ? `Desconto: R$ ${orderData.discount_amount.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}\n` : ''}*Total: R$ ${orderData.total_amount.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}*

Aguardo confirmação! 😊`;
  };

  const handleCopyMessage = () => {
    const message = generateMessage();
    navigator.clipboard.writeText(message);
    toast.success("Mensagem copiada! Cole no WhatsApp.");
  };

  const handleCopyLink = () => {
    if (!storeWhatsapp) return;
    const phoneNumber = normalizePhoneBR(storeWhatsapp);
    const message = generateMessage();
    const url = `https://wa.me/${phoneNumber}?text=${encodeURIComponent(message)}`;
    navigator.clipboard.writeText(url);
    toast.success("Link do WhatsApp copiado!");
  };

  // Validate store WhatsApp - must have minimum length
  const phoneNumber = storeWhatsapp ? normalizePhoneBR(storeWhatsapp) : "";
  const hasValidWhatsApp = phoneNumber && phoneNumber.length >= 10;
  
  if (!hasValidWhatsApp) return null;

  const message = generateMessage();
  const whatsappUrl = `https://wa.me/${phoneNumber}?text=${encodeURIComponent(message)}`;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader className="text-center space-y-4">
          <div className="mx-auto w-20 h-20 bg-gradient-to-br from-green-400 to-emerald-500 rounded-full flex items-center justify-center shadow-2xl animate-bounce-slow">
            <CheckCircle className="w-12 h-12 text-white" />
          </div>
          <DialogTitle className="text-3xl font-bold bg-gradient-to-r from-green-600 to-emerald-600 bg-clip-text text-transparent">
            🎉 Pedido Enviado com Sucesso!
          </DialogTitle>
          <DialogDescription className="text-base text-slate-600 leading-relaxed">
            Obrigado pela sua compra! Agora você precisa confirmar os detalhes diretamente com a loja pelo WhatsApp para finalizar seu pedido.
          </DialogDescription>
        </DialogHeader>
        
        <div className="space-y-3 py-4">
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full"
            onClick={() => onOpenChange(false)}
          >
            <Button 
              className="w-full gap-3 h-16 text-lg font-bold bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 shadow-xl hover:shadow-2xl transition-all duration-300 rounded-xl"
              size="lg"
            >
              <MessageCircle className="w-6 h-6" />
              Confirmar Pedido no WhatsApp
            </Button>
          </a>

          <div className="grid grid-cols-2 gap-2">
            <Button 
              type="button"
              variant="outline"
              onClick={handleCopyMessage}
              className="gap-2"
              disabled={!orderData}
            >
              <Copy className="w-4 h-4" />
              Copiar Mensagem
            </Button>

            <Button 
              type="button"
              variant="outline"
              onClick={handleCopyLink}
              className="gap-2"
            >
              <Copy className="w-4 h-4" />
              Copiar Link
            </Button>
          </div>
          
          <Button 
            type="button"
            variant="ghost" 
            onClick={() => onOpenChange(false)}
            className="w-full"
          >
            Fechar
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
