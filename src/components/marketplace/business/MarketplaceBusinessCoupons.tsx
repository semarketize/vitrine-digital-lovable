import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Badge } from "@/components/ui/badge";
import { Ticket, Copy, Info, Globe, MapPin } from "lucide-react";
import { useState } from "react";
import { formatCurrency } from "@/lib/utils";
import { SectionHeader, HorizontalScroll } from "../shared";
import { motion } from "framer-motion";
import { AnimatedCheckmark, ConfettiPop } from "@/components/ui/animated-checkmark";
import { CouponDetailsSheet } from "@/components/shared/CouponDetailsSheet";
import { CouponCopiedDialog } from "@/components/marketplace/CouponCopiedDialog";

interface Coupon {
  id: string;
  code: string;
  discount_type: "fixed" | "percentage";
  discount_value: number;
  description: string | null;
  min_purchase_amount?: number | null;
  max_discount_amount?: number | null;
  valid_from?: string | null;
  valid_until?: string | null;
  usage_limit?: number | null;
  usage_count?: number | null;
  usage_type?: "online" | "in_store" | "both" | null;
}

interface MarketplaceBusinessCouponsProps {
  storeId?: string;
  profileId?: string;
  primaryColor?: string;
  storeName?: string;
  storeSlug?: string;
  storeLogo?: string | null;
  citySlug?: string;
  storeWhatsapp?: string | null;
}

