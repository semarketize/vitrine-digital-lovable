import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useUnifiedAuth } from "@/hooks/useUnifiedAuth";
import { toast } from "sonner";
import { useMemo, useCallback } from "react";

export type AlertType = 'back_in_stock' | 'price_drop';

interface AvailabilityAlert {
  id: string;
  user_id: string;
  product_id: string;
  alert_type: AlertType;
  target_price: number | null;
  is_active: boolean;
  notified_at: string | null;
  created_at: string;
}

export function useAvailabilityAlerts() {
  const { userId, isAuthenticated } = useUnifiedAuth();
  const queryClient = useQueryClient();

  const { data: alerts = [], isLoading } = useQuery({
    queryKey: ["availability-alerts", userId],
    queryFn: async () => {
      if (!userId) return [];
      
      const { data, error } = await supabase
        .from("product_availability_alerts")
        .select("*")
        .eq("user_id", userId)
        .order("created_at", { ascending: false });
      
      if (error) throw error;
      return data as AvailabilityAlert[];
    },
    enabled: isAuthenticated && !!userId,
    staleTime: 1000 * 60 * 5,
  });

  // O(1) lookup map with defensive check
  const alertsMap = useMemo(() => {
    const map = new Map<string, AvailabilityAlert>();
    const safeAlerts = Array.isArray(alerts) ? alerts : [];
    safeAlerts.forEach(alert => {
      if (alert?.is_active) {
        map.set(`${alert.product_id}-${alert.alert_type}`, alert);
      }
    });
    return map;
  }, [alerts]);

  const hasAlert = useCallback((productId: string, alertType: AlertType): boolean => {
    if (!isAuthenticated) return false;
    return alertsMap.has(`${productId}-${alertType}`);
  }, [isAuthenticated, alertsMap]);

  const getAlert = useCallback((productId: string, alertType: AlertType): AvailabilityAlert | undefined => {
    return alertsMap.get(`${productId}-${alertType}`);
  }, [alertsMap]);

  const createAlertMutation = useMutation({
    mutationFn: async ({ 
      productId, 
      alertType, 
      targetPrice 
    }: { 
      productId: string; 
      alertType: AlertType; 
      targetPrice?: number;
    }) => {
      if (!userId) throw new Error("Usuário não autenticado");
      
      const { data, error } = await supabase
        .from("product_availability_alerts")
        .insert({
          user_id: userId,
          product_id: productId,
          alert_type: alertType,
          target_price: targetPrice || null,
        })
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["availability-alerts", userId] });
      toast.success(
        variables.alertType === 'back_in_stock' 
          ? "Você será notificado quando o produto voltar ao estoque!" 
          : "Você será notificado quando o preço baixar!"
      );
    },
    onError: () => {
      toast.error("Erro ao criar alerta");
    },
  });

  const removeAlertMutation = useMutation({
    mutationFn: async ({ productId, alertType }: { productId: string; alertType: AlertType }) => {
      if (!userId) throw new Error("Usuário não autenticado");
      
      const { error } = await supabase
        .from("product_availability_alerts")
        .delete()
        .eq("user_id", userId)
        .eq("product_id", productId)
        .eq("alert_type", alertType);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["availability-alerts", userId] });
      toast.success("Alerta removido");
    },
    onError: () => {
      toast.error("Erro ao remover alerta");
    },
  });

  const toggleAlertMutation = useMutation({
    mutationFn: async ({ 
      productId, 
      alertType, 
      targetPrice 
    }: { 
      productId: string; 
      alertType: AlertType; 
      targetPrice?: number;
    }) => {
      if (!userId) throw new Error("Usuário não autenticado");
      
      const existing = getAlert(productId, alertType);
      
      if (existing) {
        const { error } = await supabase
          .from("product_availability_alerts")
          .delete()
          .eq("id", existing.id);
        
        if (error) throw error;
        return { action: "removed" as const };
      } else {
        const { error } = await supabase
          .from("product_availability_alerts")
          .insert({
            user_id: userId,
            product_id: productId,
            alert_type: alertType,
            target_price: targetPrice || null,
          });
        
        if (error) throw error;
        return { action: "added" as const, alertType };
      }
    },
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: ["availability-alerts", userId] });
      if (result.action === "added") {
        toast.success(
          result.alertType === 'back_in_stock' 
            ? "Alerta de estoque ativado!" 
            : "Alerta de preço ativado!"
        );
      } else {
        toast.success("Alerta removido");
      }
    },
    onError: () => {
      toast.error("Erro ao atualizar alerta");
    },
  });

  const createAlert = useCallback((productId: string, alertType: AlertType, targetPrice?: number) => {
    createAlertMutation.mutate({ productId, alertType, targetPrice });
  }, [createAlertMutation]);

  const removeAlert = useCallback((productId: string, alertType: AlertType) => {
    removeAlertMutation.mutate({ productId, alertType });
  }, [removeAlertMutation]);

  const toggleAlert = useCallback((productId: string, alertType: AlertType, targetPrice?: number) => {
    toggleAlertMutation.mutate({ productId, alertType, targetPrice });
  }, [toggleAlertMutation]);

  const activeAlerts = useMemo(() => {
    const safeAlerts = Array.isArray(alerts) ? alerts : [];
    return safeAlerts.filter(a => a?.is_active);
  }, [alerts]);

  const notifiedAlerts = useMemo(() => {
    const safeAlerts = Array.isArray(alerts) ? alerts : [];
    return safeAlerts.filter(a => !a?.is_active && a?.notified_at);
  }, [alerts]);

  return {
    alerts,
    activeAlerts,
    notifiedAlerts,
    isLoading,
    hasAlert,
    getAlert,
    createAlert,
    removeAlert,
    toggleAlert,
    isCreating: createAlertMutation.isPending,
    isRemoving: removeAlertMutation.isPending,
    isToggling: toggleAlertMutation.isPending,
  };
}
