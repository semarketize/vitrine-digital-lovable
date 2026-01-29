import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useFavorites } from "@/hooks/useFavorites";
import { useViewHistory } from "@/hooks/useViewHistory";
import { useContentPreferences } from "@/hooks/useContentPreferences";
import { useMemo } from "react";

interface UseRecommendationsOptions {
  storeId?: string;
  excludeProductIds?: string[];
  limit?: number;
  enabled?: boolean;
}

interface RecommendedProduct {
  id: string;
  name: string;
  current_price: number;
  original_price: number | null;
  discount_active: boolean;
  store_id: string;
  category_id: string | null;
  rating_average: number | null;
  product_images: { image_url: string; order_position: number }[];
  stores?: { name: string; slug: string } | null;
}

export function useRecommendations(options: UseRecommendationsOptions = {}) {
  const { storeId, excludeProductIds = [], limit = 8, enabled = true } = options;

  const { productFavorites, storeFavorites } = useFavorites();
  const { recentProductIds, viewedCategories, viewedStores } = useViewHistory();
  const { preferences: contentPreferences } = useContentPreferences();

  // Get category IDs from favorites
  const favoriteCategoryIds = useMemo(() => {
    const safeArray = Array.isArray(productFavorites) ? productFavorites : [];
    return safeArray.map((f) => f.product_id).filter(Boolean);
  }, [productFavorites]);

  const favoriteStoreIds = useMemo(() => {
    const safeArray = Array.isArray(storeFavorites) ? storeFavorites : [];
    return safeArray.map((f) => f.store_id).filter(Boolean);
  }, [storeFavorites]);

  // Fetch recently viewed products with full details
  const { data: recentlyViewedProducts = [], isLoading: isLoadingRecent } = useQuery({
    queryKey: ["recently-viewed-products", recentProductIds.slice(0, 8), storeId],
    queryFn: async () => {
      try {
        if (recentProductIds.length === 0) return [];

        let query = supabase
          .from("products")
          .select(`
            id, name, current_price, original_price, discount_active,
            store_id, category_id, rating_average,
            product_images(image_url, order_position),
            stores!inner(name, slug, is_marketplace_visible, is_blocked, marketplace_business_profiles(is_published))
          `)
          .in("id", recentProductIds.slice(0, 8))
          .eq("is_active", true)
          .eq("stores.is_marketplace_visible", true)
          .or("is_blocked.is.null,is_blocked.eq.false", { referencedTable: "stores" });

        // Filter by store when inside a specific store page
        if (storeId) {
          query = query.eq("store_id", storeId);
        }

        const { data, error } = await query;
        if (error) {
          console.warn("[useRecommendations] Error fetching recently viewed:", error.message);
          return [];
        }

        // Filter: include ONLY products from stores with published marketplace profiles
        // Also validate product data
        const filtered = (data || []).filter((p: any) => {
          if (!p || !p.id || typeof p.current_price !== "number") return false;
          // Se estamos dentro de uma loja específica (storeId fornecido), 
          // NÃO verificar marketplace profile - mostrar produtos da loja mesmo sem perfil publicado
          if (storeId) return true;
          // Para o marketplace geral, exigir perfil publicado
          const profile = p.stores?.marketplace_business_profiles;
          const profileArray = Array.isArray(profile) ? profile : (profile ? [profile] : []);
          return profileArray.length > 0 && profileArray[0]?.is_published === true;
        });

        // Sort by view order (most recent first)
        return filtered.sort((a: any, b: any) => {
          const indexA = recentProductIds.indexOf(a.id);
          const indexB = recentProductIds.indexOf(b.id);
          return indexA - indexB;
        }) as RecommendedProduct[];
      } catch (err) {
        console.warn("[useRecommendations] Exception in recently viewed query:", err);
        return [];
      }
    },
    enabled: enabled && recentProductIds.length > 0,
    staleTime: 1000 * 60 * 5,
    retry: 2,
  });

  // Fetch products based on favorites (same category as favorited products)
  const { data: basedOnFavorites = [], isLoading: isLoadingFavorites } = useQuery({
    queryKey: ["based-on-favorites", favoriteCategoryIds, storeId, excludeProductIds],
    queryFn: async () => {
      try {
        if (favoriteCategoryIds.length === 0) return [];

        // First get categories of favorited products
        const { data: favoriteProducts, error: favError } = await supabase
          .from("products")
          .select("category_id")
          .in("id", favoriteCategoryIds)
          .not("category_id", "is", null);

        if (favError) {
          console.warn("[useRecommendations] Error fetching favorite categories:", favError.message);
          return [];
        }

        const categoryIds = [...new Set((favoriteProducts || []).map((p) => p.category_id).filter(Boolean))];

        if (categoryIds.length === 0) return [];

        let query = supabase
          .from("products")
          .select(`
            id, name, current_price, original_price, discount_active,
            store_id, category_id, rating_average,
            product_images(image_url, order_position),
            stores!inner(name, slug, is_marketplace_visible, is_blocked, marketplace_business_profiles(is_published))
          `)
          .in("category_id", categoryIds)
          .eq("is_active", true)
          .eq("stores.is_marketplace_visible", true)
          .or("is_blocked.is.null,is_blocked.eq.false", { referencedTable: "stores" })
          .not("id", "in", `(${[...favoriteCategoryIds, ...excludeProductIds].join(",")})`)
          .order("rating_average", { ascending: false, nullsFirst: false })
          .limit(limit * 2);

        if (storeId) {
          query = query.eq("store_id", storeId);
        }

        const { data, error } = await query;
        if (error) {
          console.warn("[useRecommendations] Error fetching based on favorites:", error.message);
          return [];
        }

        // Filter and validate
        const filtered = (data || []).filter((p: any) => {
          if (!p || !p.id || typeof p.current_price !== "number") return false;
          // Se estamos dentro de uma loja específica (storeId fornecido), 
          // NÃO verificar marketplace profile - mostrar produtos da loja mesmo sem perfil publicado
          if (storeId) return true;
          // Para o marketplace geral, exigir perfil publicado
          const profile = p.stores?.marketplace_business_profiles;
          const profileArray = Array.isArray(profile) ? profile : (profile ? [profile] : []);
          return profileArray.length > 0 && profileArray[0]?.is_published === true;
        }).slice(0, limit);

        return filtered as RecommendedProduct[];
      } catch (err) {
        console.warn("[useRecommendations] Exception in favorites query:", err);
        return [];
      }
    },
    enabled: enabled && favoriteCategoryIds.length > 0,
    staleTime: 1000 * 60 * 5,
    retry: 2,
  });

  // Fetch "You might like" recommendations
  const { data: recommendedProducts = [], isLoading: isLoadingRecommended } = useQuery({
    queryKey: [
      "recommended-products",
      viewedCategories,
      favoriteStoreIds,
      storeId,
      excludeProductIds,
    ],
    queryFn: async () => {
      try {
        // Combine signals: viewed categories + favorite stores
        const allCategories = [...new Set(viewedCategories)];
        const allStores = [...new Set([...favoriteStoreIds, ...viewedStores])];

        let query = supabase
          .from("products")
          .select(`
            id, name, current_price, original_price, discount_active,
            store_id, category_id, rating_average,
            product_images(image_url, order_position),
            stores!inner(name, slug, is_marketplace_visible, is_blocked, marketplace_business_profiles(is_published))
          `)
          .eq("is_active", true)
          .eq("stores.is_marketplace_visible", true)
          .or("is_blocked.is.null,is_blocked.eq.false", { referencedTable: "stores" })
          .order("rating_average", { ascending: false, nullsFirst: false })
          .order("created_at", { ascending: false })
          .limit(limit * 3);

        // Filter by store if specified
        if (storeId) {
          query = query.eq("store_id", storeId);
        } else if (allStores.length > 0) {
          query = query.in("store_id", allStores.slice(0, 10));
        }

        // Filter by categories if we have them
        if (allCategories.length > 0) {
          query = query.in("category_id", allCategories.slice(0, 10));
        }

        const { data, error } = await query;
        if (error) {
          console.warn("[useRecommendations] Error fetching recommendations:", error.message);
          return [];
        }

        // Filter and validate
        const excludeSet = new Set([...recentProductIds, ...excludeProductIds]);
        const filtered = (data || [])
          .filter((p: any) => {
            if (!p || !p.id || typeof p.current_price !== "number") return false;
            if (excludeSet.has(p.id)) return false;
            // Se estamos dentro de uma loja específica (storeId fornecido), 
            // NÃO verificar marketplace profile - mostrar produtos da loja mesmo sem perfil publicado
            if (storeId) return true;
            // Para o marketplace geral, exigir perfil publicado
            const profile = p.stores?.marketplace_business_profiles;
            const profileArray = Array.isArray(profile) ? profile : (profile ? [profile] : []);
            return profileArray.length > 0 && profileArray[0]?.is_published === true;
          })
          .map((p) => ({
            ...p,
            _score: calculateRelevanceScore(p, {
              viewedCategories: allCategories,
              favoriteStores: favoriteStoreIds as string[],
              initialPreferences: contentPreferences.preferredCategories,
            }),
          }))
          .sort((a, b) => b._score - a._score)
          .slice(0, limit);

        return filtered as RecommendedProduct[];
      } catch (err) {
        console.warn("[useRecommendations] Exception in recommendations query:", err);
        return [];
      }
    },
    enabled: enabled && (viewedCategories.length > 0 || favoriteStoreIds.length > 0),
    staleTime: 1000 * 60 * 5,
    retry: 2,
  });

  const isLoading = isLoadingRecent || isLoadingFavorites || isLoadingRecommended;

  return {
    recentlyViewedProducts,
    basedOnFavorites,
    recommendedProducts,
    isLoading,
    hasRecentlyViewed: recentlyViewedProducts.length > 0,
    hasBasedOnFavorites: basedOnFavorites.length > 0,
    hasRecommendations: recommendedProducts.length > 0,
  };
}

function calculateRelevanceScore(
  product: any,
  preferences: {
    viewedCategories: string[];
    favoriteStores: string[];
    initialPreferences?: string[];
  }
): number {
  let score = 0;

  // +5 if category is in initial preferences (highest weight - user explicitly chose this)
  if (
    product.category_id &&
    preferences.initialPreferences?.length &&
    preferences.initialPreferences.includes(product.category_id)
  ) {
    score += 5;
  }

  // +3 if same category as viewed
  if (product.category_id && preferences.viewedCategories.includes(product.category_id)) {
    score += 3;
  }

  // +2 if from a favorite store
  if (product.store_id && preferences.favoriteStores.includes(product.store_id)) {
    score += 2;
  }

  // +0.5 per rating star
  score += (product.rating_average || 0) * 0.5;

  // +1 for products with images
  if (product.product_images?.length > 0) {
    score += 1;
  }

  // +0.5 for discounted products
  if (product.discount_active && product.original_price > product.current_price) {
    score += 0.5;
  }

  return score;
}
