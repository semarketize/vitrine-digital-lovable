import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useUnifiedAuth } from "@/hooks/useUnifiedAuth";
import { toast } from "sonner";
import { useMemo, useCallback } from "react";

interface Favorite {
  id: string;
  customer_id: string;
  product_id: string | null;
  store_id: string | null;
  created_at: string;
}

export function useFavorites() {
  const { userId, isAuthenticated } = useUnifiedAuth();
  const queryClient = useQueryClient();

  const { data: favorites = [], isLoading } = useQuery({
    queryKey: ["favorites", userId],
    queryFn: async () => {
      try {
        if (!userId) return [];
        
        const { data, error } = await supabase
          .from("customer_favorites")
          .select("*")
          .eq("customer_id", userId);
        
        if (error) {
          console.warn("[useFavorites] Error fetching favorites:", error.message);
          return [];
        }
        return data as Favorite[];
      } catch (err) {
        console.warn("[useFavorites] Exception:", err);
        return [];
      }
    },
    enabled: isAuthenticated && !!userId,
    staleTime: 1000 * 60 * 5, // 5 minutes cache
    retry: 2,
  });

  // O(1) lookup maps for instant checking
  const { productFavoritesMap, storeFavoritesMap } = useMemo(() => {
    const productMap = new Map<string, Favorite>();
    const storeMap = new Map<string, Favorite>();
    
    // Garantir que favorites é um array válido
    const safeFavorites = Array.isArray(favorites) ? favorites : [];
    
    safeFavorites.forEach(fav => {
      if (fav?.product_id) productMap.set(fav.product_id, fav);
      if (fav?.store_id) storeMap.set(fav.store_id, fav);
    });
    
    return { productFavoritesMap: productMap, storeFavoritesMap: storeMap };
  }, [favorites]);

  // O(1) lookup instead of O(n) array search
  const isFavorited = useCallback((productId?: string, storeId?: string): boolean => {
    if (!isAuthenticated) return false;
    if (productId) return productFavoritesMap.has(productId);
    if (storeId) return storeFavoritesMap.has(storeId);
    return false;
  }, [isAuthenticated, productFavoritesMap, storeFavoritesMap]);

  const toggleFavoriteMutation = useMutation({
    mutationFn: async ({ productId, storeId }: { productId?: string; storeId?: string }) => {
      if (!userId) throw new Error("Usuário não autenticado");
      
      const isCurrentlyFavorited = isFavorited(productId, storeId);
      
      if (isCurrentlyFavorited) {
        let query = supabase
          .from("customer_favorites")
          .delete()
          .eq("customer_id", userId);
        
        if (productId) {
          query = query.eq("product_id", productId);
        } else if (storeId) {
          query = query.eq("store_id", storeId);
        }
        
        const { error } = await query;
        if (error) throw error;
        return { action: "removed" as const, productId, storeId };
      } else {
        const insertData: { customer_id: string; product_id?: string; store_id?: string } = {
          customer_id: userId,
        };
        
        if (productId) {
          insertData.product_id = productId;
        } else if (storeId) {
          insertData.store_id = storeId;
        }
        
        const { data, error } = await supabase
          .from("customer_favorites")
          .insert(insertData)
          .select()
          .single();
        
        if (error) throw error;
        return { action: "added" as const, productId, storeId, favorite: data };
      }
    },
    // Optimistic update for instant UI feedback
    onMutate: async ({ productId, storeId }) => {
      await queryClient.cancelQueries({ queryKey: ["favorites", userId] });
      
      const previousFavorites = queryClient.getQueryData<Favorite[]>(["favorites", userId]);
      const isCurrentlyFavorited = isFavorited(productId, storeId);
      
      queryClient.setQueryData<Favorite[]>(["favorites", userId], (old = []) => {
        if (isCurrentlyFavorited) {
          // Remove optimistically
          return old.filter(f => {
            if (productId) return f.product_id !== productId;
            if (storeId) return f.store_id !== storeId;
            return true;
          });
        } else {
          // Add optimistically with temp ID
          const tempFavorite: Favorite = {
            id: `temp-${Date.now()}`,
            customer_id: userId!,
            product_id: productId || null,
            store_id: storeId || null,
            created_at: new Date().toISOString(),
          };
          return [...old, tempFavorite];
        }
      });
      
      return { previousFavorites };
    },
    onError: (err, variables, context) => {
      // Rollback on error
      if (context?.previousFavorites) {
        queryClient.setQueryData(["favorites", userId], context.previousFavorites);
      }
      toast.error("Erro ao atualizar favoritos");
    },
    onSuccess: (result) => {
      if (result.action === "added") {
        toast.success("Adicionado aos favoritos!");
      } else {
        toast.success("Removido dos favoritos");
      }
    },
    onSettled: () => {
      // Refetch to sync with server
      queryClient.invalidateQueries({ queryKey: ["favorites", userId] });
    },
  });

  const toggleFavorite = useCallback((productId?: string, storeId?: string) => {
    toggleFavoriteMutation.mutate({ productId, storeId });
  }, [toggleFavoriteMutation]);

  const productFavorites = useMemo(() => {
    const safeFavorites = Array.isArray(favorites) ? favorites : [];
    return safeFavorites.filter(f => f?.product_id !== null);
  }, [favorites]);
  
  const storeFavorites = useMemo(() => {
    const safeFavorites = Array.isArray(favorites) ? favorites : [];
    return safeFavorites.filter(f => f?.store_id !== null);
  }, [favorites]);

  return {
    favorites,
    productFavorites,
    storeFavorites,
    isLoading,
    isFavorited,
    toggleFavorite,
    isToggling: toggleFavoriteMutation.isPending,
  };
}
