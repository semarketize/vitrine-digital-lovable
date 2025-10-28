import { MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

interface WhatsAppButtonProps {
  storeWhatsapp?: string;
  storeName?: string;
}

const WhatsAppButton = ({ storeWhatsapp, storeName }: WhatsAppButtonProps) => {
  const formatPhoneNumber = (phone: string) => {
    let cleaned = phone.replace(/\D/g, '');
    if (!cleaned.startsWith('55')) {
      cleaned = '55' + cleaned;
    }
    return cleaned;
  };

  const handleClick = () => {
    if (!storeWhatsapp) {
      toast.error("WhatsApp não disponível");
      return;
    }

    try {
      const phoneNumber = formatPhoneNumber(storeWhatsapp);
      const message = `Olá ${storeName || 'loja'}! Gostaria de mais informações.`;
      const encodedMessage = encodeURIComponent(message);
      const whatsappUrl = `https://wa.me/${phoneNumber}?text=${encodedMessage}`;
      
      const newWindow = window.open(whatsappUrl, '_blank');
      
      if (!newWindow) {
        toast.error("Não foi possível abrir o WhatsApp");
      }
    } catch (error) {
      toast.error("Erro ao abrir WhatsApp");
      console.error(error);
    }
  };

  if (!storeWhatsapp) return null;

  return (
    <Button
      onClick={handleClick}
      className="fixed bottom-6 right-6 z-50 w-14 h-14 rounded-full bg-secondary hover:bg-secondary/90 shadow-lg hover:shadow-xl transition-all"
      size="icon"
      aria-label="Falar no WhatsApp"
    >
      <MessageCircle className="w-6 h-6" />
    </Button>
  );
};

export default WhatsAppButton;
