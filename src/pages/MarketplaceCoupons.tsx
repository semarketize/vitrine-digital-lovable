import { useParams, Link, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { SEOHead } from "@/components/SEOHead";
import { MarketplaceHeader } from "@/components/marketplace/MarketplaceHeader";
import { BottomNavigation } from "@/components/marketplace/BottomNavigation";
import { MarketplaceFooter } from "@/components/marketplace/MarketplaceFooter";
import { PageBanner } from "@/components/marketplace/PageBanner";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Ticket, Store, Percent, BadgeDollarSign, ChevronLeft, Copy, Check, Info, Globe, MapPin, Filter } from "lucide-react";
import { formatCurrency } from "@/lib/utils";
import { useState, useMemo, useEffect, useCallback } from "react";
import { toast } from "sonner";
import { CouponDetailsSheet } from "@/components/shared/CouponDetailsSheet";
import { getUsageMessage } from "@/lib/coupons";
import { CouponFilters, ActiveFilterChips, type CouponFiltersType } from "@/components/marketplace/CouponFilters";

interface CouponWithStore {
  id: string;
  code: string;
  description: string | null;
  discount_type: "percentage" | "fixed";
  discount_value: number;
  min_purchase_amount: number | null;
  max_discount_amount: number | null;
  valid_from: string | null;
  valid_until: string | null;
  usage_limit: number | null;
  usage_count: number | null;
  usage_type?: "online" | "in_store" | "both" | null;
  store: {
    id: string;
    name: string;
    slug: string;
    logo_url: string | null;
    business_segment: string | null;
  };
}

