import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Ticket, ChevronRight, Store, Percent, BadgeDollarSign } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { formatCurrency } from "@/lib/utils";
import { useMarketplaceAuth } from "@/contexts/MarketplaceAuthContext";

interface CouponWithStore {
  id: string;
  code: string;
  description: string | null;
  discount_type: "percentage" | "fixed";
  discount_value: number;
  min_purchase_amount: number | null;
  store: {
    id: string;
    name: string;
    slug: string;
    logo_url: string | null;
  };
}

interface CouponCarouselProps {
  cityName: string;
  citySlug: string;
  maxItems?: number;
}

export function CouponCarousel({ cityName, citySlug, maxItems = 6 }: CouponCarouselProps) {
  const navigate = useNavigate();
  const { requireAuth } = useMarketplaceAuth();

  const { data: coupons, isLoading } = useQuery({
    queryKey: ["marketplace-coupons", cityName],
    queryFn: async () => {
      // First get stores in the city using stores_public view for security
      const { data: stores, error: storesError } = await supabase
        .from("stores_public")
        .select("id, name, slug, logo_url")
        .eq("city", cityName);

      if (storesError || !stores?.length) return [];

      const storeIds = stores.map(s => s.id);
      const storeMap = new Map(stores.map(s => [s.id, s]));

      // Get active coupons from these stores
      const now = new Date().toISOString();
      const { data: couponsData, error: couponsError } = await supabase
        .from("discount_coupons")
        .select("id, code, description, discount_type, discount_value, min_purchase_amount, store_id")
        .in("store_id", storeIds)
        .eq("is_active", true)
        .or(`valid_until.is.null,valid_until.gte.${now}`)
        .limit(maxItems);

      if (couponsError) return [];

      return (couponsData || []).map(coupon => ({
        ...coupon,
        store: storeMap.get(coupon.store_id)!,
      })).filter(c => c.store) as CouponWithStore[];
    },
    staleTime: 1000 * 60 * 5,
  });

  if (isLoading) {
    return (
      <section className="space-y-4">
        <div className="flex items-center gap-3">
          <Skeleton className="h-12 w-12 rounded-xl" />
          <div>
            <Skeleton className="h-5 w-32" />
            <Skeleton className="h-4 w-24 mt-1" />
          </div>
        </div>
        <div className="flex gap-3 overflow-hidden">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-28 min-w-[280px] rounded-xl" />
          ))}
        </div>
      </section>
    );
  }

  if (!coupons?.length) return null;

  const maskCode = (code: string) => {
    if (code.length <= 4) return code;
    return code.slice(0, 4) + "••••";
  };

  const handleCouponClick = (storeSlug: string) => {
    requireAuth(() => {
      navigate(`/${citySlug}/store/${storeSlug}`);
    });
  };

  const handleViewMore = () => {
    requireAuth(() => {
      navigate(`/${citySlug}/cupons`);
    });
  };

  return (
    <section className="space-y-4">
      {/* Section Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2.5 sm:p-3 bg-gradient-to-br from-purple-100 to-violet-100 dark:from-purple-900/30 dark:to-violet-900/30 rounded-xl shadow-sm">
            <Ticket className="h-5 w-5 sm:h-6 sm:w-6 text-purple-600 dark:text-purple-400" />
          </div>
          <div>
            <h2 className="text-base sm:text-xl font-bold">Cupons</h2>
            <p className="text-xs sm:text-sm text-muted-foreground">Economize nas suas compras</p>
          </div>
        </div>
        <Button
          variant="ghost"
          size="sm"
          className="text-primary gap-1"
          onClick={handleViewMore}
        >
          Ver mais
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>

      {/* Coupons Carousel */}
      <div 
        className="flex gap-3 overflow-x-auto pb-2 scrollbar-hide -mx-3 px-3 sm:mx-0 sm:px-0"
        style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
      >
        {coupons.map((coupon) => (
          <button
            key={coupon.id}
            onClick={() => handleCouponClick(coupon.store.slug)}
            className="group min-w-[240px] sm:min-w-[280px] lg:min-w-[320px] flex-shrink-0 bg-gradient-to-r from-purple-50 to-violet-50 dark:from-purple-950/30 dark:to-violet-950/30 rounded-xl p-3 sm:p-4 border border-purple-100 dark:border-purple-800/30 hover:shadow-lg transition-all duration-300 hover:-translate-y-0.5 text-left"
          >
            <div className="flex items-start gap-3">
              {/* Store Logo */}
              <div className="flex-shrink-0 w-12 h-12 rounded-lg bg-background border border-border overflow-hidden">
                {coupon.store.logo_url ? (
                  <img
                    src={coupon.store.logo_url}
                    alt={coupon.store.name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <Store className="h-5 w-5 text-muted-foreground/50" />
                  </div>
                )}
              </div>

              {/* Coupon Info */}
              <div className="flex-1 min-w-0">
                <p className="text-xs text-muted-foreground truncate">{coupon.store.name}</p>
                <div className="flex items-center gap-2 mt-1">
                  <Badge 
                    variant="secondary" 
                    className="bg-purple-600 text-white hover:bg-purple-700 text-sm font-bold px-2.5"
                  >
                    {coupon.discount_type === "percentage" ? (
                      <><Percent className="h-3 w-3 mr-1" />{coupon.discount_value}% OFF</>
                    ) : (
                      <><BadgeDollarSign className="h-3 w-3 mr-1" />{formatCurrency(coupon.discount_value)} OFF</>
                    )}
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground mt-1.5 line-clamp-1">
                  {coupon.description || `Use o código ${maskCode(coupon.code)}`}
                </p>
                {coupon.min_purchase_amount && coupon.min_purchase_amount > 0 && (
                  <p className="text-[10px] text-muted-foreground/70 mt-0.5">
                    Mín. {formatCurrency(coupon.min_purchase_amount)}
                  </p>
                )}
              </div>

              {/* Coupon Code Badge */}
              <div className="flex-shrink-0">
                <div className="bg-white dark:bg-background border-2 border-dashed border-purple-300 dark:border-purple-700 rounded-lg px-2.5 py-1.5">
                  <span className="text-xs font-mono font-bold text-purple-700 dark:text-purple-400">
                    {maskCode(coupon.code)}
                  </span>
                </div>
              </div>
            </div>
          </button>
        ))}
      </div>
    </section>
  );
}
