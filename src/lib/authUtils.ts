import { supabase } from "@/integrations/supabase/client";
import { QueryClient } from "@tanstack/react-query";

/**
 * Performs a complete logout, clearing all caches and tokens
 */
export async function performFullLogout(
  queryClient: QueryClient,
  navigate: (path: string) => void,
  redirectTo: string = "/"
) {
  try {
    // Try signOut (may fail if session already expired)
    await supabase.auth.signOut();
  } catch (error) {
    console.warn("SignOut warning:", error);
  }
  
  // Clear ALL React Query caches
  queryClient.clear();
  
  // Clear Supabase-related tokens from localStorage
  const keysToRemove = Object.keys(localStorage).filter(
    key => key.startsWith('sb-') || key.includes('supabase')
  );
  keysToRemove.forEach(key => localStorage.removeItem(key));
  
  // Clear sessionStorage as well
  const sessionKeysToRemove = Object.keys(sessionStorage).filter(
    key => key.startsWith('sb-') || key.includes('supabase')
  );
  sessionKeysToRemove.forEach(key => sessionStorage.removeItem(key));
  
  // Navigate to destination
  navigate(redirectTo);
}

/**
 * Clears all auth-related caches without navigating
 */
export function clearAuthCaches(queryClient: QueryClient) {
  queryClient.clear();
  
  const keysToRemove = Object.keys(localStorage).filter(
    key => key.startsWith('sb-') || key.includes('supabase')
  );
  keysToRemove.forEach(key => localStorage.removeItem(key));
  
  const sessionKeysToRemove = Object.keys(sessionStorage).filter(
    key => key.startsWith('sb-') || key.includes('supabase')
  );
  sessionKeysToRemove.forEach(key => sessionStorage.removeItem(key));
}
