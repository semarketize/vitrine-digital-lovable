import { MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { openWhatsApp, normalizePhoneBR } from "@/lib/whatsapp";
interface WhatsAppButtonProps {
  storeWhatsapp?: string;
  storeName?: string;
}

const WhatsAppButton = ({ storeWhatsapp, storeName }: WhatsAppButtonProps) => {
  // Phone normalization handled by whatsapp util

  const handleClick = async () => {
    if (!storeWhatsapp) {
      toast.error("WhatsApp não disponível");
      return;
    }

    try {
      const phoneNumber = normalizePhoneBR(storeWhatsapp);
      const message = `Olá ${storeName || 'loja'}! Gostaria de mais informações.`;
      const result = await openWhatsApp({ phone: phoneNumber, text: message });
      
      if (result.status === 'opened' || result.status === 'navigated') {
        toast.success("Abrindo WhatsApp...");
      } else {
        toast.error("Não foi possível abrir. Você pode copiar o link manualmente na página de checkout.");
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
