import { useState, useEffect, useMemo, useCallback, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useUnifiedAuth } from "@/hooks/useUnifiedAuth";

const STORAGE_KEY_PREFIX = "vitrine_content_preferences";

const getStorageKey = (userId?: string | null) =>
  userId ? `${STORAGE_KEY_PREFIX}_${userId}` : `${STORAGE_KEY_PREFIX}_anonymous`;

interface ContentPreferences {
  preferredCategories: string[];
  onboardingComplete: boolean;
  updatedAt: string;
}

const defaultPreferences: ContentPreferences = {
  preferredCategories: [],
  onboardingComplete: false,
  updatedAt: "",
};

export function useContentPreferences() {
  const { userId, isAuthenticated } = useUnifiedAuth();
  const [preferences, setPreferences] = useState<ContentPreferences>(defaultPreferences);
  const [isLoading, setIsLoading] = useState(true);
  const previousUserIdRef = useRef<string | null | undefined>(undefined);

  // Reset preferences when userId changes (login/logout or account switch)
  useEffect(() => {
    if (previousUserIdRef.current !== undefined && previousUserIdRef.current !== userId) {
      setPreferences(defaultPreferences);
      setIsLoading(true);
    }
    previousUserIdRef.current = userId;
  }, [userId]);

  // Load preferences - prioritize DB for authenticated users
  useEffect(() => {
    const loadPreferences = async () => {
      setIsLoading(true);

      // If authenticated, check database first
      if (isAuthenticated && userId) {
        try {
          const { data, error } = await supabase
            .from("customer_content_preferences")
            .select("*")
            .eq("customer_id", userId)
            .maybeSingle();

          if (error) {
            console.warn("[useContentPreferences] DB load error:", error.message);
          }

          if (data) {
            const dbPrefs: ContentPreferences = {
              preferredCategories: (data as any).preferred_categories || [],
              onboardingComplete: (data as any).onboarding_complete || false,
              updatedAt: (data as any).updated_at || "",
            };
            setPreferences(dbPrefs);
            localStorage.setItem(getStorageKey(userId), JSON.stringify(dbPrefs));
            setIsLoading(false);
            return;
          }

          // Authenticated user without preferences = show onboarding
          setPreferences(defaultPreferences);
          setIsLoading(false);
          return;
        } catch (error) {
          console.warn("[useContentPreferences] DB load error:", error);
        }
      }

      // Fallback: localStorage for anonymous users
      try {
        const stored = localStorage.getItem(getStorageKey(userId));
        if (stored) {
          const parsed = JSON.parse(stored) as ContentPreferences;
          setPreferences(parsed);
        }
      } catch (error) {
        console.warn("[useContentPreferences] localStorage error:", error);
      }
      setIsLoading(false);
    };

    loadPreferences();
  }, [isAuthenticated, userId]);

  // Check if should show onboarding modal
  const shouldShowOnboarding = useMemo(() => {
    return !isLoading && !preferences.onboardingComplete;
  }, [isLoading, preferences.onboardingComplete]);

  // Save preferences
  const savePreferences = useCallback(
    async (categoryIds: string[]) => {
      const newPrefs: ContentPreferences = {
        preferredCategories: categoryIds,
        onboardingComplete: true,
        updatedAt: new Date().toISOString(),
      };

      // Save to localStorage with user-specific key
      localStorage.setItem(getStorageKey(userId), JSON.stringify(newPrefs));
      setPreferences(newPrefs);

      // Save to database if authenticated
      if (isAuthenticated && userId) {
        try {
          const { error } = await supabase
            .from("customer_content_preferences")
            .upsert(
              {
                customer_id: userId,
                preferred_categories: categoryIds,
                onboarding_complete: true,
                updated_at: newPrefs.updatedAt,
              } as any,
              { onConflict: "customer_id" }
            );

          if (error) {
            console.warn("[useContentPreferences] Error saving to DB:", error.message);
          }
        } catch (err) {
          console.warn("[useContentPreferences] Save error:", err);
        }
      }
    },
    [isAuthenticated, userId]
  );

  // Skip onboarding (mark as complete without preferences)
  const skipOnboarding = useCallback(async () => {
    await savePreferences([]);
  }, [savePreferences]);

  // Reset preferences (for testing/debugging)
  const resetPreferences = useCallback(() => {
    localStorage.removeItem(getStorageKey(userId));
    setPreferences(defaultPreferences);
  }, [userId]);

  return {
    preferences,
    isLoading,
    shouldShowOnboarding,
    savePreferences,
    skipOnboarding,
    resetPreferences,
  };
}
