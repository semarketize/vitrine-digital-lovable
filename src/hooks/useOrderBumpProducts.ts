import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

interface OrderBumpProduct {
  id: string;
  name: string;
  current_price: number;
  original_price: number | null;
  discount_active: boolean;
  has_variants: boolean;
  variant_settings: any;
  category_id: string | null;
  rating_average: number | null;
  product_images: { image_url: string; order_position: number }[];
}

interface UseOrderBumpProductsProps {
  storeId: string | undefined;
  cartProductIds: string[];
  cartCategoryIds: (string | null)[];
}

export function useOrderBumpProducts({
  storeId,
  cartProductIds,
  cartCategoryIds,
}: UseOrderBumpProductsProps) {
  // Defensive check for cartCategoryIds array
  const safeCategories = Array.isArray(cartCategoryIds) ? cartCategoryIds : [];
  const validCategoryIds = safeCategories.filter(Boolean) as string[];

  return useQuery({
    queryKey: ["order-bump-products", storeId, cartProductIds, validCategoryIds],
    enabled: !!storeId && cartProductIds.length > 0,
    staleTime: 1000 * 60 * 5, // 5 minutes
    queryFn: async (): Promise<OrderBumpProduct[]> => {
      if (!storeId) return [];

      // Strategy: Prioritize promotional products, then best rated
      // Only fetch products NOT in cart
      
      // Query 1: Promotional products first (highest conversion potential)
      const { data: promoProducts } = await supabase
        .from("products")
        .select(`
          id, name, current_price, original_price, discount_active,
          has_variants, variant_settings, category_id, rating_average,
          product_images(image_url, order_position)
        `)
        .eq("store_id", storeId)
        .eq("is_active", true)
        .eq("discount_active", true)
        .order("rating_average", { ascending: false, nullsFirst: false })
        .limit(4);
      
      const promos = (promoProducts || [])
        .filter(p => !cartProductIds.includes(p.id))
        .map(p => ({
          ...p,
          product_images: p.product_images?.sort((a, b) => 
            (a.order_position || 0) - (b.order_position || 0)
          ) || []
        })) as OrderBumpProduct[];

      // If we have 4 promo products, we're done
      if (promos.length >= 4) {
        return promos.slice(0, 4);
      }

      // Query 2: Fill remaining spots with best rated products
      const excludeIds = [...cartProductIds, ...promos.map(p => p.id)];
      const remaining = 4 - promos.length;
      
      const { data: bestRated } = await supabase
        .from("products")
        .select(`
          id, name, current_price, original_price, discount_active,
          has_variants, variant_settings, category_id, rating_average,
          product_images(image_url, order_position)
        `)
        .eq("store_id", storeId)
        .eq("is_active", true)
        .order("rating_average", { ascending: false, nullsFirst: false })
        .limit(remaining + excludeIds.length); // Fetch extra to account for filtering
      
      const rated = (bestRated || [])
        .filter(p => !excludeIds.includes(p.id))
        .slice(0, remaining)
        .map(p => ({
          ...p,
          product_images: p.product_images?.sort((a, b) => 
            (a.order_position || 0) - (b.order_position || 0)
          ) || []
        })) as OrderBumpProduct[];

      return [...promos, ...rated].slice(0, 4);
    },
  });
}
