import { MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";

const WhatsAppButton = () => {
  return (
    <Button
      className="fixed bottom-6 right-6 z-50 w-14 h-14 rounded-full bg-secondary hover:bg-secondary/90 shadow-lg hover:shadow-xl transition-all"
      size="icon"
    >
      <MessageCircle className="w-6 h-6" />
      <span className="sr-only">Precisa de ajuda?</span>
    </Button>
  );
};

export default WhatsAppButton;
