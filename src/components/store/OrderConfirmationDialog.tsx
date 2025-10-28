import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { CheckCircle, MessageCircle } from "lucide-react";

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
  
  const handleWhatsAppConfirm = () => {
    if (!storeWhatsapp) return;
    
    const phoneNumber = storeWhatsapp.replace(/\D/g, '');
    
    const itemsList = orderData.items
      .map((item: any, index: number) => 
        `${index + 1}. ${item.product.name} - ${item.quantity}x R$ ${item.product.current_price.toFixed(2)}`
      )
      .join('\n');
    
    const message = `🛍️ *Novo Pedido - ${storeName || 'Loja'}*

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

    const encodedMessage = encodeURIComponent(message);
    const whatsappUrl = `https://wa.me/${phoneNumber}?text=${encodedMessage}`;
    
    window.open(whatsappUrl, '_blank');
    onOpenChange(false);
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
          >
            <MessageCircle className="w-5 h-5" />
            Confirmar Pedido no WhatsApp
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
