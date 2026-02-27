import { memo, useCallback, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { MessageCircle, Store, Globe, MapPin, ShoppingBag } from "lucide-react";
import { trackMarketplaceEvent } from "@/lib/marketplaceAnalytics";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { AnimatedCheckmark, ConfettiPop } from "@/components/ui/animated-checkmark";
import { generateWhatsAppURL } from "@/lib/whatsapp";

interface CouponCopiedDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  couponCode: string;
  discountLabel: string;
  usageType?: "online" | "in_store" | "both" | null;
  storeName: string;
  storeSlug: string;
  storeWhatsapp?: string | null;
  storeId: string;
  citySlug: string;
}

function getUsageInstructions(usageType?: "online" | "in_store" | "both" | null) {
  switch (usageType) {
    case "in_store":
      return {
        icon: MapPin,
        text: "Apresente este cupom na loja física para obter o desconto.",
        label: "Presencial",
      };
    case "both":
      return {
        icon: ShoppingBag,
        text: "Use este cupom na loja online ou apresente na loja física.",
        label: "Online + Loja",
      };
    default:
      return {
        icon: Globe,
        text: "Cole este código no campo de cupom ao finalizar sua compra online.",
        label: "Online",
      };
  }
}

export const CouponCopiedDialog = memo(function CouponCopiedDialog({
  open,
  onOpenChange,
  couponCode,
  discountLabel,
  usageType,
  storeName,
  storeSlug,
  storeWhatsapp,
  storeId,
  citySlug,
}: CouponCopiedDialogProps) {
  const navigate = useNavigate();
  const usage = getUsageInstructions(usageType);
  const UsageIcon = usage.icon;

  const eventData = { coupon_code: couponCode, discount_label: discountLabel };

  useEffect(() => {
    if (open && storeId) {
      trackMarketplaceEvent({ storeId, eventType: 'coupon_copied', eventData });
    }
  }, [open, storeId, couponCode, discountLabel]);

  const handleWhatsApp = useCallback(() => {
    if (!storeWhatsapp) return;
    trackMarketplaceEvent({ storeId, eventType: 'coupon_click_whatsapp', eventData });
    const message = `Oi! Vi na Vitrine Digital que vocês têm o cupom *${couponCode}* de *${discountLabel}*. Gostaria de saber mais!`;
    const url = generateWhatsAppURL(storeWhatsapp, message);
    if (url) {
      window.open(url, "_blank");
    }
  }, [storeWhatsapp, couponCode, discountLabel, storeId]);

  const handleGoToStore = useCallback(() => {
    trackMarketplaceEvent({ storeId, eventType: 'coupon_click_store', eventData });
    onOpenChange(false);
    navigate(`/${citySlug}/${storeSlug}`);
  }, [navigate, citySlug, storeSlug, onOpenChange, storeId, couponCode, discountLabel]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md w-[90%] rounded-xl">
        <DialogHeader className="items-center text-center">
          <div className="relative mb-2">
            <AnimatedCheckmark size="lg" />
            <ConfettiPop show={open} />
          </div>
          <DialogTitle className="text-xl">Cupom copiado!</DialogTitle>
          <DialogDescription>
            O código foi copiado para sua área de transferência
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 pt-2">
          {/* Coupon code highlight */}
          <div className="flex items-center justify-center gap-3 rounded-xl border-2 border-dashed border-primary/40 bg-primary/5 px-4 py-3">
            <Badge className="bg-primary text-primary-foreground border-0 text-sm">
              {discountLabel}
            </Badge>
            <span className="font-mono font-bold text-lg text-primary tracking-wider">
              {couponCode}
            </span>
          </div>

          {/* Usage instructions */}
          <div className="flex items-start gap-3 rounded-lg bg-muted/50 p-3">
            <UsageIcon className="h-5 w-5 text-muted-foreground mt-0.5 flex-shrink-0" />
            <div>
              <p className="text-sm font-medium text-foreground mb-0.5">
                Como usar — {usage.label}
              </p>
              <p className="text-sm text-muted-foreground">{usage.text}</p>
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex flex-col gap-2 pt-1">
            {storeWhatsapp && (
              <Button
                onClick={handleWhatsApp}
                className="w-full gap-2 bg-[#25D366] hover:bg-[#1da851] text-white"
              >
                <MessageCircle className="h-5 w-5" />
                Falar no WhatsApp
              </Button>
            )}
            <Button
              variant="outline"
              onClick={handleGoToStore}
              className="w-full gap-2"
            >
              <Store className="h-4 w-4" />
              Ir para a Vitrine de {storeName}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
});
