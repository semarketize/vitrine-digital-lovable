import { memo, useCallback, useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { ChevronRight, Store, Ticket } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCurrency } from "@/lib/utils";
import { useMarketplaceAuth } from "@/contexts/MarketplaceAuthContext";
import { SectionHeader } from "./shared/SectionHeader";
import { QueryErrorState } from "./shared/QueryErrorState";
import { SectionSegmentFilter } from "./SectionSegmentFilter";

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
    business_segment: string | null;
  };
}

interface CouponCarouselProps {
  cityName: string;
  citySlug: string;
  maxItems?: number;
}

export const CouponCarousel = memo(function CouponCarousel({ cityName, citySlug, maxItems = 6 }: CouponCarouselProps) {
  const navigate = useNavigate();
  const { requireAuth } = useMarketplaceAuth();
  const [selectedSegment, setSelectedSegment] = useState("all");

  const { data: coupons, isLoading, isError, refetch } = useQuery({
    queryKey: ["marketplace-coupons", cityName],
    queryFn: async () => {
      // First get stores in the city using stores_public view for security
      // Also check if their marketplace_business_profiles is published
      const { data: stores, error: storesError } = await supabase
        .from("stores_public")
        .select(`
          id, name, slug, logo_url, business_segment,
          marketplace_business_profiles(is_published)
        `)
        .eq("city", cityName);

      if (storesError) throw storesError;
      if (!stores?.length) return [];

      // Filter: include ONLY stores with published marketplace profiles
      const visibleStores = stores.filter((s: any) => {
        const profile = s.marketplace_business_profiles;
        // marketplace_business_profiles é um array (relacionamento não one-to-one)
        return Array.isArray(profile) && profile.length > 0 && profile[0].is_published === true;
      });

      if (visibleStores.length === 0) return [];

      const storeIds = visibleStores.map((s: any) => s.id);
      const storeMap = new Map(visibleStores.map((s: any) => [s.id, {
        id: s.id,
        name: s.name,
        slug: s.slug,
        logo_url: s.logo_url,
        business_segment: s.business_segment,
      }]));

      // Get active coupons from these stores
      const now = new Date().toISOString();
      const { data: couponsData, error: couponsError } = await supabase
        .from("discount_coupons")
        .select("id, code, description, discount_type, discount_value, min_purchase_amount, store_id")
        .in("store_id", storeIds)
        .eq("is_active", true)
        .or(`valid_until.is.null,valid_until.gte.${now}`)
        .limit(maxItems);

      if (couponsError) throw couponsError;

      return (couponsData || []).map(coupon => ({
        ...coupon,
        store: storeMap.get(coupon.store_id)!,
      })).filter(c => c.store) as CouponWithStore[];
    },
    staleTime: 1000 * 60 * 5,
    retry: 2,
  });

  // HOOKS MUST come BEFORE any conditional returns
  const handleCouponClick = useCallback((storeSlug: string) => {
    requireAuth(() => {
      navigate(`/${citySlug}/negocio/${storeSlug}`);
    });
  }, [requireAuth, navigate, citySlug]);

  const handleViewMore = useCallback(() => {
    requireAuth(() => {
      navigate(`/${citySlug}/cupons`);
    });
  }, [requireAuth, navigate, citySlug]);

  const maskCode = useCallback((code: string) => {
    if (code.length <= 4) return code;
    return code.slice(0, 4) + "••••";
  }, []);

  // Filter coupons by selected segment
  const filteredCoupons = useMemo(() => {
    if (selectedSegment === "all") return coupons || [];
    return (coupons || []).filter(
      coupon => coupon.store.business_segment === selectedSegment
    );
  }, [coupons, selectedSegment]);

  // Conditional returns AFTER all hooks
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

  if (isError) {
    return (
      <section className="space-y-4">
        <SectionHeader
          icon={Ticket}
          iconBgColor="from-primary/10 to-primary/5"
          iconColor="text-primary"
          title="Cupons disponíveis"
          subtitle="Economize nas suas compras"
        />
        <QueryErrorState
          variant="minimal"
          title="Erro ao carregar cupons"
          onRetry={() => refetch()}
        />
      </section>
    );
  }

  if (!coupons?.length) return null;

  return (
    <section className="space-y-4">
      {/* Section Header */}
      <div className="flex items-center justify-between">
        <SectionHeader
          icon={Ticket}
          iconBgColor="from-primary/10 to-primary/5"
          iconColor="text-primary"
          title="Cupons disponíveis"
          subtitle="Economize nas suas compras"
        />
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

      {/* Segment Filter */}
      <SectionSegmentFilter
        selectedSegment={selectedSegment}
        onSelectSegment={setSelectedSegment}
      />

      {/* Coupons Carousel */}
      <div 
        className="flex gap-3 overflow-x-auto pt-2 pb-4 scrollbar-hide -mx-3 px-3 sm:-mx-4 sm:px-4 md:mx-0 md:px-0"
        style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
      >
        {filteredCoupons.map((coupon) => (
          <button
            key={coupon.id}
            onClick={() => handleCouponClick(coupon.store.slug)}
            className="group min-w-[220px] sm:min-w-[260px] flex-shrink-0 bg-gradient-to-br from-blue-600 via-primary to-blue-700 rounded-2xl overflow-hidden shadow-md hover:shadow-lg hover:brightness-110 hover:ring-2 hover:ring-white/30 transition-all duration-300 text-left"
          >
            {/* Main Content */}
            <div className="p-4 flex items-center gap-4">
              {/* Discount Badge */}
              <div className="flex-shrink-0 w-16 h-16 rounded-xl bg-white/20 backdrop-blur-sm flex flex-col items-center justify-center border border-white/30 transition-transform duration-300 group-hover:scale-105">
                <span className="text-2xl font-black text-white leading-none">
                  {coupon.discount_type === "percentage" ? coupon.discount_value : formatCurrency(coupon.discount_value).replace("R$", "").trim()}
                </span>
                <span className="text-[10px] font-bold text-white/90 uppercase tracking-wider">
                  {coupon.discount_type === "percentage" ? "% OFF" : "OFF"}
                </span>
              </div>

              {/* Store & Code Info */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1.5">
                {/* Mini Store Logo - fundo branco sólido para garantir contraste */}
                  <div className="w-6 h-6 rounded-full bg-white shadow-sm overflow-hidden flex-shrink-0 ring-1 ring-white/50">
                    {coupon.store.logo_url ? (
                      <img
                        src={coupon.store.logo_url}
                        alt={coupon.store.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-gray-100">
                        <Store className="h-3 w-3 text-gray-400" />
                      </div>
                    )}
                  </div>
                  <p className="text-xs font-medium text-white/90 truncate">{coupon.store.name}</p>
                </div>
                
                {/* Coupon Code */}
                <div className="bg-white/95 dark:bg-white rounded-lg px-3 py-1.5 inline-block">
                  <span className="text-sm font-mono font-bold text-primary tracking-wide">
                    {maskCode(coupon.code)}
                  </span>
                </div>

                {coupon.description && (
                  <p className="text-[11px] text-white/70 mt-1.5 line-clamp-1">
                    {coupon.description}
                  </p>
                )}
              </div>
            </div>
          </button>
        ))}
      </div>
    </section>
  );
});
