import { memo, useCallback, useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { ChevronRight, Store, Ticket, Copy, Info, Globe, MapPin } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCurrency } from "@/lib/utils";
import { useMarketplaceAuth } from "@/contexts/MarketplaceAuthContext";
import { SectionHeader } from "./shared/SectionHeader";
import { QueryErrorState } from "./shared/QueryErrorState";
import { SectionSegmentFilter } from "./SectionSegmentFilter";
import { motion } from "framer-motion";
import { AnimatedCheckmark, ConfettiPop } from "@/components/ui/animated-checkmark";
import { CouponDetailsSheet } from "@/components/shared/CouponDetailsSheet";
import { CouponCopiedDialog } from "./CouponCopiedDialog";

interface CouponWithStore {
  id: string;
  code: string;
  description: string | null;
  discount_type: "percentage" | "fixed";
  discount_value: number;
  min_purchase_amount: number | null;
  usage_type?: "online" | "in_store" | "both" | null;
  store: {
    id: string;
    name: string;
    slug: string;
    logo_url: string | null;
    business_segment: string | null;
    whatsapp?: string | null;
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
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [selectedCoupon, setSelectedCoupon] = useState<CouponWithStore | null>(null);
  const [copiedCoupon, setCopiedCoupon] = useState<CouponWithStore | null>(null);

  const { data: coupons, isLoading, isError, refetch } = useQuery({
    queryKey: ["marketplace-coupons", cityName],
    queryFn: async () => {
      // First get stores in the city using stores_public view for security
      // Also check if their marketplace_business_profiles is published
      const { data: stores, error: storesError } = await supabase
        .from("stores_public")
        .select(`
          id, name, slug, logo_url, business_segment, whatsapp,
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
        whatsapp: s.whatsapp,
      }]));

      // Get active coupons from these stores
      const now = new Date().toISOString();
      const { data: couponsData, error: couponsError } = await supabase
        .from("discount_coupons")
        .select("id, code, description, discount_type, discount_value, min_purchase_amount, store_id, usage_type")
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
  const handleCouponClick = useCallback((coupon: CouponWithStore) => {
    requireAuth(() => {
      setSelectedCoupon(coupon);
    });
  }, [requireAuth]);

  const handleViewMore = useCallback(() => {
    requireAuth(() => {
      navigate(`/${citySlug}/cupons`);
    });
  }, [requireAuth, navigate, citySlug]);

  const copyCode = useCallback((e: React.MouseEvent, coupon: CouponWithStore) => {
    e.stopPropagation();
    try {
      navigator.clipboard.writeText(coupon.code).catch(() => {});
    } catch {
      // fallback for unsupported environments
    }
    setCopiedId(coupon.id);
    setCopiedCoupon(coupon);
    setTimeout(() => setCopiedId(null), 2000);
  }, []);

  const formatDiscount = useCallback((coupon: CouponWithStore) => {
    if (coupon.discount_type === "percentage") {
      return `${coupon.discount_value}% OFF`;
    }
    return `${formatCurrency(coupon.discount_value)} OFF`;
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
            <Skeleton key={i} className="h-40 min-w-[200px] rounded-xl" />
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
          title="Cupons de Desconto"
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
    <>
      <section className="space-y-4">
        {/* Section Header */}
        <div className="flex items-center justify-between">
          <SectionHeader
            icon={Ticket}
            iconBgColor="from-primary/10 to-primary/5"
            iconColor="text-primary"
            title="Cupons de Desconto"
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
              onClick={() => handleCouponClick(coupon)}
              className="flex-shrink-0 w-[200px] p-4 rounded-xl border-2 border-dashed border-primary/30 bg-primary/5 hover:border-primary/60 hover:bg-primary/10 hover:shadow-md transition-all duration-200 text-left group relative"
            >
              {/* Info Icon */}
              <div className="absolute top-2 right-2 opacity-60 group-hover:opacity-100 transition-opacity">
                <Info className="h-4 w-4 text-primary" />
              </div>

              {/* Discount Badge with pulse animation */}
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
                <Badge className="bg-primary text-primary-foreground border-0 shadow-sm">
                  {formatDiscount(coupon)}
                </Badge>
              </motion.div>
              
              {/* Usage Type Badge */}
              <div className="mb-3">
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

              {/* Store Logo + Name */}
              <div className="flex items-center gap-2 mb-3">
                <div className="w-6 h-6 rounded-full bg-white shadow-sm overflow-hidden flex-shrink-0 ring-1 ring-border">
                  {coupon.store.logo_url ? (
                    <img
                      src={coupon.store.logo_url}
                      alt={coupon.store.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-muted">
                      <Store className="h-3 w-3 text-muted-foreground" />
                    </div>
                  )}
                </div>
                <p className="text-xs font-medium text-foreground truncate flex-1">{coupon.store.name}</p>
              </div>
              
              {/* Coupon Code + Copy Button */}
              <div className="flex items-center justify-between gap-2">
                <p className="font-mono font-bold text-base text-primary tracking-wide truncate flex-1 min-w-0">
                  {coupon.code}
                </p>
                <div 
                  className="relative flex-shrink-0 cursor-pointer p-1 -m-1" 
                  onClick={(e) => copyCode(e, coupon)}
                >
                  {copiedId === coupon.id ? (
                    <>
                      <AnimatedCheckmark size="sm" />
                      <ConfettiPop show={true} />
                    </>
                  ) : (
                    <Copy className="h-4 w-4 text-primary/60 group-hover:text-primary transition-colors" />
                  )}
                </div>
              </div>

              {/* Description */}
              {coupon.description && (
                <p className="text-xs text-muted-foreground mt-2 line-clamp-2">
                  {coupon.description}
                </p>
              )}
            </button>
          ))}
        </div>
      </section>

      {/* Coupon Details Sheet */}
      <CouponDetailsSheet
        open={!!selectedCoupon}
        onOpenChange={(open) => !open && setSelectedCoupon(null)}
        coupon={selectedCoupon ? {
          id: selectedCoupon.id,
          code: selectedCoupon.code,
          discount_type: selectedCoupon.discount_type,
          discount_value: selectedCoupon.discount_value,
          description: selectedCoupon.description,
          min_purchase_amount: selectedCoupon.min_purchase_amount,
          usage_type: selectedCoupon.usage_type,
        } : {
          id: "",
          code: "",
          discount_type: "percentage",
          discount_value: 0,
        }}
        store={selectedCoupon ? {
          name: selectedCoupon.store.name,
          slug: selectedCoupon.store.slug,
          logo_url: selectedCoupon.store.logo_url,
        } : null}
        citySlug={citySlug}
        showStoreButton={true}
      />

      {/* Coupon Copied Dialog */}
      <CouponCopiedDialog
        open={!!copiedCoupon}
        onOpenChange={(open) => !open && setCopiedCoupon(null)}
        couponCode={copiedCoupon?.code || ""}
        discountLabel={copiedCoupon ? formatDiscount(copiedCoupon) : ""}
        usageType={copiedCoupon?.usage_type}
        storeName={copiedCoupon?.store.name || ""}
        storeSlug={copiedCoupon?.store.slug || ""}
        storeWhatsapp={copiedCoupon?.store.whatsapp}
        storeId={copiedCoupon?.store.id || ""}
        citySlug={citySlug}
      />
    </>
  );
});
