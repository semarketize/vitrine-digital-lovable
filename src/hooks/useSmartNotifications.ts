import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useMemo } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useUnifiedAuth } from "./useUnifiedAuth";

export interface UserNotification {
  id: string;
  user_id: string;
  type: 'coupon_expiring' | 'store_promotion' | 'product_recommendation' | 'price_drop' | 'back_in_stock' | 'new_product' | 'order_update';
  title: string;
  message: string;
  link_url: string | null;
  image_url: string | null;
  metadata: Record<string, any>;
  is_read: boolean;
  is_push_sent: boolean;
  created_at: string;
  expires_at: string | null;
}

export function useSmartNotifications() {
  const { userId, isAuthenticated } = useUnifiedAuth();
  const queryClient = useQueryClient();

  // Fetch user notifications
  const { data: notifications = [], isLoading } = useQuery({
    queryKey: ["smart-notifications", userId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("user_notifications")
        .select("*")
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .limit(50);

      if (error) throw error;
      return data as UserNotification[];
    },
    enabled: !!userId && isAuthenticated,
    refetchInterval: 60000, // Refresh every minute
    staleTime: 30000,
  });

  // Get unread notifications with defensive check
  const unreadNotifications = useMemo(() => {
    const safeNotifications = Array.isArray(notifications) ? notifications : [];
    return safeNotifications.filter(n => !n.is_read);
  }, [notifications]);
  const unreadCount = unreadNotifications.length;

  // Mark single notification as read
  const markAsReadMutation = useMutation({
    mutationFn: async (notificationId: string) => {
      const { error } = await supabase
        .from("user_notifications")
        .update({ is_read: true })
        .eq("id", notificationId)
        .eq("user_id", userId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["smart-notifications", userId] });
    },
  });

  // Mark all as read
  const markAllAsReadMutation = useMutation({
    mutationFn: async () => {
      const { error } = await supabase
        .from("user_notifications")
        .update({ is_read: true })
        .eq("user_id", userId)
        .eq("is_read", false);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["smart-notifications", userId] });
    },
  });

  // Delete notification
  const deleteNotificationMutation = useMutation({
    mutationFn: async (notificationId: string) => {
      const { error } = await supabase
        .from("user_notifications")
        .delete()
        .eq("id", notificationId)
        .eq("user_id", userId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["smart-notifications", userId] });
    },
  });

  // Clear all notifications
  const clearAllMutation = useMutation({
    mutationFn: async () => {
      const { error } = await supabase
        .from("user_notifications")
        .delete()
        .eq("user_id", userId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["smart-notifications", userId] });
    },
  });

  return {
    notifications,
    unreadNotifications,
    unreadCount,
    isLoading,
    markAsRead: (id: string) => markAsReadMutation.mutateAsync(id),
    markAllAsRead: () => markAllAsReadMutation.mutateAsync(),
    deleteNotification: (id: string) => deleteNotificationMutation.mutateAsync(id),
    clearAll: () => clearAllMutation.mutateAsync(),
    isMarkingRead: markAsReadMutation.isPending,
    isMarkingAllRead: markAllAsReadMutation.isPending,
  };
}