export default function MarketplaceCoupons() {
  const { city: citySlug } = useParams<{ city: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [selectedCoupon, setSelectedCoupon] = useState<CouponWithStore | null>(null);

  // Parse filters from URL
  const [filters, setFilters] = useState<CouponFiltersType>(() => ({
    category: searchParams.get('cat') || undefined,
    discountType: (searchParams.get('type') as CouponFiltersType['discountType']) || undefined,
    usageType: (searchParams.get('usage') as CouponFiltersType['usageType']) || undefined,
    sortBy: (searchParams.get('sort') as CouponFiltersType['sortBy']) || undefined,
    minDiscount: searchParams.get('minDisc') ? Number(searchParams.get('minDisc')) : undefined,
    hasNoMinPurchase: searchParams.get('noMin') === '1' || undefined,
    maxMinPurchase: searchParams.get('maxMin') ? Number(searchParams.get('maxMin')) : undefined,
  }));

  // Sync filters to URL
  useEffect(() => {
    const params = new URLSearchParams();
    if (filters.category) params.set('cat', filters.category);
    if (filters.discountType) params.set('type', filters.discountType);
    if (filters.usageType) params.set('usage', filters.usageType);
    if (filters.sortBy && filters.sortBy !== 'discount_desc') params.set('sort', filters.sortBy);
    if (filters.minDiscount) params.set('minDisc', String(filters.minDiscount));
    if (filters.hasNoMinPurchase) params.set('noMin', '1');
    if (filters.maxMinPurchase) params.set('maxMin', String(filters.maxMinPurchase));
    
    setSearchParams(params, { replace: true });
  }, [filters, setSearchParams]);

  // Fetch city data
  const { data: city } = useQuery({
    queryKey: ["marketplace-city", citySlug],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("marketplace_cities")
        .select("*")
        .eq("slug", citySlug)
        .eq("is_active", true)
        .maybeSingle();
      
      if (error) throw error;
      return data;
    },
    enabled: !!citySlug,
  });

  // Fetch categories for chips
  const { data: categories = [] } = useQuery({
    queryKey: ["marketplace-categories-labels"],
    queryFn: async () => {
      const { data } = await supabase
        .from("marketplace_categories")
        .select("id, name, label")
        .eq("is_active", true)
        .eq("level", 0)
        .neq("name", "all");
      return data || [];
    },
    staleTime: 1000 * 60 * 10,
  });

  // Fetch coupons with business_segment
  const { data: coupons, isLoading } = useQuery({
    queryKey: ["marketplace-coupons-page", city?.name],
    queryFn: async () => {
      if (!city?.name) return [];

      // Get stores with business_segment
      const { data: stores, error: storesError } = await supabase
        .from("stores_public")
        .select("id, name, slug, logo_url, business_segment")
        .eq("city", city.name);

      if (storesError || !stores?.length) return [];

      const storeIds = stores.map(s => s.id);
      const storeMap = new Map(stores.map(s => [s.id, s]));

      // Get active coupons
      const now = new Date().toISOString();
      const { data: couponsData, error: couponsError } = await supabase
        .from("discount_coupons")
        .select("id, code, description, discount_type, discount_value, min_purchase_amount, max_discount_amount, valid_from, valid_until, usage_limit, usage_count, usage_type, store_id")
        .in("store_id", storeIds)
        .eq("is_active", true)
        .or(`valid_until.is.null,valid_until.gte.${now}`)
        .order("discount_value", { ascending: false });

      if (couponsError) return [];

      return (couponsData || []).map(coupon => ({
        ...coupon,
        store: storeMap.get(coupon.store_id)!,
      })).filter(c => c.store) as CouponWithStore[];
    },
    enabled: !!city?.name,
    staleTime: 1000 * 60 * 5,
  });

  // Calculate category counts
  const categoryCounts = useMemo(() => {
    if (!coupons) return {};
    return coupons.reduce((acc, coupon) => {
      const segment = coupon.store?.business_segment;
      if (segment) {
        acc[segment] = (acc[segment] || 0) + 1;
      }
      return acc;
    }, {} as Record<string, number>);
  }, [coupons]);

  // Filter and sort coupons
  const filteredCoupons = useMemo(() => {
    if (!coupons) return [];
    
    return coupons
      .filter(c => {
        // Filter by category/segment
        if (filters.category && c.store?.business_segment !== filters.category) {
          return false;
        }
        
        // Filter by discount type
        if (filters.discountType && c.discount_type !== filters.discountType) {
          return false;
        }
        
        // Filter by usage type
        if (filters.usageType) {
          const couponUsage = c.usage_type || 'online';
          if (couponUsage !== filters.usageType) {
            return false;
          }
        }
        
        // Filter by minimum discount
        if (filters.minDiscount) {
          if (c.discount_type === 'percentage' && c.discount_value < filters.minDiscount) {
            return false;
          }
        }
        
        // Filter: no minimum purchase
        if (filters.hasNoMinPurchase && c.min_purchase_amount && c.min_purchase_amount > 0) {
          return false;
        }
        
        // Filter: max minimum purchase
        if (filters.maxMinPurchase && c.min_purchase_amount && c.min_purchase_amount > filters.maxMinPurchase) {
          return false;
        }
        
        return true;
      })
      .sort((a, b) => {
        switch (filters.sortBy) {
          case 'discount_asc': 
            return a.discount_value - b.discount_value;
          case 'expiring_soon': 
            return new Date(a.valid_until || '9999-12-31').getTime() - new Date(b.valid_until || '9999-12-31').getTime();
          case 'newest':
            return new Date(b.valid_from || 0).getTime() - new Date(a.valid_from || 0).getTime();
          case 'discount_desc':
          default: 
            return b.discount_value - a.discount_value;
        }
      });
  }, [coupons, filters]);

  const handleCopyCode = useCallback(async (e: React.MouseEvent, coupon: CouponWithStore) => {
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(coupon.code);
      setCopiedId(coupon.id);
      const usageMessage = getUsageMessage(coupon.usage_type);
      toast.success("Código copiado!", { description: usageMessage });
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      toast.error("Não foi possível copiar");
    }
  }, []);

  const formatDate = useCallback((dateStr: string | null) => {
    if (!dateStr) return "Sem prazo";
    const date = new Date(dateStr);
    return date.toLocaleDateString("pt-BR", { day: "2-digit", month: "short" });
  }, []);

  const clearAllFilters = useCallback(() => {
    setFilters({});
  }, []);

  const hasActiveFilters = Object.keys(filters).some(k => filters[k as keyof CouponFiltersType] !== undefined);
  const showNoResultsFromFilter = !isLoading && filteredCoupons.length === 0 && coupons && coupons.length > 0;

  return (
    <>
      <SEOHead
        title={`Cupons de Desconto em ${city?.name || "..."} - Vitrine Digital`}
        description={`Encontre os melhores cupons de desconto nas lojas de ${city?.name}. Economize em suas compras!`}
      />

      <MarketplaceHeader />

      <main className="container py-4 pb-24 md:pb-8 space-y-6">
        {/* Header */}
        <div className="flex items-center gap-4">
          <Link to={`/${citySlug}`}>
            <Button variant="ghost" size="icon" className="shrink-0">
              <ChevronLeft className="h-5 w-5" />
            </Button>
          </Link>
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-primary/10 dark:bg-primary/20 rounded-xl">
              <Ticket className="h-6 w-6 text-primary" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-bold">Cupons de Desconto</h1>
              <p className="text-sm text-muted-foreground">
                Aproveite os melhores descontos em {city?.name}
              </p>
            </div>
          </div>
        </div>

        {/* Page Banner */}
        <PageBanner 
          placement="coupons" 
          citySlug={citySlug}
          cityState={city?.state || undefined}
        />

        {/* Main Content with Filters */}
        <div className="flex gap-6">
          {/* Filters Sidebar (Desktop) + Mobile Sheet */}
          <CouponFilters
            filters={filters}
            onFiltersChange={setFilters}
            categoryCounts={categoryCounts}
            totalCoupons={coupons?.length || 0}
            filteredCount={filteredCoupons.length}
          />

          {/* Coupons Content */}
          <div className="flex-1 min-w-0">
            {/* Desktop: Active Filter Chips + Results Counter */}
            <div className="hidden lg:flex items-center justify-between gap-4 mb-4">
              <ActiveFilterChips filters={filters} onFiltersChange={setFilters} categories={categories} />
              <span className="text-sm text-muted-foreground whitespace-nowrap">
                {filteredCoupons.length} {filteredCoupons.length === 1 ? 'cupom encontrado' : 'cupons encontrados'}
              </span>
            </div>

            {/* Loading */}
            {isLoading && (
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                {Array.from({ length: 6 }).map((_, i) => (
                  <Skeleton key={i} className="h-40 rounded-xl" />
                ))}
              </div>
            )}

            {/* Coupons Grid */}
            {!isLoading && filteredCoupons.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                {filteredCoupons.map((coupon) => (
                  <div
                    key={coupon.id}
                    onClick={() => setSelectedCoupon(coupon)}
                    className="bg-primary/5 dark:bg-primary/10 rounded-xl p-4 border border-primary/20 dark:border-primary/30 cursor-pointer hover:shadow-lg hover:border-primary/40 transition-all"
                  >
                    <div className="flex items-start gap-3">
                      {/* Store Logo */}
                      <Link 
                        to={`/${citySlug}/${coupon.store.slug}`}
                        onClick={(e) => e.stopPropagation()}
                        className="flex-shrink-0 w-14 h-14 rounded-lg bg-background border border-border overflow-hidden hover:ring-2 hover:ring-primary transition-all"
                      >
                        {coupon.store.logo_url ? (
                          <img
                            src={coupon.store.logo_url}
                            alt={coupon.store.name}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center">
                            <Store className="h-6 w-6 text-muted-foreground/50" />
                          </div>
                        )}
                      </Link>

                      {/* Coupon Info */}
                      <div className="flex-1 min-w-0">
                        <Link 
                          to={`/${citySlug}/${coupon.store.slug}`}
                          onClick={(e) => e.stopPropagation()}
                          className="text-sm font-medium hover:text-primary transition-colors line-clamp-1"
                        >
                          {coupon.store.name}
                        </Link>
                        
                        <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                          <Badge 
                            className="bg-primary text-primary-foreground hover:bg-primary/90 text-sm font-bold px-2.5"
                          >
                            {coupon.discount_type === "percentage" ? (
                              <><Percent className="h-3.5 w-3.5 mr-1" />{coupon.discount_value}% OFF</>
                            ) : (
                              <><BadgeDollarSign className="h-3.5 w-3.5 mr-1" />{formatCurrency(coupon.discount_value)} OFF</>
                            )}
                          </Badge>
                          
                          {/* Usage Type Badge */}
                          {(!coupon.usage_type || coupon.usage_type === 'online') && (
                            <Badge variant="outline" className="text-[10px] gap-1 text-blue-600 border-blue-200 bg-blue-50 dark:bg-blue-950/30 dark:border-blue-800">
                              <Globe className="w-3 h-3" />
                              Online
                            </Badge>
                          )}
                          {coupon.usage_type === 'in_store' && (
                            <Badge variant="outline" className="text-[10px] gap-1 text-green-600 border-green-200 bg-green-50 dark:bg-green-950/30 dark:border-green-800">
                              <MapPin className="w-3 h-3" />
                              Presencial
                            </Badge>
                          )}
                          {coupon.usage_type === 'both' && (
                            <Badge variant="outline" className="text-[10px] gap-1 text-purple-600 border-purple-200 bg-purple-50 dark:bg-purple-950/30 dark:border-purple-800">
                              <Globe className="w-3 h-3" />
                              Online + Loja
                            </Badge>
                          )}
                          
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            className="h-6 w-6"
                            onClick={(e) => { e.stopPropagation(); setSelectedCoupon(coupon); }}
                          >
                            <Info className="h-3.5 w-3.5 text-muted-foreground" />
                          </Button>
                        </div>

                        {coupon.description && (
                          <p className="text-xs text-muted-foreground mt-2 line-clamp-2">
                            {coupon.description}
                          </p>
                        )}

                        <p className="text-[10px] text-muted-foreground/80 mt-2">
                          {coupon.min_purchase_amount && coupon.min_purchase_amount > 0 ? (
                            <span className="mr-2">Mín. {formatCurrency(coupon.min_purchase_amount)}</span>
                          ) : null}
                          Válido até {formatDate(coupon.valid_until)}
                        </p>
                      </div>
                    </div>

                    {/* Code and Copy Button */}
                    <div className="flex items-center gap-2 mt-4">
                      <div className="flex-1 bg-white dark:bg-background border-2 border-dashed border-primary/30 dark:border-primary/50 rounded-lg px-3 py-2">
                        <span className="font-mono font-bold text-primary">
                          {coupon.code}
                        </span>
                      </div>
                      <Button
                        size="sm"
                        variant={copiedId === coupon.id ? "default" : "outline"}
                        className="gap-1.5"
                        onClick={(e) => handleCopyCode(e, coupon)}
                      >
                        {copiedId === coupon.id ? (
                          <><Check className="h-4 w-4" /> Copiado</>
                        ) : (
                          <><Copy className="h-4 w-4" /> Copiar</>
                        )}
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* No Results from Filters */}
            {showNoResultsFromFilter && (
              <div className="text-center py-16 bg-muted/20 rounded-2xl border border-dashed border-border">
                <Filter className="h-14 w-14 text-muted-foreground/40 mx-auto mb-4" />
                <p className="text-muted-foreground font-medium">
                  Nenhum cupom encontrado com esses filtros
                </p>
                <p className="text-sm text-muted-foreground/70 mt-1">
                  Tente remover alguns filtros ou explorar outras categorias
                </p>
                <Button variant="outline" className="mt-4" onClick={clearAllFilters}>
                  Limpar todos os filtros
                </Button>
              </div>
            )}

            {/* Empty State - No Coupons at All */}
            {!isLoading && (!coupons || coupons.length === 0) && (
              <div className="text-center py-16 bg-muted/20 rounded-2xl border border-dashed border-border">
                <Ticket className="h-14 w-14 text-muted-foreground/40 mx-auto mb-4" />
                <p className="text-muted-foreground font-medium">
                  Nenhum cupom disponível em {city?.name}
                </p>
                <p className="text-sm text-muted-foreground/70 mt-1">
                  Novos cupons serão adicionados em breve
                </p>
                <Link to={`/${citySlug}`}>
                  <Button variant="outline" className="mt-4">
                    Voltar para lojas
                  </Button>
                </Link>
              </div>
            )}
          </div>
        </div>
      </main>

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
        store={selectedCoupon?.store}
        citySlug={citySlug}
        showStoreButton={true}
      />

      {/* Marketplace Footer */}
      <div className="hidden md:block">
        <MarketplaceFooter />
      </div>

      <BottomNavigation />
    </>
  );
}
