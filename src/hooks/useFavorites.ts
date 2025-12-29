import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useUnifiedAuth } from "@/hooks/useUnifiedAuth";
import { toast } from "sonner";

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
      if (!userId) return [];
      
      const { data, error } = await supabase
        .from("customer_favorites")
        .select("*")
        .eq("customer_id", userId);
      
      if (error) throw error;
      return data as Favorite[];
    },
    enabled: isAuthenticated && !!userId,
  });

  const isFavorited = (productId?: string, storeId?: string): boolean => {
    if (!isAuthenticated) return false;
    
    if (productId) {
      return favorites.some(f => f.product_id === productId);
    }
    if (storeId) {
      return favorites.some(f => f.store_id === storeId);
    }
    return false;
  };

  const toggleFavoriteMutation = useMutation({
    mutationFn: async ({ productId, storeId }: { productId?: string; storeId?: string }) => {
      if (!userId) throw new Error("Usuário não autenticado");
      
      const isCurrentlyFavorited = isFavorited(productId, storeId);
      
      if (isCurrentlyFavorited) {
        // Remove favorite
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
        return { action: "removed" };
      } else {
        // Add favorite
        const insertData: { customer_id: string; product_id?: string; store_id?: string } = {
          customer_id: userId,
        };
        
        if (productId) {
          insertData.product_id = productId;
        } else if (storeId) {
          insertData.store_id = storeId;
        }
        
        const { error } = await supabase
          .from("customer_favorites")
          .insert(insertData);
        
        if (error) throw error;
        return { action: "added" };
      }
    },
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: ["favorites", userId] });
      if (result.action === "added") {
        toast.success("Adicionado aos favoritos!");
      } else {
        toast.success("Removido dos favoritos");
      }
    },
    onError: () => {
      toast.error("Erro ao atualizar favoritos");
    },
  });

  const toggleFavorite = (productId?: string, storeId?: string) => {
    toggleFavoriteMutation.mutate({ productId, storeId });
  };

  const productFavorites = favorites.filter(f => f.product_id !== null);
  const storeFavorites = favorites.filter(f => f.store_id !== null);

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
