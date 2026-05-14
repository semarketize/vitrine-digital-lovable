import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useQuery } from "@tanstack/react-query";
import type { Customer } from "./useCustomerAuth";

interface Store {
  id: string;
  name: string;
  slug: string;
  user_id: string;
}

interface UnifiedAuthResult {
  userId: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  
  // User data
  customer: Customer | null;
  store: Store | null;
  
  // Type flags
  isCustomer: boolean;
  isStoreOwner: boolean;
  
  // Display data
  displayName: string | null;
  userEmail: string | null;
}

export const useUnifiedAuth = (): UnifiedAuthResult => {
  const [userId, setUserId] = useState<string | null>(null);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUserId(session?.user?.id || null);
      setUserEmail(session?.user?.email || null);
      setIsLoading(false);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUserId(session?.user?.id || null);
      setUserEmail(session?.user?.email || null);
      setIsLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  // Check if user is a customer
  const { data: customer, isLoading: isLoadingCustomer } = useQuery({
    queryKey: ["customer", userId],
    queryFn: async () => {
      if (!userId) return null;
      
      const { data, error } = await supabase
        .from("customers")
        .select("*")
        .eq("id", userId)
        .maybeSingle();

      if (error) throw error;
      return data as Customer | null;
    },
    enabled: !!userId,
    retry: 2,
  });

  // Check if user is a store owner
  const { data: store, isLoading: isLoadingStore } = useQuery({
    queryKey: ["auth-store", userId],
    queryFn: async () => {
      if (!userId) return null;
      
      const { data, error } = await supabase
        .from("stores")
        .select("id, name, slug, user_id")
        .eq("user_id", userId)
        .maybeSingle();

      if (error) throw error;
      return data as Store | null;
    },
    enabled: !!userId,
    retry: 2,
  });

  const isCustomer = !!customer;
  const isStoreOwner = !!store;
  const displayName = customer?.name || store?.name || null;
  const loading = isLoading || isLoadingCustomer || isLoadingStore;

  return {
    userId,
    isAuthenticated: !!userId,
    isLoading: loading,
    customer,
    store,
    isCustomer,
    isStoreOwner,
    displayName,
    userEmail,
  };
};