export function MarketplaceBusinessCoupons({ 
  storeId, 
  profileId, 
  primaryColor = "#3b82f6",
  storeName,
  storeSlug,
  storeLogo,
  citySlug,
  storeWhatsapp,
}: MarketplaceBusinessCouponsProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [selectedCoupon, setSelectedCoupon] = useState<Coupon | null>(null);
  const [copiedCoupon, setCopiedCoupon] = useState<Coupon | null>(null);

  const { data: coupons } = useQuery({
    queryKey: ["marketplace-business-coupons", storeId, profileId],
    queryFn: async () => {
      // Se não tem storeId nem profileId, retornar vazio
      if (!storeId && !profileId) return [];
      
      // Buscar cupons da vitrine (discount_coupons) com campos adicionais incluindo usage_type
      let storeCoupons: Coupon[] = [];
      if (storeId) {
        const { data, error } = await supabase
          .from("discount_coupons")
          .select("id, code, discount_type, discount_value, description, min_purchase_amount, max_discount_amount, valid_from, valid_until, usage_limit, usage_count, usage_type")
          .eq("store_id", storeId)
          .eq("is_active", true)
          .eq("show_on_marketplace", true)
          .or("valid_until.is.null,valid_until.gte.now()");

        if (error) throw error;
        storeCoupons = (data || []) as Coupon[];
      }

      // Se tem profileId, buscar também cupons exclusivos do marketplace (sem coupon_id)
      let marketplaceCoupons: Coupon[] = [];
      if (profileId) {
        const { data, error } = await supabase
          .from("marketplace_coupons")
          .select("id, code, discount_type, discount_value, description, min_order_value, max_uses, start_date, end_date, used_count")
          .eq("profile_id", profileId)
          .eq("is_active", true)
          .is("coupon_id", null) // Somente cupons que NÃO são sincronizados
          .or("end_date.is.null,end_date.gte.now()");

        if (!error && data) {
          // Map marketplace coupon fields to match Coupon interface
          marketplaceCoupons = data.map(c => ({
            id: c.id,
            code: c.code,
            discount_type: c.discount_type as "fixed" | "percentage",
            discount_value: c.discount_value,
            description: c.description,
            min_purchase_amount: c.min_order_value,
            max_discount_amount: null,
            valid_from: c.start_date,
            valid_until: c.end_date,
            usage_limit: c.max_uses,
            usage_count: c.used_count,
          }));
        }
      }

      return [...storeCoupons, ...marketplaceCoupons] as Coupon[];
    },
  });

  if (!coupons?.length) return null;

  const copyCode = (e: React.MouseEvent, coupon: Coupon) => {
    e.stopPropagation();
    try {
      navigator.clipboard.writeText(coupon.code);
    } catch {}
    setCopiedId(coupon.id);
    setCopiedCoupon(coupon);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const formatDiscount = (coupon: Coupon) => {
    if (coupon.discount_type === "percentage") {
      return `${coupon.discount_value}% OFF`;
    }
    return `${formatCurrency(coupon.discount_value)} OFF`;
  };

  return (
    <>
      <section className="space-y-4">
        <SectionHeader
          icon={Ticket}
          iconBgColor="from-primary/10 to-primary/5"
          iconColor="text-primary"
          title="Cupons Disponíveis"
        />
        
        <HorizontalScroll>
          {coupons.map((coupon) => (
            <button
              key={coupon.id}
              onClick={() => setSelectedCoupon(coupon)}
              className="flex-shrink-0 w-44 p-4 rounded-xl border-2 border-dashed hover:shadow-md transition-all duration-200 text-left group relative"
              style={{
                borderColor: `${primaryColor}40`,
                backgroundColor: `${primaryColor}08`,
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.borderColor = `${primaryColor}70`;
                e.currentTarget.style.backgroundColor = `${primaryColor}12`;
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.borderColor = `${primaryColor}40`;
                e.currentTarget.style.backgroundColor = `${primaryColor}08`;
              }}
            >
              {/* Info Icon */}
              <div className="absolute top-2 right-2 opacity-60 group-hover:opacity-100 transition-opacity">
                <Info className="h-4 w-4" style={{ color: primaryColor }} />
              </div>

              <motion.div
                animate={{ 
                  scale: [1, 1.03, 1],
                }}
                transition={{ 
                  duration: 2, 
                  repeat: Infinity,
                  ease: "easeInOut"
                }}
                className="mb-2"
              >
                <Badge 
                  className="border-0 text-white shadow-sm"
                  style={{ 
                    backgroundColor: primaryColor,
                    boxShadow: `0 0 8px ${primaryColor}40`
                  }}
                >
                  {formatDiscount(coupon)}
                </Badge>
              </motion.div>
              
              {/* Usage Type Badge */}
              <div className="mb-2">
                {(!coupon.usage_type || coupon.usage_type === 'online') && (
                  <Badge variant="outline" className="text-[9px] gap-0.5 text-blue-600 border-blue-200 bg-blue-50 dark:bg-blue-950/30 dark:border-blue-800">
                    <Globe className="w-2.5 h-2.5" />
                    Online
                  </Badge>
                )}
                {coupon.usage_type === 'in_store' && (
                  <Badge variant="outline" className="text-[9px] gap-0.5 text-green-600 border-green-200 bg-green-50 dark:bg-green-950/30 dark:border-green-800">
                    <MapPin className="w-2.5 h-2.5" />
                    Presencial
                  </Badge>
                )}
                {coupon.usage_type === 'both' && (
                  <Badge variant="outline" className="text-[9px] gap-0.5 text-purple-600 border-purple-200 bg-purple-50 dark:bg-purple-950/30 dark:border-purple-800">
                    <Globe className="w-2.5 h-2.5" />
                    Online + Loja
                  </Badge>
                )}
              </div>
              
              <div className="flex items-center justify-between gap-2">
                <p 
                  className="font-mono font-bold text-base tracking-wide truncate flex-1 min-w-0"
                  style={{ color: primaryColor }}
                >
                  {coupon.code}
                </p>
                <div className="relative flex-shrink-0" onClick={(e) => copyCode(e, coupon)}>
                  {copiedId === coupon.id ? (
                    <>
                      <AnimatedCheckmark size="sm" />
                      <ConfettiPop show={true} />
                    </>
                  ) : (
                    <Copy 
                      className="h-4 w-4 text-muted-foreground group-hover:opacity-100 transition-colors" 
                      style={{ color: `${primaryColor}80` }}
                    />
                  )}
                </div>
              </div>
              
              {coupon.description && (
                <p className="text-xs text-muted-foreground mt-2 line-clamp-2">
                  {coupon.description}
                </p>
              )}
            </button>
          ))}
        </HorizontalScroll>
      </section>

      {/* Coupon Details Sheet */}
      <CouponDetailsSheet
        open={!!selectedCoupon}
        onOpenChange={(open) => !open && setSelectedCoupon(null)}
        coupon={selectedCoupon || {
          id: "",
          code: "",
          discount_type: "percentage",
          discount_value: 0,
        }}
        store={storeName && storeSlug ? {
          name: storeName,
          slug: storeSlug,
          logo_url: storeLogo,
        } : null}
        citySlug={citySlug}
        primaryColor={primaryColor}
        showStoreButton={false}
      />

      {/* Coupon Copied Dialog */}
      <CouponCopiedDialog
        open={!!copiedCoupon}
        onOpenChange={(open) => !open && setCopiedCoupon(null)}
        couponCode={copiedCoupon?.code || ""}
        discountLabel={copiedCoupon ? formatDiscount(copiedCoupon) : ""}
        storeName={storeName || ""}
        storeSlug={storeSlug || ""}
        citySlug={citySlug}
        storeWhatsapp={storeWhatsapp}
        storeId={storeId || profileId || ""}
        usageType={copiedCoupon?.usage_type}
      />
    </>
  );
}
