import { memo, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Sparkles, ChevronRight } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { MarketplaceProductCard } from "./MarketplaceProductCard";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { sortProductImages } from "@/lib/productUtils";
import { SectionHeader } from "./shared/SectionHeader";
import { useContentPreferences } from "@/hooks/useContentPreferences";
import { mapCategoryIdsToSegments } from "@/lib/categoryMapping";
import { HorizontalScroll } from "./shared/HorizontalScroll";

interface PersonalizedProduct {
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

interface PersonalizedSectionProps {
  cityName: string;
  citySlug: string;
  maxItems?: number;
}

export const PersonalizedSection = memo(function PersonalizedSection({
  cityName,
  citySlug,
  maxItems = 12,
}: PersonalizedSectionProps) {
  const navigate = useNavigate();
  const { preferences, isLoading: isPrefsLoading } = useContentPreferences();

  // Map category IDs to segments
  const preferredSegments = useMemo(
    () => mapCategoryIdsToSegments(preferences.preferredCategories),
    [preferences.preferredCategories]
  );

  // Only fetch if user has preferences
  const { data: products = [], isLoading: isProductsLoading } = useQuery({
    queryKey: ["personalized-products", cityName, preferredSegments, maxItems],
    queryFn: async () => {
      if (preferredSegments.length === 0) return [];

      // First get stores with published profiles and matching segments
      const { data: storesData } = await supabase
        .from("stores")
        .select(`
          id,
          business_segment,
          marketplace_business_profiles(is_published)
        `)
        .eq("city", cityName)
        .eq("is_marketplace_visible", true)
        .in("business_segment", preferredSegments)
        .or("is_blocked.is.null,is_blocked.eq.false");

      // Filter: include ONLY stores with published marketplace profiles
      const visibleStoreIds = (storesData || [])
        .filter((s: any) => {
          const profile = s.marketplace_business_profiles;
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
          rating_average,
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
        .in("store_id", visibleStoreIds)
        .order("discount_active", { ascending: false })
        .order("rating_average", { ascending: false, nullsFirst: false })
        .order("created_at", { ascending: false })
        .limit(maxItems);

      if (error) {
        console.error("Error loading personalized products:", error);
        throw error;
      }

      return (data || []).map((p: any): PersonalizedProduct => {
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
    enabled: preferredSegments.length > 0,
    staleTime: 1000 * 60 * 5,
    gcTime: 1000 * 60 * 10,
  });

  // Don't show section if no preferences or no products
  if (isPrefsLoading || preferredSegments.length === 0) return null;
  if (isProductsLoading) {
    return (
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <Skeleton className="h-6 w-6 rounded-full" />
          <Skeleton className="h-6 w-32" />
        </div>
        <div className="flex gap-4 overflow-hidden">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="min-w-[160px] aspect-square rounded-xl" />
          ))}
        </div>
      </section>
    );
  }

  if (products.length === 0) return null;

  // Create subtitle with preferred segment names (max 3)
  const segmentsList = preferredSegments.slice(0, 3).join(", ");
  const subtitle = preferredSegments.length > 3
    ? `${segmentsList} e mais`
    : segmentsList;

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between">
        <SectionHeader
          icon={Sparkles}
          iconBgColor="from-amber-500/20 to-orange-500/10"
          iconColor="text-amber-600"
          title="Para Você"
          subtitle={`Baseado nos seus interesses: ${subtitle}`}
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

      <HorizontalScroll>
        {products.map((product) => (
          <div key={product.id} className="min-w-[160px] sm:min-w-[180px] max-w-[200px]">
            <MarketplaceProductCard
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
              isPersonalized
            />
          </div>
        ))}
      </HorizontalScroll>
    </section>
  );
});
