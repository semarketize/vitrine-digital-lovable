import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Ticket, Copy, Gift, Percent, Info } from "lucide-react";
import { toast } from "sonner";
import { formatCurrency } from "@/lib/utils";
import { motion } from "framer-motion";
import { AnimatedCheckmark, ConfettiPop } from "@/components/ui/animated-checkmark";
import { CouponDetailsSheet } from "@/components/shared/CouponDetailsSheet";

interface Coupon {
  id: string;
  code: string;
  discount_type: "fixed" | "percentage";
  discount_value: number;
  description: string | null;
  min_purchase_amount: number | null;
  max_discount_amount: number | null;
  valid_from: string | null;
  valid_until: string | null;
  usage_limit: number | null;
  usage_count: number | null;
}

interface StoreCouponsModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  storeId: string;
  primaryColor?: string;
}

export function StoreCouponsModal({ open, onOpenChange, storeId, primaryColor = "#3b82f6" }: StoreCouponsModalProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [selectedCoupon, setSelectedCoupon] = useState<Coupon | null>(null);

  const { data: coupons, isLoading } = useQuery({
    queryKey: ["store-coupons-modal", storeId],
    enabled: open && !!storeId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("discount_coupons")
        .select("id, code, discount_type, discount_value, description, min_purchase_amount, max_discount_amount, valid_from, valid_until, usage_limit, usage_count")
        .eq("store_id", storeId)
        .eq("is_active", true)
        .or("valid_until.is.null,valid_until.gte.now()");

      if (error) throw error;
      return data as Coupon[];
    },
  });

  const copyCode = (e: React.MouseEvent, coupon: Coupon) => {
    e.stopPropagation();
    navigator.clipboard.writeText(coupon.code);
    setCopiedId(coupon.id);
    toast.success("Código copiado para a área de transferência!");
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
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="w-[95%] max-w-sm max-h-[75vh] overflow-hidden flex flex-col rounded-xl p-4">
          <DialogHeader className="pb-3 border-b">
            <DialogTitle className="flex items-center gap-2 text-lg">
              <div 
                className="p-1.5 rounded-full"
                style={{ backgroundColor: `${primaryColor}15` }}
              >
                <Ticket className="h-4 w-4" style={{ color: primaryColor }} />
              </div>
              Cupons de Desconto
            </DialogTitle>
            <DialogDescription className="sr-only">
              Lista de cupons de desconto disponíveis para esta loja
            </DialogDescription>
          </DialogHeader>

          <div className="flex-1 overflow-y-auto py-3 space-y-2">
            {isLoading ? (
              <div className="space-y-2">
                {[1, 2].map((i) => (
                  <div key={i} className="h-20 bg-slate-100 rounded-lg animate-pulse" />
                ))}
              </div>
            ) : coupons && coupons.length > 0 ? (
              coupons.map((coupon) => (
                <button
                  key={coupon.id}
                  onClick={() => setSelectedCoupon(coupon)}
                  className="w-full p-3 rounded-lg border-2 border-dashed transition-all duration-200 text-left group relative overflow-hidden"
                  style={{
                    borderColor: `${primaryColor}30`,
                    backgroundColor: `${primaryColor}08`,
                  }}
                >
                  {/* Decorative circles */}
                  <div className="absolute -left-2 top-1/2 -translate-y-1/2 w-4 h-4 bg-white rounded-full" />
                  <div className="absolute -right-2 top-1/2 -translate-y-1/2 w-4 h-4 bg-white rounded-full" />

                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5 mb-1.5">
                        <motion.div
                          animate={{ 
                            scale: [1, 1.03, 1],
                          }}
                          transition={{ 
                            duration: 2, 
                            repeat: Infinity,
                            ease: "easeInOut"
                          }}
                        >
                          <Badge 
                            className="text-white border-0 font-bold text-xs px-1.5 py-0 shadow-sm"
                            style={{ 
                              backgroundColor: primaryColor,
                              boxShadow: `0 0 8px ${primaryColor}40`
                            }}
                          >
                            {coupon.discount_type === "percentage" ? (
                              <Percent className="h-2.5 w-2.5 mr-0.5" />
                            ) : (
                              <Gift className="h-2.5 w-2.5 mr-0.5" />
                            )}
                            {formatDiscount(coupon)}
                          </Badge>
                        </motion.div>
                        <Info 
                          className="h-3.5 w-3.5 opacity-50 group-hover:opacity-100 transition-opacity" 
                          style={{ color: primaryColor }}
                        />
                      </div>

                      <p 
                        className="font-mono font-bold text-base tracking-widest"
                        style={{ color: primaryColor }}
                      >
                        {coupon.code}
                      </p>

                      {coupon.description && (
                        <p className="text-xs text-slate-600 line-clamp-1 mt-1">
                          {coupon.description}
                        </p>
                      )}
                    </div>

                    <div 
                      className="flex-shrink-0 p-1.5 rounded-full bg-white shadow-sm transition-colors relative"
                      onClick={(e) => copyCode(e, coupon)}
                    >
                      {copiedId === coupon.id ? (
                        <>
                          <AnimatedCheckmark size="sm" />
                          <ConfettiPop show={true} />
                        </>
                      ) : (
                        <Copy className="h-4 w-4" style={{ color: primaryColor }} />
                      )}
                    </div>
                  </div>
                </button>
              ))
            ) : (
              <div className="text-center py-6">
                <div className="p-3 rounded-full bg-slate-100 w-fit mx-auto mb-3">
                  <Ticket className="h-6 w-6 text-slate-400" />
                </div>
                <p className="text-slate-500 font-medium text-sm">Nenhum cupom disponível</p>
              </div>
            )}
          </div>

          {coupons && coupons.length > 0 && (
            <div className="pt-3 border-t">
              <p className="text-[11px] text-slate-500 text-center">
                Clique em um cupom para ver detalhes ou no ícone de copiar para copiar o código
              </p>
            </div>
          )}
        </DialogContent>
      </Dialog>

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
        primaryColor={primaryColor}
        showStoreButton={false}
      />
    </>
  );
}
