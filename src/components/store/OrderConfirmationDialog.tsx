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
      .map((item: any, index: number) => 
        `${index + 1}. ${item.product.name} - ${item.quantity}x R$ ${item.product.current_price.toFixed(2)}`
      )
      .join('\n');
    
    return `🛍️ *Novo Pedido - ${storeName || 'Loja'}*

👤 *Dados do Cliente:*
Nome: ${orderData.customer_name}
Telefone: ${orderData.customer_phone}
${orderData.customer_type === 'individual' ? 'CPF' : 'CNPJ'}: ${orderData.customer_document}

📦 *Produtos:*
${itemsList}

🚚 *Entrega:*
${orderData.delivery_option === 'delivery' 
  ? `Entrega no endereço\nCEP: ${orderData.delivery_zip_code}\nEndereço: ${orderData.delivery_address}` 
  : 'Retirar na loja'}

💰 *Valores:*
Subtotal: R$ ${orderData.subtotal.toFixed(2)}
Frete: R$ ${orderData.shipping_fee.toFixed(2)}
${orderData.discount_amount > 0 ? `Desconto: R$ ${orderData.discount_amount.toFixed(2)}\n` : ''}*Total: R$ ${orderData.total_amount.toFixed(2)}*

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

  if (!storeWhatsapp) return null;

  const phoneNumber = normalizePhoneBR(storeWhatsapp);
  const message = generateMessage();
  const whatsappUrl = `https://wa.me/${phoneNumber}?text=${encodeURIComponent(message)}`;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader className="text-center space-y-4">
          <div className="mx-auto w-16 h-16 bg-secondary/10 rounded-full flex items-center justify-center">
            <CheckCircle className="w-10 h-10 text-secondary" />
          </div>
          <DialogTitle className="text-2xl">Pedido Enviado!</DialogTitle>
          <DialogDescription className="text-base">
            Seu pedido foi registrado com sucesso. Agora você precisa confirmar os detalhes diretamente com a loja pelo WhatsApp.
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
              className="w-full gap-2 h-12 text-base"
              size="lg"
            >
              <MessageCircle className="w-5 h-5" />
              Confirmar Pedido no WhatsApp
            </Button>
          </a>

          <div className="grid grid-cols-2 gap-2">
            <Button 
              variant="outline"
              onClick={handleCopyMessage}
              className="gap-2"
              disabled={!orderData}
            >
              <Copy className="w-4 h-4" />
              Copiar Mensagem
            </Button>

            <Button 
              variant="outline"
              onClick={handleCopyLink}
              className="gap-2"
            >
              <Copy className="w-4 h-4" />
              Copiar Link
            </Button>
          </div>
          
          <Button 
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
