import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Badge } from "@/components/ui/badge";
import { Ticket, Copy, Check } from "lucide-react";
import { toast } from "sonner";
import { useState } from "react";
import { formatCurrency } from "@/lib/utils";
import { SectionHeader, HorizontalScroll } from "../shared";

interface Coupon {
  id: string;
  code: string;
  discount_type: "fixed" | "percentage";
  discount_value: number;
  description: string | null;
}

interface MarketplaceBusinessCouponsProps {
  storeId: string;
}

export function MarketplaceBusinessCoupons({ storeId }: MarketplaceBusinessCouponsProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const { data: coupons } = useQuery({
    queryKey: ["marketplace-business-coupons", storeId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("discount_coupons")
        .select("*")
        .eq("store_id", storeId)
        .eq("is_active", true)
        .or("valid_until.is.null,valid_until.gte.now()");

      if (error) throw error;
      return data as Coupon[];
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
            className="flex-shrink-0 w-44 p-4 rounded-xl border-2 border-dashed border-primary/30 bg-gradient-to-br from-primary/5 to-primary/10 hover:border-primary/50 hover:from-primary/10 hover:to-primary/15 hover:-translate-y-1 hover:shadow-lg transition-all duration-300 text-left group"
          >
            <Badge className="bg-primary/10 text-primary border-0 mb-3">
              {formatDiscount(coupon)}
            </Badge>
            
            <div className="flex items-center justify-between">
              <p className="font-mono font-bold text-primary text-lg tracking-wider">
                {coupon.code}
              </p>
              {copiedId === coupon.id ? (
                <Check className="h-4 w-4 text-green-500" />
              ) : (
                <Copy className="h-4 w-4 text-muted-foreground group-hover:text-primary transition-colors" />
              )}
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
