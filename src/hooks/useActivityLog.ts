import { supabase } from "@/integrations/supabase/client";

export type ActionType = 
  | 'create' | 'update' | 'delete' 
  | 'status_change' | 'toggle' | 'import' | 'export';

export type TargetType = 
  | 'product' | 'category' | 'order' | 'coupon' 
  | 'banner' | 'settings' | 'highlight' | 'zone' | 'fee';

interface LogOptions {
  actionType: ActionType;
  targetType: TargetType;
  targetId?: string;
  targetName?: string;
  details?: Record<string, any>;
}

export function useActivityLog(storeId: string | undefined) {
  const log = async ({ actionType, targetType, targetId, targetName, details }: LogOptions) => {
    if (!storeId) {
      console.warn('[ActivityLog] No storeId provided, skipping log');
      return;
    }

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        console.warn('[ActivityLog] No user authenticated, skipping log');
        return;
      }

      const { error } = await supabase.from("store_activity_logs").insert({
        store_id: storeId,
        user_id: user.id,
        action_type: actionType,
        target_type: targetType,
        target_id: targetId,
        target_name: targetName,
        details: details || {},
      });

      if (error) {
        console.error('[ActivityLog] Error inserting log:', error);
      }
    } catch (err) {
      console.error('[ActivityLog] Exception:', err);
    }
  };

  return { log };
}
