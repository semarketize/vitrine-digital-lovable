import { MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { normalizePhoneBR } from "@/lib/whatsapp";

interface WhatsAppButtonProps {
  storeWhatsapp?: string;
  storeName?: string;
}

const WhatsAppButton = ({ storeWhatsapp, storeName }: WhatsAppButtonProps) => {
  if (!storeWhatsapp) return null;

  const phoneNumber = normalizePhoneBR(storeWhatsapp);
  const message = `Olá ${storeName || 'loja'}! Gostaria de mais informações.`;
  const whatsappUrl = `https://wa.me/${phoneNumber}?text=${encodeURIComponent(message)}`;

  return (
    <a
      href={whatsappUrl}
      target="_blank"
      rel="noopener noreferrer"
      className="fixed bottom-6 right-6 z-50"
      aria-label="Falar no WhatsApp"
    >
      <Button
        className="w-14 h-14 rounded-full bg-secondary hover:bg-secondary/90 shadow-lg hover:shadow-xl transition-all animate-pulse hover:animate-none"
        size="icon"
      >
        <MessageCircle className="w-6 h-6" />
      </Button>
    </a>
  );
};

export default WhatsAppButton;
