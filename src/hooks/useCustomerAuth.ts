import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useQuery } from "@tanstack/react-query";

export interface Customer {
  id: string;
  name: string;
  email: string;
  phone: string;
  zip_code: string | null;
  created_at: string;
  updated_at: string;
}

export const useCustomerAuth = () => {
  const [userId, setUserId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUserId(session?.user?.id || null);
      setIsLoading(false);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUserId(session?.user?.id || null);
      setIsLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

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
      return data as Customer;
    },
    enabled: !!userId,
  });

  return {
    customer,
    isAuthenticated: !!userId,
    isLoading: isLoading || isLoadingCustomer,
    userId,
  };
};
