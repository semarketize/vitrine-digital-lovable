import { useState, useCallback, useEffect, useMemo } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useUnifiedAuth } from "@/hooks/useUnifiedAuth";

const STORAGE_KEY = "vitrine_view_history";
const MAX_ITEMS = 20;

export interface ViewedProduct {
  productId: string;
  storeId: string;
  categoryId?: string;
  viewedAt: string;
}

export function useViewHistory() {
  const { userId, isAuthenticated } = useUnifiedAuth();
  const [viewHistory, setViewHistory] = useState<ViewedProduct[]>([]);

  // Load from localStorage on mount
  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) {
          setViewHistory(parsed);
        }
      }
    } catch (e) {
      console.warn("Error loading view history:", e);
    }
  }, []);

  // Save to localStorage whenever history changes
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(viewHistory));
    } catch (e) {
      console.warn("Error saving view history:", e);
    }
  }, [viewHistory]);

  // Add a product to view history
  const addToHistory = useCallback(
    (productId: string, storeId: string, categoryId?: string) => {
      if (!productId || !storeId) return;

      setViewHistory((prev) => {
        // Remove if already exists to move to front
        const filtered = prev.filter((item) => item.productId !== productId);

        const newItem: ViewedProduct = {
          productId,
          storeId,
          categoryId,
          viewedAt: new Date().toISOString(),
        };

        // Add to front and limit size
        const updated = [newItem, ...filtered].slice(0, MAX_ITEMS);

        return updated;
      });

      // Track analytics for authenticated users
      if (isAuthenticated && userId && storeId) {
        supabase
          .from("store_analytics")
          .insert({
            store_id: storeId,
            event_type: "product_view",
            event_data: { product_id: productId, category_id: categoryId },
            session_id: getSessionId(),
          })
          .then(({ error }) => {
            // Silently ignore foreign key violations (store doesn't exist)
            if (error && error.code !== '23503') {
              console.warn("Error tracking product view:", error);
            }
          });
      }
    },
    [isAuthenticated, userId]
  );

  // Get recently viewed products (excluding a specific product)
  const getRecentlyViewed = useCallback(
    (excludeProductId?: string, limit?: number) => {
      let items = viewHistory;

      if (excludeProductId) {
        items = items.filter((item) => item.productId !== excludeProductId);
      }

      if (limit) {
        items = items.slice(0, limit);
      }

      return items;
    },
    [viewHistory]
  );

  // Get product IDs only
  const recentProductIds = useMemo(() => {
    const safeHistory = Array.isArray(viewHistory) ? viewHistory : [];
    return safeHistory.map((item) => item.productId);
  }, [viewHistory]);

  // Get unique categories from view history
  const viewedCategories = useMemo(() => {
    const safeHistory = Array.isArray(viewHistory) ? viewHistory : [];
    const categories = new Set<string>();
    safeHistory.forEach((item) => {
      if (item?.categoryId) {
        categories.add(item.categoryId);
      }
    });
    return Array.from(categories);
  }, [viewHistory]);

  // Get unique stores from view history
  const viewedStores = useMemo(() => {
    const safeHistory = Array.isArray(viewHistory) ? viewHistory : [];
    const stores = new Set<string>();
    safeHistory.forEach((item) => {
      if (item?.storeId) {
        stores.add(item.storeId);
      }
    });
    return Array.from(stores);
  }, [viewHistory]);

  // Clear history
  const clearHistory = useCallback(() => {
    setViewHistory([]);
    localStorage.removeItem(STORAGE_KEY);
  }, []);

  return {
    viewHistory,
    addToHistory,
    getRecentlyViewed,
    recentProductIds,
    viewedCategories,
    viewedStores,
    clearHistory,
    hasHistory: viewHistory.length > 0,
  };
}

// Helper to get/create a session ID
function getSessionId(): string {
  const SESSION_KEY = "vitrine_session_id";
  let sessionId = sessionStorage.getItem(SESSION_KEY);

  if (!sessionId) {
    sessionId = `session-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    sessionStorage.setItem(SESSION_KEY, sessionId);
  }

  return sessionId;
}
