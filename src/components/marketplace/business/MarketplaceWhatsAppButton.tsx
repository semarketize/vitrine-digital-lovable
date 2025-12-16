import { MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { generateWhatsAppURL } from "@/lib/whatsapp";
import { trackMarketplaceEvent } from "@/lib/marketplaceAnalytics";

interface MarketplaceWhatsAppButtonProps {
  whatsapp: string;
  storeName: string;
  storeId?: string;
}

export function MarketplaceWhatsAppButton({ whatsapp, storeName, storeId }: MarketplaceWhatsAppButtonProps) {
  const handleClick = () => {
    if (storeId) {
      trackMarketplaceEvent({ 
        storeId, 
        eventType: 'link_click_whatsapp',
        eventData: { source: 'floating_button' }
      });
    }
    const message = `Olá! Vi ${storeName} no Vitrine Digital e gostaria de saber mais.`;
    window.open(generateWhatsAppURL(whatsapp, message), "_blank");
  };

  return (
    <div className="fixed bottom-20 left-0 right-0 px-4 z-40">
      <div className="container max-w-[1440px] mx-auto">
        <Button
          onClick={handleClick}
          size="lg"
          className="w-full bg-green-500 hover:bg-green-600 text-white shadow-lg"
        >
          <MessageCircle className="h-5 w-5 mr-2" />
          Falar no WhatsApp
        </Button>
      </div>
    </div>
  );
}
