import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { CheckCircle, MessageCircle, Copy } from "lucide-react";
import { toast } from "sonner";
import { openWhatsApp, normalizePhoneBR, buildWhatsAppUrl } from "@/lib/whatsapp";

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
  
  // Phone normalization handled by whatsapp util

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
  
  const handleWhatsAppConfirm = async () => {
    if (!storeWhatsapp) {
      toast.error("Número do WhatsApp não configurado pela loja");
      return;
    }

    try {
      const phoneNumber = normalizePhoneBR(storeWhatsapp);
      const message = generateMessage();
      const status = await openWhatsApp({ phone: phoneNumber, text: message });

      if (status === "opened" || status === "navigated") {
        toast.success("Abrindo WhatsApp...");
        onOpenChange(false);
      } else {
        toast.error("Não foi possível abrir o WhatsApp. Copie o link manualmente.");
      }
    } catch (error) {
      toast.error("Erro ao abrir WhatsApp");
      console.error(error);
    }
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
    const { url } = buildWhatsAppUrl(phoneNumber, message);
    navigator.clipboard.writeText(url);
    toast.success("Link do WhatsApp copiado!");
  };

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
          <Button 
            onClick={handleWhatsAppConfirm}
            className="w-full gap-2 h-12 text-base"
            size="lg"
            disabled={!storeWhatsapp}
          >
            <MessageCircle className="w-5 h-5" />
            Confirmar Pedido no WhatsApp
          </Button>

          <Button 
            variant="outline"
            onClick={handleCopyMessage}
            className="w-full gap-2"
            disabled={!orderData}
          >
            <Copy className="w-4 h-4" />
            Copiar Mensagem
          </Button>

          <Button 
            variant="outline"
            onClick={handleCopyLink}
            className="w-full gap-2"
            disabled={!storeWhatsapp}
          >
            <Copy className="w-4 h-4" />
            Copiar Link
          </Button>
          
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
