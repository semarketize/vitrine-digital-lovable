import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useUnifiedAuth } from "./useUnifiedAuth";
import { toast } from "sonner";

export interface NotificationPreferences {
  id: string;
  user_id: string;
  coupon_expiring: boolean;
  store_promotions: boolean;
  product_recommendations: boolean;
  price_drops: boolean;
  back_in_stock: boolean;
  push_enabled: boolean;
  email_enabled: boolean;
  quiet_hours_start: string | null;
  quiet_hours_end: string | null;
  created_at: string;
  updated_at: string;
}

const defaultPreferences: Omit<NotificationPreferences, 'id' | 'user_id' | 'created_at' | 'updated_at'> = {
  coupon_expiring: true,
  store_promotions: true,
  product_recommendations: true,
  price_drops: true,
  back_in_stock: true,
  push_enabled: true,
  email_enabled: false,
  quiet_hours_start: null,
  quiet_hours_end: null,
};

export function useNotificationPreferences() {
  const { userId, isAuthenticated } = useUnifiedAuth();
  const queryClient = useQueryClient();

  // Fetch preferences
  const { data: preferences, isLoading } = useQuery({
    queryKey: ["notification-preferences", userId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("notification_preferences")
        .select("*")
        .eq("user_id", userId)
        .maybeSingle();

      if (error) throw error;
      
      // If no preferences exist, return defaults
      if (!data) {
        return { ...defaultPreferences, user_id: userId } as NotificationPreferences;
      }
      
      return data as NotificationPreferences;
    },
    enabled: !!userId && isAuthenticated,
  });

  // Update preferences
  const updateMutation = useMutation({
    mutationFn: async (updates: Partial<NotificationPreferences>) => {
      // Check if preferences exist
      const { data: existing } = await supabase
        .from("notification_preferences")
        .select("id")
        .eq("user_id", userId)
        .maybeSingle();

      if (existing) {
        // Update existing
        const { error } = await supabase
          .from("notification_preferences")
          .update({ ...updates, updated_at: new Date().toISOString() })
          .eq("user_id", userId);

        if (error) throw error;
      } else {
        // Insert new
        const { error } = await supabase
          .from("notification_preferences")
          .insert({ ...defaultPreferences, ...updates, user_id: userId });

        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notification-preferences", userId] });
      toast.success("Preferências salvas");
    },
    onError: () => {
      toast.error("Erro ao salvar preferências");
    },
  });

  // Toggle a specific preference
  const togglePreference = (key: keyof typeof defaultPreferences) => {
    if (!preferences) return;
    const currentValue = preferences[key as keyof NotificationPreferences];
    if (typeof currentValue === 'boolean') {
      updateMutation.mutate({ [key]: !currentValue });
    }
  };

  return {
    preferences: preferences || { ...defaultPreferences, user_id: userId } as NotificationPreferences,
    isLoading,
    updatePreferences: (updates: Partial<NotificationPreferences>) => updateMutation.mutate(updates),
    togglePreference,
    isUpdating: updateMutation.isPending,
  };
}
