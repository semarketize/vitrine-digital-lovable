import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Badge } from "@/components/ui/badge";
import { Ticket, Copy } from "lucide-react";
import { toast } from "sonner";
import { useState } from "react";
import { formatCurrency } from "@/lib/utils";
import { SectionHeader, HorizontalScroll } from "../shared";
import { motion } from "framer-motion";
import { AnimatedCheckmark, ConfettiPop } from "@/components/ui/animated-checkmark";

interface Coupon {
  id: string;
  code: string;
  discount_type: "fixed" | "percentage";
  discount_value: number;
  description: string | null;
}

interface MarketplaceBusinessCouponsProps {
  storeId?: string;
  profileId?: string;
  primaryColor?: string;
}

export function MarketplaceBusinessCoupons({ storeId, profileId, primaryColor = "#3b82f6" }: MarketplaceBusinessCouponsProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const { data: coupons } = useQuery({
    queryKey: ["marketplace-business-coupons", storeId, profileId],
    queryFn: async () => {
      // Se não tem storeId nem profileId, retornar vazio
      if (!storeId && !profileId) return [];
      
      // Buscar cupons da vitrine (discount_coupons)
      let storeCoupons: Coupon[] = [];
      if (storeId) {
        const { data, error } = await supabase
          .from("discount_coupons")
          .select("id, code, discount_type, discount_value, description")
          .eq("store_id", storeId)
          .eq("is_active", true)
          .or("valid_until.is.null,valid_until.gte.now()");

        if (error) throw error;
        storeCoupons = (data || []) as Coupon[];
      }

      // Se tem profileId, buscar também cupons exclusivos do marketplace (sem coupon_id)
      let marketplaceCoupons: Coupon[] = [];
      if (profileId) {
        const { data, error } = await supabase
          .from("marketplace_coupons")
          .select("id, code, discount_type, discount_value, description")
          .eq("profile_id", profileId)
          .eq("is_active", true)
          .is("coupon_id", null) // Somente cupons que NÃO são sincronizados
          .or("end_date.is.null,end_date.gte.now()");

        if (!error && data) {
          marketplaceCoupons = data as Coupon[];
        }
      }

      return [...storeCoupons, ...marketplaceCoupons] as Coupon[];
    },
  });

  if (!coupons?.length) return null;

  const copyCode = (coupon: Coupon) => {
    navigator.clipboard.writeText(coupon.code);
    setCopiedId(coupon.id);
    toast.success("Código copiado!");
    setTimeout(() => setCopiedId(null), 2000);
  };

  const formatDiscount = (coupon: Coupon) => {
    if (coupon.discount_type === "percentage") {
      return `${coupon.discount_value}% OFF`;
    }
    return `${formatCurrency(coupon.discount_value)} OFF`;
  };

  return (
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
            onClick={() => copyCode(coupon)}
            className="flex-shrink-0 w-44 p-4 rounded-xl border-2 border-dashed hover:shadow-md transition-all duration-200 text-left group"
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
            <motion.div
              animate={{ 
                scale: [1, 1.03, 1],
              }}
              transition={{ 
                duration: 2, 
                repeat: Infinity,
                ease: "easeInOut"
              }}
              className="mb-3"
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
            
            <div className="flex items-center justify-between">
              <p 
                className="font-mono font-bold text-lg tracking-wider"
                style={{ color: primaryColor }}
              >
                {coupon.code}
              </p>
              <div className="relative">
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
  );
}
