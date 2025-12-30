import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export function useAdminStore() {
  const { data: user, isLoading: isLoadingUser, error: userError } = useQuery({
    queryKey: ["user"],
    queryFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");
      return user;
    },
  });

  const { data: store, isLoading: isLoadingStore, error: storeError, refetch: refetchStore } = useQuery({
    queryKey: ["store", user?.id],
    enabled: !!user?.id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("stores")
        .select("*")
        .eq("user_id", user!.id)
        .maybeSingle();
      
      if (error) throw error;
      return data;
    },
  });

  return {
    user,
    store,
    isLoading: isLoadingUser || isLoadingStore,
    isLoadingUser,
    isLoadingStore,
    error: userError || storeError,
    hasStore: !!store,
    refetchStore,
  };
}
