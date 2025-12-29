import { useState, useCallback, useMemo, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useMarketplace } from "@/contexts/MarketplaceContext";
import { useDebounce } from "@/hooks/useDebounce";

export interface SearchFilters {
  category?: string;
  minPrice?: number;
  maxPrice?: number;
  minRating?: number;
  sortBy?: 'relevance' | 'price_asc' | 'price_desc' | 'rating';
}

export interface SearchResult {
  result_type: 'product' | 'store';
  id: string;
  name: string;
  description: string | null;
  image_url: string | null;
  price: number | null;
  original_price: number | null;
  rating: number | null;
  store_id: string;
  store_name: string;
  store_slug: string;
  city: string | null;
  category_name: string | null;
  relevance: number;
}

interface SearchSuggestion {
  type: 'product' | 'store' | 'history';
  name: string;
}

interface SearchHistoryItem {
  query: string;
  created_at: string;
}

const getSessionId = () => {
  let sessionId = localStorage.getItem("search_session_id");
  if (!sessionId) {
    sessionId = crypto.randomUUID();
    localStorage.setItem("search_session_id", sessionId);
  }
  return sessionId;
};

interface UseMarketplaceSearchOptions {
  initialQuery?: string;
}

export function useMarketplaceSearch(options?: UseMarketplaceSearchOptions) {
  const { initialQuery = "" } = options || {};
  const [query, setQuery] = useState(initialQuery);
  const [filters, setFilters] = useState<SearchFilters>({});
  const { selectedCity } = useMarketplace();
  const queryClient = useQueryClient();
  
  // Sync query with initialQuery when it changes (e.g., from URL)
  useEffect(() => {
    if (initialQuery && initialQuery !== query) {
      setQuery(initialQuery);
    }
  }, [initialQuery]);
  
  // Use immediate=true when there's an initial query to avoid debounce delay on page load
  const debouncedQuery = useDebounce(query, 300, !!initialQuery);
  
  // Main search query
  const { data: results, isLoading, error } = useQuery({
    queryKey: ["marketplace-search", debouncedQuery, selectedCity, filters],
    queryFn: async () => {
      if (!debouncedQuery || debouncedQuery.length < 2) return [];
      
      const { data, error } = await supabase.rpc("search_marketplace", {
        search_query: debouncedQuery,
        city_filter: selectedCity || null,
        category_filter: filters.category || null,
        min_price: filters.minPrice || null,
        max_price: filters.maxPrice || null,
        min_rating: filters.minRating || null,
        result_limit: 50,
        result_offset: 0,
      });
      
      if (error) throw error;
      
      let sortedData = data as SearchResult[];
      
      // Apply client-side sorting
      if (filters.sortBy === 'price_asc') {
        sortedData = sortedData.sort((a, b) => (a.price || 0) - (b.price || 0));
      } else if (filters.sortBy === 'price_desc') {
        sortedData = sortedData.sort((a, b) => (b.price || 0) - (a.price || 0));
      } else if (filters.sortBy === 'rating') {
        sortedData = sortedData.sort((a, b) => (b.rating || 0) - (a.rating || 0));
      }
      
      return sortedData;
    },
    enabled: debouncedQuery.length >= 2,
    staleTime: 1000 * 60 * 5, // 5 minutes
  });

  // Autocomplete suggestions
  const { data: suggestions } = useQuery({
    queryKey: ["search-suggestions", debouncedQuery],
    queryFn: async (): Promise<SearchSuggestion[]> => {
      if (!debouncedQuery || debouncedQuery.length < 2) return [];
      
      const [productsResult, storesResult] = await Promise.all([
        supabase
          .from("products")
          .select("name")
          .ilike("name", `%${debouncedQuery}%`)
          .eq("is_active", true)
          .limit(5),
        supabase
          .from("stores_public")
          .select("name")
          .ilike("name", `%${debouncedQuery}%`)
          .limit(3),
      ]);
      
      const productSuggestions = (productsResult.data || []).map(p => ({ 
        type: 'product' as const, 
        name: p.name 
      }));
      
      const storeSuggestions = (storesResult.data || []).map(s => ({ 
        type: 'store' as const, 
        name: s.name 
      }));
      
      return [...storeSuggestions, ...productSuggestions];
    },
    enabled: debouncedQuery.length >= 2,
    staleTime: 1000 * 60 * 2, // 2 minutes
  });

  // Search history
  const { data: searchHistory } = useQuery({
    queryKey: ["search-history"],
    queryFn: async (): Promise<SearchHistoryItem[]> => {
      const { data: session } = await supabase.auth.getSession();
      const sessionId = getSessionId();
      
      let query = supabase
        .from("search_history")
        .select("query, created_at")
        .order("created_at", { ascending: false })
        .limit(20);
      
      if (session?.session?.user?.id) {
        query = query.eq("user_id", session.session.user.id);
      } else {
        query = query.eq("session_id", sessionId);
      }
      
      const { data } = await query;
      
      // Remove duplicates and get unique queries
      const uniqueQueries = [...new Map(
        (data || []).map(item => [item.query.toLowerCase(), item])
      ).values()];
      
      return uniqueQueries.slice(0, 5);
    },
    staleTime: 1000 * 60 * 5,
  });

  // Save search to history
  const saveSearchMutation = useMutation({
    mutationFn: async (searchQuery: string) => {
      if (!searchQuery || searchQuery.length < 2) return;
      
      const { data: session } = await supabase.auth.getSession();
      const sessionId = getSessionId();
      
      await supabase.from("search_history").insert({
        user_id: session?.session?.user?.id || null,
        session_id: session?.session?.user?.id ? null : sessionId,
        query: searchQuery,
        result_count: results?.length || 0,
      });
      
      queryClient.invalidateQueries({ queryKey: ["search-history"] });
    },
  });

  // Clear history
  const clearHistory = useCallback(async () => {
    const { data: session } = await supabase.auth.getSession();
    const sessionId = getSessionId();
    
    if (session?.session?.user?.id) {
      await supabase
        .from("search_history")
        .delete()
        .eq("user_id", session.session.user.id);
    } else {
      await supabase
        .from("search_history")
        .delete()
        .eq("session_id", sessionId);
    }
    
    queryClient.invalidateQueries({ queryKey: ["search-history"] });
  }, [queryClient]);

  // Separate results by type
  const { products, stores } = useMemo(() => ({
    products: results?.filter(r => r.result_type === 'product') || [],
    stores: results?.filter(r => r.result_type === 'store') || [],
  }), [results]);

  return {
    query,
    setQuery,
    filters,
    setFilters,
    results: results || [],
    products,
    stores,
    suggestions: suggestions || [],
    searchHistory: searchHistory || [],
    isLoading,
    error,
    saveSearch: saveSearchMutation.mutate,
    clearHistory,
    debouncedQuery,
  };
}
