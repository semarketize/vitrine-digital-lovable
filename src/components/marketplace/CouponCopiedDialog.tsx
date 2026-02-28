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
                <svg viewBox="0 0 24 24" className="h-5 w-5 fill-current"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>
                Usar Cupom no WhatsApp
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
