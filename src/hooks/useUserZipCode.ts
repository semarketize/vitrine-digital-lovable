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

  // Load initial zip code from cookie and/or database
  useEffect(() => {
    const loadZipCode = async () => {
      setIsLoading(true);
      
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
          .single();
        
        const dbZipCode = customer?.zip_code;
        
        // Prioritize: cookie (most recent user action) > database
        if (cookieZipCode) {
          setZipCodeState(cookieZipCode);
          // Sync cookie to database if different
          if (dbZipCode !== cookieZipCode) {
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
      
      setIsLoading(false);
    };

    loadZipCode();

    // Listen for auth changes to sync zip code on login
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (event === "SIGNED_IN" && session?.user?.id) {
        setUserId(session.user.id);
        
        const cookieZipCode = getZipCodeCookie();
        
        // Fetch current database value
        const { data: customer } = await supabase
          .from("customers")
          .select("zip_code")
          .eq("id", session.user.id)
          .single();
        
        // If user had a cookie CEP, sync it to database
        if (cookieZipCode && customer) {
          if (customer.zip_code !== cookieZipCode) {
            await supabase
              .from("customers")
              .update({ zip_code: cookieZipCode })
              .eq("id", session.user.id);
          }
          setZipCodeState(cookieZipCode);
        } else if (customer?.zip_code) {
          // User has CEP in database, sync to cookie
          setZipCodeCookie(customer.zip_code);
          setZipCodeState(customer.zip_code);
        }
      } else if (event === "SIGNED_OUT") {
        setUserId(null);
        // Keep cookie value even when logged out
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const setZipCode = useCallback(async (newZipCode: string) => {
    // Always save to cookie (works for all users)
    setZipCodeCookie(newZipCode);
    setZipCodeState(newZipCode);
    
    // If logged in, also save to database
    if (userId) {
      await supabase
        .from("customers")
        .update({ zip_code: newZipCode })
        .eq("id", userId);
      
      // Invalidate customer queries to refresh data
      queryClient.invalidateQueries({ queryKey: ["customer"] });
    }
  }, [userId, queryClient]);

  return {
    zipCode,
    setZipCode,
    isLoading,
  };
};

