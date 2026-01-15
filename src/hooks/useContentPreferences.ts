import { useState, useEffect, useMemo, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useUnifiedAuth } from "@/hooks/useUnifiedAuth";

const STORAGE_KEY = "vitrine_content_preferences";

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

  // Load preferences from localStorage on mount
  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored) as ContentPreferences;
        setPreferences(parsed);
      }
    } catch (error) {
      console.warn("[useContentPreferences] Error loading preferences:", error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Sync with database for authenticated users
  useEffect(() => {
    if (!isAuthenticated || !userId) return;

    const syncWithDatabase = async () => {
      try {
        // Check if user has preferences in database
        const { data, error } = await supabase
          .from("customer_content_preferences")
          .select("*")
          .eq("customer_id", userId)
          .maybeSingle();

        if (error) {
          console.warn("[useContentPreferences] Error fetching from DB:", error.message);
          return;
        }

        if (data) {
          // Database has preferences - use them
          const dbPrefs: ContentPreferences = {
            preferredCategories: (data as any).preferred_categories || [],
            onboardingComplete: (data as any).onboarding_complete || false,
            updatedAt: (data as any).updated_at || "",
          };

          // Compare timestamps and use most recent
          const localUpdated = new Date(preferences.updatedAt || 0).getTime();
          const dbUpdated = new Date(dbPrefs.updatedAt || 0).getTime();

          if (dbUpdated > localUpdated) {
            setPreferences(dbPrefs);
            localStorage.setItem(STORAGE_KEY, JSON.stringify(dbPrefs));
          } else if (localUpdated > dbUpdated && preferences.onboardingComplete) {
            // Local is newer - update database
            await supabase
              .from("customer_content_preferences")
              .update({
                preferred_categories: preferences.preferredCategories,
                onboarding_complete: preferences.onboardingComplete,
                updated_at: preferences.updatedAt,
              } as any)
              .eq("customer_id", userId);
          }
        } else if (preferences.onboardingComplete) {
          // No database record but has local preferences - create record
          await supabase
            .from("customer_content_preferences")
            .insert({
              customer_id: userId,
              preferred_categories: preferences.preferredCategories,
              onboarding_complete: preferences.onboardingComplete,
              updated_at: preferences.updatedAt,
            } as any);
        }
      } catch (err) {
        console.warn("[useContentPreferences] Sync error:", err);
      }
    };

    syncWithDatabase();
  }, [isAuthenticated, userId, preferences.updatedAt]);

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

      // Save to localStorage
      localStorage.setItem(STORAGE_KEY, JSON.stringify(newPrefs));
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
    localStorage.removeItem(STORAGE_KEY);
    setPreferences(defaultPreferences);
  }, []);

  return {
    preferences,
    isLoading,
    shouldShowOnboarding,
    savePreferences,
    skipOnboarding,
    resetPreferences,
  };
}
