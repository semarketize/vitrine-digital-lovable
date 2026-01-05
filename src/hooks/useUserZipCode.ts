import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { getZipCodeCookie, setZipCodeCookie } from "@/lib/cookies";
import { useQueryClient } from "@tanstack/react-query";

interface UseUserZipCodeReturn {
  zipCode: string | null;
  setZipCode: (zipCode: string) => Promise<void>;
  isLoading: boolean;
}

export const useUserZipCode = (): UseUserZipCodeReturn => {
  const [zipCode, setZipCodeState] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [userId, setUserId] = useState<string | null>(null);
  const queryClient = useQueryClient();

  // Function to sync zip code on login - called deferred
  const syncZipCodeOnLogin = useCallback(async (uid: string) => {
    try {
      const cookieZipCode = getZipCodeCookie();
      
      const { data: customer } = await supabase
        .from("customers")
        .select("zip_code")
        .eq("id", uid)
        .maybeSingle();
      
      // If user had a cookie CEP, sync it to database
      if (cookieZipCode && customer) {
        if (customer.zip_code !== cookieZipCode) {
          await supabase
            .from("customers")
            .update({ zip_code: cookieZipCode })
            .eq("id", uid);
        }
        setZipCodeState(cookieZipCode);
      } else if (customer?.zip_code) {
        // User has CEP in database, sync to cookie
        setZipCodeCookie(customer.zip_code);
        setZipCodeState(customer.zip_code);
      }
    } catch (error) {
      console.error("Error syncing zip code on login:", error);
      // Erro silencioso - sincronização de CEP não é crítica
    }
  }, []);

  // Load initial zip code from cookie and/or database
  useEffect(() => {
    const loadZipCode = async () => {
      setIsLoading(true);
      
      try {
        // First, check cookie (available for all users)
        const cookieZipCode = getZipCodeCookie();
        
        // Then check if user is logged in
        const { data: { session } } = await supabase.auth.getSession();
        
        if (session?.user?.id) {
          setUserId(session.user.id);
          
          // Fetch from database
          const { data: customer } = await supabase
            .from("customers")
            .select("zip_code")
            .eq("id", session.user.id)
            .maybeSingle();
          
          const dbZipCode = customer?.zip_code;
          
          // Prioritize: cookie (most recent user action) > database
          if (cookieZipCode) {
            setZipCodeState(cookieZipCode);
            // Sync cookie to database if different
            if (customer && dbZipCode !== cookieZipCode) {
              await supabase
                .from("customers")
                .update({ zip_code: cookieZipCode })
                .eq("id", session.user.id);
            }
          } else if (dbZipCode) {
            setZipCodeState(dbZipCode);
            // Sync database to cookie
            setZipCodeCookie(dbZipCode);
          }
        } else {
          // Not logged in, use cookie only
          setZipCodeState(cookieZipCode);
        }
      } catch (error) {
        console.error("Error loading zip code:", error);
        // Fallback to cookie on error
        setZipCodeState(getZipCodeCookie());
      }
      
      setIsLoading(false);
    };

    loadZipCode();

    // Listen for auth changes - NO ASYNC CALLS HERE!
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      // Only synchronous state updates
      if (event === "SIGNED_IN" && session?.user?.id) {
        setUserId(session.user.id);
        // Defer Supabase calls with setTimeout to prevent deadlock
        setTimeout(() => {
          syncZipCodeOnLogin(session.user.id);
        }, 0);
      } else if (event === "SIGNED_OUT") {
        setUserId(null);
        // Keep cookie value even when logged out
      }
    });

    return () => subscription.unsubscribe();
  }, [syncZipCodeOnLogin]);

  const setZipCode = useCallback(async (newZipCode: string) => {
    // Always save to cookie (works for all users)
    setZipCodeCookie(newZipCode);
    setZipCodeState(newZipCode);
    
    // If logged in, also save to database
    if (userId) {
      try {
        await supabase
          .from("customers")
          .update({ zip_code: newZipCode })
          .eq("id", userId);
        
        // Invalidate customer queries to refresh data
        queryClient.invalidateQueries({ queryKey: ["customer"] });
      } catch (error) {
        console.error("Error saving zip code to database:", error);
        // Erro silencioso - CEP já foi salvo no cookie, apenas log para debug
      }
    }
  }, [userId, queryClient]);

  return {
    zipCode,
    setZipCode,
    isLoading,
  };
};
