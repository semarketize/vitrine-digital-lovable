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
  const validCategoryIds = cartCategoryIds.filter(Boolean) as string[];

  return useQuery({
    queryKey: ["order-bump-products", storeId, cartProductIds, validCategoryIds],
    enabled: !!storeId && cartProductIds.length > 0,
    staleTime: 1000 * 60 * 5, // 5 minutes
    queryFn: async (): Promise<OrderBumpProduct[]> => {
      if (!storeId) return [];

      // Query 1: Same category products (higher relevance)
      let sameCategoryProducts: OrderBumpProduct[] = [];
      
      if (validCategoryIds.length > 0) {
        const { data: sameCategory } = await supabase
          .from("products")
          .select(`
            id, name, current_price, original_price, discount_active,
            has_variants, variant_settings, category_id, rating_average,
            product_images(image_url, order_position)
          `)
          .eq("store_id", storeId)
          .eq("is_active", true)
          .in("category_id", validCategoryIds)
          .order("discount_active", { ascending: false })
          .order("rating_average", { ascending: false, nullsFirst: false })
          .limit(6);
        
        sameCategoryProducts = (sameCategory || [])
          .filter(p => !cartProductIds.includes(p.id))
          .map(p => ({
            ...p,
            product_images: p.product_images?.sort((a, b) => 
              (a.order_position || 0) - (b.order_position || 0)
            ) || []
          })) as OrderBumpProduct[];
      }

      // Query 2: Promotional products from store (if not enough from same category)
      let promoProducts: OrderBumpProduct[] = [];
      
      if (sameCategoryProducts.length < 4) {
        const excludeIds = [...cartProductIds, ...sameCategoryProducts.map(p => p.id)];
        
        const { data: promos } = await supabase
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
        
        promoProducts = (promos || [])
          .filter(p => !excludeIds.includes(p.id))
          .map(p => ({
            ...p,
            product_images: p.product_images?.sort((a, b) => 
              (a.order_position || 0) - (b.order_position || 0)
            ) || []
          })) as OrderBumpProduct[];
      }

      // Query 3: Best rated products (fallback)
      let bestRatedProducts: OrderBumpProduct[] = [];
      const currentTotal = sameCategoryProducts.length + promoProducts.length;
      
      if (currentTotal < 4) {
        const excludeIds = [
          ...cartProductIds, 
          ...sameCategoryProducts.map(p => p.id),
          ...promoProducts.map(p => p.id)
        ];
        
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
          .limit(4 - currentTotal);
        
        bestRatedProducts = (bestRated || [])
          .filter(p => !excludeIds.includes(p.id))
          .map(p => ({
            ...p,
            product_images: p.product_images?.sort((a, b) => 
              (a.order_position || 0) - (b.order_position || 0)
            ) || []
          })) as OrderBumpProduct[];
      }

      // Combine and dedupe
      const combined = [...sameCategoryProducts, ...promoProducts, ...bestRatedProducts];
      const uniqueProducts = combined.filter(
        (product, index, self) => 
          index === self.findIndex(p => p.id === product.id)
      );

      return uniqueProducts.slice(0, 6);
    },
  });
}
