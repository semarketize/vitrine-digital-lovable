import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useUnifiedAuth } from "@/hooks/useUnifiedAuth";
import { useViewHistory } from "@/hooks/useViewHistory";
import { useFavorites } from "@/hooks/useFavorites";
import { useContentPreferences } from "@/hooks/useContentPreferences";

interface Product {
  id: string;
  [key: string]: any;
}

interface UseSmartRankingOptions {
  enabled?: boolean;
  cityName?: string;
  minProductsForAI?: number;
}

/**
 * Hook that uses AI to intelligently rank products based on user context.
 * Returns products in AI-determined order, with silent fallback to original order.
 */
export function useSmartRanking<T extends Product>(
  products: T[] | undefined,
  options: UseSmartRankingOptions = {}
) {
  const { enabled = true, cityName = "", minProductsForAI = 4 } = options;
  
  const { isAuthenticated, userId } = useUnifiedAuth();
  const { recentProductIds } = useViewHistory();
  const { productFavorites } = useFavorites();
  const { preferences, isLoading: prefsLoading } = useContentPreferences();

  // Check if we have enough user context to benefit from AI ranking
  const hasUserContext = useMemo(() => {
    if (!isAuthenticated) return false;
    
    const hasViewHistory = recentProductIds.length >= 2;
    const hasPreferences = (preferences?.preferredCategories?.length || 0) > 0;
    const hasFavorites = productFavorites.length > 0;
    
    return hasViewHistory || hasPreferences || hasFavorites;
  }, [isAuthenticated, recentProductIds, preferences, productFavorites]);

  // Extract product IDs for the query key
  const productIds = useMemo(() => {
    return products?.map(p => p.id) || [];
  }, [products]);

  // Create a stable key for the query based on first few product IDs
  const queryKeyProducts = useMemo(() => {
    return productIds.slice(0, 5).join(",");
  }, [productIds]);

  // Query for AI ranking
  const { data: rankedIds, isLoading: isRankingLoading } = useQuery({
    queryKey: [
      "smart-ranking",
      userId,
      cityName,
      queryKeyProducts,
      recentProductIds.slice(0, 5).join(","),
    ],
    queryFn: async () => {
      const { data, error } = await supabase.functions.invoke("ai-smart-ranking", {
        body: {
          productIds,
          userContext: {
            viewHistory: recentProductIds.slice(0, 10),
            preferredCategories: preferences?.preferredCategories || [],
            favoriteProducts: (Array.isArray(productFavorites) ? productFavorites : [])
              .map(f => f.product_id)
              .filter(Boolean),
            cityName,
          },
        },
      });

      if (error) {
        console.warn("Smart ranking failed, using original order:", error.message);
        return null;
      }

      return data?.rankedProductIds as string[] | null;
    },
    enabled: 
      enabled && 
      hasUserContext && 
      !prefsLoading &&
      productIds.length >= minProductsForAI,
    staleTime: 1000 * 60 * 10, // Cache for 10 minutes
    gcTime: 1000 * 60 * 30, // Keep in memory for 30 minutes
    retry: false, // Don't retry on failure, just use fallback
  });

  // Reorder products based on AI ranking
  const rankedProducts = useMemo(() => {
    if (!products || !Array.isArray(products) || products.length === 0) return products;
    if (!rankedIds || rankedIds.length === 0) return products;

    // Create a map for O(1) lookup
    const productMap = new Map(products.map(p => [p.id, p]));
    
    // Build ranked array
    const ranked: T[] = [];
    for (const id of rankedIds) {
      const product = productMap.get(id);
      if (product) {
        ranked.push(product);
        productMap.delete(id); // Remove to track what's left
      }
    }
    
    // Add any products not in the ranking (shouldn't happen, but safety)
    for (const product of productMap.values()) {
      ranked.push(product);
    }

    return ranked;
  }, [products, rankedIds]);

  return {
    products: rankedProducts,
    isRanking: isRankingLoading && hasUserContext,
    isAIRanked: !!rankedIds && rankedIds.length > 0,
  };
}
