import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ChevronRight, Tag } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { MarketplaceProductCard } from "./MarketplaceProductCard";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { sortProductImages } from "@/lib/productUtils";
import { SectionHeader } from "./shared/SectionHeader";
import { QueryErrorState } from "./shared/QueryErrorState";
import { SectionSegmentFilter } from "./SectionSegmentFilter";

interface PromoProduct {
  id: string;
  name: string;
  current_price: number;
  original_price: number | null;
  discount_active: boolean | null;
  image_url: string | null;
  category_name: string | null;
  store_id: string;
  store_name: string;
  store_slug: string;
  store_logo: string | null;
  store_segment: string | null;
}

interface PromoSectionProps {
  cityName: string;
  citySlug: string;
  maxItems?: number;
}

// Number of rows to show before "ver mais" appears
const ROWS_TO_SHOW = 5;

// Hook to detect current grid columns based on screen width
const useGridColumns = () => {
  const [columns, setColumns] = useState(5);

  useEffect(() => {
    const updateColumns = () => {
      const width = window.innerWidth;
      if (width >= 1024) setColumns(5);      // lg: 5 columns
      else if (width >= 768) setColumns(4);  // md: 4 columns
      else if (width >= 640) setColumns(3);  // sm: 3 columns
      else setColumns(2);                     // mobile: 2 columns
    };

    updateColumns();
    window.addEventListener("resize", updateColumns);
    return () => window.removeEventListener("resize", updateColumns);
  }, []);

  return columns;
};

export function PromoSection({ cityName, citySlug, maxItems = 50 }: PromoSectionProps) {
  const navigate = useNavigate();
  const columns = useGridColumns();
  const [selectedSegment, setSelectedSegment] = useState("all");
  const { data: products = [], isLoading, isError, refetch } = useQuery({
    queryKey: ["promo-products", cityName, maxItems],
    queryFn: async () => {
      // First get stores with published profiles
      const { data: storesData } = await supabase
        .from("stores")
        .select(`
          id,
          marketplace_business_profiles(is_published)
        `)
        .eq("city", cityName)
        .eq("is_marketplace_visible", true)
        .or("is_blocked.is.null,is_blocked.eq.false");

      // Filter: include ONLY stores with published marketplace profiles
      const visibleStoreIds = (storesData || [])
        .filter((s: any) => {
          const profile = s.marketplace_business_profiles;
          // marketplace_business_profiles é um array (relacionamento não one-to-one)
          return Array.isArray(profile) && profile.length > 0 && profile[0].is_published === true;
        })
        .map((s: any) => s.id);

      if (visibleStoreIds.length === 0) return [];

      const { data, error } = await supabase
        .from("products")
        .select(`
          id,
          name,
          current_price,
          original_price,
          discount_active,
          product_images (image_url, order_position),
          product_categories (name),
          stores!inner (
            id,
            name,
            slug,
            logo_url,
            city,
            business_segment
          )
        `)
        .eq("is_active", true)
        .eq("discount_active", true)
        .in("store_id", visibleStoreIds)
        .not("original_price", "is", null)
        .order("created_at", { ascending: false })
        .limit(maxItems);

      if (error) {
        console.error("Error loading promo products:", error);
        throw error;
      }

      return (data || []).map((p: any): PromoProduct => {
        const sortedImages = sortProductImages(p.product_images || []);
        return {
          id: p.id,
          name: p.name,
          current_price: p.current_price,
          original_price: p.original_price,
          discount_active: p.discount_active,
          image_url: sortedImages[0]?.image_url || null,
          category_name: p.product_categories?.name || null,
          store_id: p.stores.id,
          store_name: p.stores.name,
          store_slug: p.stores.slug,
          store_logo: p.stores.logo_url,
          store_segment: p.stores.business_segment,
        };
      });
    },
    staleTime: 1000 * 60 * 5,
    gcTime: 1000 * 60 * 10,
    retry: 2,
  });

  // Filter products by selected segment
  const filteredProducts = useMemo(() => {
    if (selectedSegment === "all") return products;
    return products.filter((p) => p.store_segment === selectedSegment);
  }, [products, selectedSegment]);

  // Dynamic limit: 5 rows × current column count
  const initialVisibleItems = ROWS_TO_SHOW * columns;

  // Show only initial visible items (5 rows)
  const visibleProducts = useMemo(() => {
    if (filteredProducts.length <= initialVisibleItems) {
      return filteredProducts;
    }
    return filteredProducts.slice(0, initialVisibleItems);
  }, [filteredProducts, initialVisibleItems]);

  const hasMoreProducts = filteredProducts.length > initialVisibleItems;
  const remainingCount = filteredProducts.length - initialVisibleItems;

  if (isLoading) {
    return (
      <section className="py-6">
        <div className="flex items-center gap-2 mb-4">
          <Skeleton className="h-6 w-6 rounded-full" />
          <Skeleton className="h-6 w-40" />
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="space-y-2">
              <Skeleton className="aspect-square w-full rounded-xl" />
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-4 w-1/2" />
            </div>
          ))}
        </div>
      </section>
    );
  }

  if (isError) {
    return (
      <section className="space-y-4">
        <SectionHeader
          icon={Tag}
          iconBgColor="from-primary/10 to-primary/5"
          iconColor="text-primary"
          title="Ofertas Especiais"
          subtitle="Descontos imperdíveis para você"
        />
        <QueryErrorState
          variant="inline"
          title="Erro ao carregar ofertas"
          description="Não foi possível buscar as promoções."
          onRetry={() => refetch()}
        />
      </section>
    );
  }

  if (products.length === 0) return null;

  // Don't show section if no products after filtering
  if (filteredProducts.length === 0 && selectedSegment !== "all") {
    // Reset to all if filtered results are empty
    setSelectedSegment("all");
    return null;
  }

  return (
    <section className="space-y-4">
      {/* Section Header */}
      <div className="flex items-center justify-between">
        <SectionHeader
          icon={Tag}
          iconBgColor="from-primary/10 to-primary/5"
          iconColor="text-primary"
          title="Ofertas Especiais"
          subtitle="Descontos imperdíveis para você"
        />
        <Button 
          variant="ghost" 
          size="sm" 
          className="text-primary gap-1"
          onClick={() => navigate(`/${citySlug}/promocoes`)}
        >
          Ver mais
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>

      <SectionSegmentFilter
        selectedSegment={selectedSegment}
        onSelectSegment={setSelectedSegment}
      />

      {/* Products Grid - 5 columns on desktop */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 sm:gap-4">
        {visibleProducts.map((product) => (
          <MarketplaceProductCard
            key={product.id}
            productId={product.id}
            productName={product.name}
            productImage={product.image_url || undefined}
            currentPrice={product.current_price}
            originalPrice={product.original_price || undefined}
            discountActive={product.discount_active || false}
            storeName={product.store_name}
            storeSlug={product.store_slug}
            storeLogo={product.store_logo || undefined}
            citySlug={citySlug}
            categoryName={product.category_name || undefined}
          />
        ))}
      </div>

      {/* Subtle "Ver mais" button when there are more products */}
      {hasMoreProducts && (
        <div className="flex justify-center pt-2">
          <button
            onClick={() => navigate(`/${citySlug}/promocoes`)}
            className="group flex items-center gap-2 px-4 py-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            <span>Ver mais {remainingCount} ofertas</span>
            <ChevronRight className="h-4 w-4 group-hover:translate-x-0.5 transition-transform" />
          </button>
        </div>
      )}
    </section>
  );
}
