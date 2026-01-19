import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Copy,
  Check,
  ShoppingCart,
  Ticket,
  Calendar,
  DollarSign,
  Users,
  AlertCircle,
  Store,
  ClipboardCheck,
  CreditCard,
  Globe,
  MapPin,
} from "lucide-react";
import { toast } from "sonner";
import { AnimatedCheckmark, ConfettiPop } from "@/components/ui/animated-checkmark";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

interface CouponDetailsSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  coupon: {
    id: string;
    code: string;
    description?: string | null;
    discount_type: "percentage" | "fixed";
    discount_value: number;
    min_purchase_amount?: number | null;
    max_discount_amount?: number | null;
    valid_from?: string | null;
    valid_until?: string | null;
    usage_limit?: number | null;
    usage_count?: number | null;
    usage_type?: "online" | "in_store" | "both";
  };
  store?: {
    name: string;
    slug: string;
    logo_url?: string | null;
    city?: string;
    neighborhood?: string;
  } | null;
  citySlug?: string;
  primaryColor?: string;
  showStoreButton?: boolean;
}

export function CouponDetailsSheet({
  open,
  onOpenChange,
  coupon,
  store,
  citySlug,
  primaryColor,
  showStoreButton = true,
}: CouponDetailsSheetProps) {
  const navigate = useNavigate();
  const [copied, setCopied] = useState(false);

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(coupon.code);
      setCopied(true);
      
      // Toast adaptado ao contexto de uso
      let toastDescription = '';
      if (!coupon.usage_type || coupon.usage_type === 'online') {
        toastDescription = `Cole o código ${coupon.code} no checkout`;
      } else if (coupon.usage_type === 'in_store') {
        toastDescription = `Apresente ao finalizar sua compra na loja física`;
      } else {
        toastDescription = `Cole ao finalizar sua compra online ou apresente na loja física`;
      }
      
      toast.success("Código copiado!", { description: toastDescription });
      setTimeout(() => setCopied(false), 3000);
    } catch {
      toast.error("Erro ao copiar código");
    }
  };

  const handleGoToStore = () => {
    if (store?.slug && citySlug) {
      onOpenChange(false);
      navigate(`/${citySlug}/${store.slug}`);
    }
  };

  const formatDiscount = () => {
    if (coupon.discount_type === "percentage") {
      return `${coupon.discount_value}% OFF`;
    }
    return `R$ ${coupon.discount_value.toFixed(2)} OFF`;
  };

  const formatDate = (dateString: string | null | undefined) => {
    if (!dateString) return null;
    try {
      return format(new Date(dateString), "dd 'de' MMMM 'de' yyyy", { locale: ptBR });
    } catch {
      return null;
    }
  };

  const remainingUses = coupon.usage_limit && coupon.usage_count !== undefined
    ? coupon.usage_limit - (coupon.usage_count || 0)
    : null;

  const accentColor = primaryColor || "hsl(var(--primary))";

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="rounded-t-3xl max-h-[90vh] overflow-y-auto">
        <SheetHeader className="text-left pb-4">
          {/* Store Info */}
          {store && (
            <div className="flex items-center gap-3 mb-2">
              {store.logo_url ? (
                <img
                  src={store.logo_url}
                  alt={store.name}
                  className="w-12 h-12 rounded-xl object-cover border"
                />
              ) : (
                <div
                  className="w-12 h-12 rounded-xl flex items-center justify-center"
                  style={{ backgroundColor: `${accentColor}20` }}
                >
                  <Store className="w-6 h-6" style={{ color: accentColor }} />
                </div>
              )}
              <div>
                <p className="text-sm text-muted-foreground">Cupom de</p>
                <p className="font-semibold">{store.name}</p>
              </div>
            </div>
          )}

          {/* Discount Badge */}
          <div className="flex items-center gap-3">
            <Badge
              className="text-xl px-4 py-2 font-bold"
              style={{
                backgroundColor: accentColor,
                color: "white",
              }}
            >
              {formatDiscount()}
            </Badge>
            <SheetTitle className="text-lg">Cupom de Desconto</SheetTitle>
          </div>
        </SheetHeader>

        {/* Coupon Code Area */}
        <div className="my-6">
          <div
            className="relative border-2 border-dashed rounded-xl p-4 text-center"
            style={{ borderColor: accentColor }}
          >
            <div className="flex items-center justify-center gap-2 mb-2">
              <Ticket className="w-5 h-5" style={{ color: accentColor }} />
              <span className="text-sm text-muted-foreground">Código do cupom</span>
            </div>
            <p
              className="text-2xl font-mono font-bold tracking-wider"
              style={{ color: accentColor }}
            >
              {coupon.code}
            </p>
            {copied && (
              <div className="absolute inset-0 flex items-center justify-center bg-background/90 rounded-xl">
                <div className="flex flex-col items-center gap-2">
                  <AnimatedCheckmark size="lg" color={accentColor} />
                  <span className="text-sm font-medium" style={{ color: accentColor }}>
                    Código copiado!
                  </span>
                  <ConfettiPop show={copied} />
                </div>
              </div>
            )}
          </div>
          <Button
            onClick={handleCopyCode}
            className="w-full mt-3 transition-all duration-200 hover:brightness-110 hover:shadow-lg active:brightness-95 active:scale-[0.98]"
            style={{
              backgroundColor: accentColor,
              color: "white",
            }}
          >
            {copied ? (
              <>
                <Check className="w-4 h-4 mr-2" />
                Copiado!
              </>
            ) : (
              <>
                <Copy className="w-4 h-4 mr-2" />
                Copiar código
              </>
            )}
          </Button>
        </div>

        {/* Description */}
        {coupon.description && (
          <div className="mb-6">
            <p className="text-muted-foreground">{coupon.description}</p>
          </div>
        )}

        <Separator className="my-4" />

        {/* Where to Use Section */}
        <div className="mb-6">
          <h3 className="font-semibold mb-4 flex items-center gap-2">
            <MapPin className="w-5 h-5" style={{ color: accentColor }} />
            Onde usar
          </h3>
          <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/50">
            {(!coupon.usage_type || coupon.usage_type === 'online') && (
              <>
                <div className="p-2 rounded-full bg-blue-500/10">
                  <Globe className="w-5 h-5 text-blue-600" />
                </div>
                <div>
                  <p className="font-medium">Compras Online</p>
                  <p className="text-sm text-muted-foreground">
                    Aplique ao finalizar a sua compra na Vitrine Digital da loja
                  </p>
                </div>
              </>
            )}
            {coupon.usage_type === 'in_store' && (
              <>
                <div className="p-2 rounded-full bg-green-500/10">
                  <Store className="w-5 h-5 text-green-600" />
                </div>
                <div>
                  <p className="font-medium">Uso Presencial</p>
                  <p className="text-sm text-muted-foreground">
                    Apresente o código diretamente na loja física
                    {store?.neighborhood && ` • ${store.neighborhood}`}
                    {store?.city && `, ${store.city}`}
                  </p>
                </div>
              </>
            )}
            {coupon.usage_type === 'both' && (
              <>
                <div className="p-2 rounded-full bg-purple-500/10">
                  <div className="flex items-center gap-0.5">
                    <Globe className="w-4 h-4 text-blue-600" />
                    <Store className="w-4 h-4 text-green-600" />
                  </div>
                </div>
                <div>
                  <p className="font-medium">Online e Presencial</p>
                  <p className="text-sm text-muted-foreground">
                    Aplique na Vitrine Digital da loja ou apresente diretamente na loja física
                  </p>
                </div>
              </>
            )}
          </div>
        </div>

        <Separator className="my-4" />

        {/* How to Use */}
        <div className="mb-6">
          <h3 className="font-semibold mb-4 flex items-center gap-2">
            <ClipboardCheck className="w-5 h-5" style={{ color: accentColor }} />
            Como usar
          </h3>
          <div className="space-y-3">
            {(!coupon.usage_type || coupon.usage_type === 'online') && (
              <>
                {[
                  { step: 1, icon: Copy, text: "Copie o código acima" },
                  { step: 2, icon: ShoppingCart, text: "Adicione produtos ao carrinho" },
                  { step: 3, icon: CreditCard, text: "Cole o código ao finalizar sua compra" },
                ].map(({ step, icon: Icon, text }) => (
                  <div key={step} className="flex items-center gap-3">
                    <div
                      className="w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold text-white"
                      style={{ backgroundColor: accentColor }}
                    >
                      {step}
                    </div>
                    <Icon className="w-4 h-4 text-muted-foreground" />
                    <span className="text-sm">{text}</span>
                  </div>
                ))}
              </>
            )}
            {coupon.usage_type === 'in_store' && (
              <>
                {[
                  { step: 1, icon: Copy, text: "Copie o código acima" },
                  { step: 2, icon: Store, text: "Visite a loja física" },
                  { step: 3, icon: Ticket, text: "Apresente o código ao finalizar sua compra" },
                ].map(({ step, icon: Icon, text }) => (
                  <div key={step} className="flex items-center gap-3">
                    <div
                      className="w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold text-white"
                      style={{ backgroundColor: accentColor }}
                    >
                      {step}
                    </div>
                    <Icon className="w-4 h-4 text-muted-foreground" />
                    <span className="text-sm">{text}</span>
                  </div>
                ))}
              </>
            )}
            {coupon.usage_type === 'both' && (
              <>
                {[
                  { step: 1, icon: Copy, text: "Copie o código acima" },
                  { step: 2, icon: ShoppingCart, text: "Cole o código ao finalizar sua compra online" },
                  { step: 3, icon: Store, text: "Ou apresente o código diretamente na loja física" },
                ].map(({ step, icon: Icon, text }) => (
                  <div key={step} className="flex items-center gap-3">
                    <div
                      className="w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold text-white"
                      style={{ backgroundColor: accentColor }}
                    >
                      {step}
                    </div>
                    <Icon className="w-4 h-4 text-muted-foreground" />
                    <span className="text-sm">{text}</span>
                  </div>
                ))}
              </>
            )}
          </div>
        </div>

        <Separator className="my-4" />

        {/* Rules and Conditions */}
        <div className="mb-6">
          <h3 className="font-semibold mb-4 flex items-center gap-2">
            <AlertCircle className="w-5 h-5" style={{ color: accentColor }} />
            Regras e condições
          </h3>
          <div className="space-y-3">
            {coupon.min_purchase_amount && coupon.min_purchase_amount > 0 && (
              <div className="flex items-center gap-3 text-sm">
                <DollarSign className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                <span>
                  Compra mínima de{" "}
                  <strong>R$ {coupon.min_purchase_amount.toFixed(2)}</strong>
                </span>
              </div>
            )}

            {coupon.max_discount_amount && coupon.max_discount_amount > 0 && (
              <div className="flex items-center gap-3 text-sm">
                <DollarSign className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                <span>
                  Desconto máximo de{" "}
                  <strong>R$ {coupon.max_discount_amount.toFixed(2)}</strong>
                </span>
              </div>
            )}

            {coupon.valid_from && (
              <div className="flex items-center gap-3 text-sm">
                <Calendar className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                <span>
                  Válido a partir de <strong>{formatDate(coupon.valid_from)}</strong>
                </span>
              </div>
            )}

            {coupon.valid_until && (
              <div className="flex items-center gap-3 text-sm">
                <Calendar className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                <span>
                  Válido até <strong>{formatDate(coupon.valid_until)}</strong>
                </span>
              </div>
            )}

            {coupon.usage_limit && (
              <div className="flex items-center gap-3 text-sm">
                <Users className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                <span>
                  Limite de <strong>{coupon.usage_limit}</strong> usos
                  {remainingUses !== null && remainingUses > 0 && (
                    <span className="text-muted-foreground">
                      {" "}({remainingUses} restantes)
                    </span>
                  )}
                </span>
              </div>
            )}

            {!coupon.min_purchase_amount &&
              !coupon.max_discount_amount &&
              !coupon.valid_from &&
              !coupon.valid_until &&
              !coupon.usage_limit && (
                <p className="text-sm text-muted-foreground">
                  Sem restrições de uso. Aproveite!
                </p>
              )}
          </div>
        </div>

        {/* CTA Button */}
        {showStoreButton && store?.slug && citySlug && (
          <Button
            onClick={handleGoToStore}
            variant="outline"
            className="w-full transition-all duration-200 hover:shadow-md active:scale-[0.98]"
            style={{
              borderColor: accentColor,
              color: accentColor,
              backgroundColor: "transparent",
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.backgroundColor = `${accentColor}15`;
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.backgroundColor = "transparent";
            }}
          >
            <Store className="w-4 h-4 mr-2" />
            Ir para a loja
          </Button>
        )}
      </SheetContent>
    </Sheet>
  );
}
