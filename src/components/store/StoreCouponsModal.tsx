import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Ticket, Copy, Check, Gift, Percent } from "lucide-react";
import { toast } from "sonner";
import { formatCurrency } from "@/lib/utils";

interface Coupon {
  id: string;
  code: string;
  discount_type: "fixed" | "percentage";
  discount_value: number;
  description: string | null;
  min_purchase_amount: number | null;
  max_discount_amount: number | null;
  valid_until: string | null;
}

interface StoreCouponsModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  storeId: string;
}

export function StoreCouponsModal({ open, onOpenChange, storeId }: StoreCouponsModalProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const { data: coupons, isLoading } = useQuery({
    queryKey: ["store-coupons-modal", storeId],
    enabled: open && !!storeId,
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

  const copyCode = (coupon: Coupon) => {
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

  const formatValidUntil = (date: string | null) => {
    if (!date) return null;
    return new Date(date).toLocaleDateString("pt-BR");
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[95%] max-w-sm max-h-[75vh] overflow-hidden flex flex-col rounded-xl p-4">
        <DialogHeader className="pb-3 border-b">
          <DialogTitle className="flex items-center gap-2 text-lg">
            <div className="p-1.5 rounded-full bg-gradient-to-br from-orange-100 to-amber-100">
              <Ticket className="h-4 w-4 text-orange-600" />
            </div>
            Cupons de Desconto
          </DialogTitle>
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
                onClick={() => copyCode(coupon)}
                className="w-full p-3 rounded-lg border-2 border-dashed border-orange-200 bg-gradient-to-br from-orange-50 to-amber-50 hover:border-orange-400 hover:from-orange-100 hover:to-amber-100 transition-all duration-200 text-left group relative overflow-hidden"
              >
                {/* Decorative circles */}
                <div className="absolute -left-2 top-1/2 -translate-y-1/2 w-4 h-4 bg-white rounded-full" />
                <div className="absolute -right-2 top-1/2 -translate-y-1/2 w-4 h-4 bg-white rounded-full" />

                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5 mb-1.5">
                      <Badge className="bg-orange-500 hover:bg-orange-600 text-white border-0 font-bold text-xs px-1.5 py-0">
                        {coupon.discount_type === "percentage" ? (
                          <Percent className="h-2.5 w-2.5 mr-0.5" />
                        ) : (
                          <Gift className="h-2.5 w-2.5 mr-0.5" />
                        )}
                        {formatDiscount(coupon)}
                      </Badge>
                    </div>

                    <p className="font-mono font-bold text-orange-700 text-base tracking-widest">
                      {coupon.code}
                    </p>

                    {coupon.description && (
                      <p className="text-xs text-slate-600 line-clamp-1 mt-1">
                        {coupon.description}
                      </p>
                    )}
                  </div>

                  <div className="flex-shrink-0 p-1.5 rounded-full bg-white shadow-sm group-hover:bg-orange-100 transition-colors">
                    {copiedId === coupon.id ? (
                      <Check className="h-4 w-4 text-green-600" />
                    ) : (
                      <Copy className="h-4 w-4 text-orange-600" />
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
              Clique em um cupom para copiar o código e aplicar no carrinho
            </p>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
