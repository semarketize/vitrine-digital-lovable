import { useState, useCallback, useMemo, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useMarketplace } from "@/contexts/MarketplaceContext";
import { useDebounce } from "@/hooks/useDebounce";

export interface SearchFilters {
  category?: string;
  segment?: string;
  minPrice?: number;
  maxPrice?: number;
  minRating?: number;
  inStock?: boolean;
  onSale?: boolean;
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

export interface SearchSuggestion {
  type: 'product' | 'store' | 'history' | 'category';
  id?: string;
  name: string;
  image_url?: string;
  price?: number;
  store_name?: string;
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
        segment_filter: filters.segment || null,
        min_price: filters.minPrice || null,
        max_price: filters.maxPrice || null,
        min_rating: filters.minRating || null,
        in_stock_only: filters.inStock || false,
        on_sale_only: filters.onSale || false,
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

  // Autocomplete suggestions with categories
  const { data: suggestions } = useQuery({
    queryKey: ["search-suggestions", debouncedQuery],
    queryFn: async (): Promise<SearchSuggestion[]> => {
      if (!debouncedQuery || debouncedQuery.length < 2) return [];
      
      const [productsResult, storesResult, categoriesResult] = await Promise.all([
        supabase
          .from("products")
          .select("id, name, current_price, store_id, stores_public!inner(id)")
          .ilike("name", `%${debouncedQuery}%`)
          .eq("is_active", true)
          .limit(5),
        supabase
          .from("stores_public")
          .select("id, name, logo_url")
          .ilike("name", `%${debouncedQuery}%`)
          .limit(3),
        supabase
          .from("marketplace_categories")
          .select("id, name, label")
          .or(`name.ilike.%${debouncedQuery}%,label.ilike.%${debouncedQuery}%`)
          .eq("is_active", true)
          .limit(3),
      ]);
      
      const categorySuggestions: SearchSuggestion[] = (categoriesResult.data || []).map(c => ({ 
        type: 'category' as const, 
        id: c.id,
        name: c.label || c.name,
      }));
      
      const storeSuggestions: SearchSuggestion[] = (storesResult.data || []).map(s => ({ 
        type: 'store' as const,
        id: s.id,
        name: s.name,
        image_url: s.logo_url,
      }));
      
      const productSuggestions: SearchSuggestion[] = (productsResult.data || []).map(p => ({ 
        type: 'product' as const, 
        id: p.id,
        name: p.name,
        price: p.current_price,
      }));
      
      return [...categorySuggestions, ...storeSuggestions, ...productSuggestions];
    },
    enabled: debouncedQuery.length >= 2,
    staleTime: 1000 * 60 * 2, // 2 minutes
  });

  // Trending searches
  const { data: trending } = useQuery({
    queryKey: ["search-trending"],
    queryFn: async (): Promise<string[]> => {
      const { data } = await supabase
        .from("search_history")
        .select("query")
        .gte("created_at", new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString())
        .order("created_at", { ascending: false })
        .limit(100);
      
      if (!data) return [];
      
      // Count occurrences and return top 5
      const counts = data.reduce((acc: Record<string, number>, item) => {
        const q = item.query.toLowerCase().trim();
        acc[q] = (acc[q] || 0) + 1;
        return acc;
      }, {});
      
      return Object.entries(counts)
        .sort(([, a], [, b]) => (b as number) - (a as number))
        .slice(0, 5)
        .map(([q]) => q);
    },
    staleTime: 1000 * 60 * 30, // 30 minutes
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

  // Remove individual history item
  const removeFromHistory = useCallback(async (queryToRemove: string) => {
    const { data: session } = await supabase.auth.getSession();
    const sessionId = getSessionId();
    
    if (session?.session?.user?.id) {
      await supabase
        .from("search_history")
        .delete()
        .eq("user_id", session.session.user.id)
        .eq("query", queryToRemove);
    } else {
      await supabase
        .from("search_history")
        .delete()
        .eq("session_id", sessionId)
        .eq("query", queryToRemove);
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
    trending: trending || [],
    searchHistory: searchHistory || [],
    isLoading,
    error,
    saveSearch: saveSearchMutation.mutate,
    clearHistory,
    removeFromHistory,
    debouncedQuery,
  };
}
