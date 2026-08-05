import { supabase } from "@/integrations/supabase/client";

export type AccountStatus = {
  /** true when the account is allowed to use the area it is trying to access */
  allowed: boolean;
  /** why access was denied */
  reason: "none" | "no-store" | "no-profile" | "store-blocked" | "user-suspended";
  storeId?: string | null;
};

/**
 * Central account-status check.
 * Merchants: must own a store AND that store must not be blocked.
 * Customers: must have a customer profile AND not be suspended.
 * Any account flagged as suspended is denied regardless of area.
 */
export async function fetchAccountStatus(
  userId: string,
  area: "admin" | "customer"
): Promise<AccountStatus> {
  const { data: customer } = await supabase
    .from("customers")
    .select("id, is_suspended")
    .eq("id", userId)
    .maybeSingle();

  if (customer?.is_suspended) {
    return { allowed: false, reason: "user-suspended" };
  }

  if (area === "customer") {
    if (!customer) return { allowed: false, reason: "no-profile" };
    return { allowed: true, reason: "none" };
  }

  const { data: store, error } = await supabase
    .from("stores")
    .select("id, is_blocked")
    .eq("user_id", userId)
    .maybeSingle();

  if (error) throw error;
  if (!store) return { allowed: false, reason: "no-store" };
  if (store.is_blocked) {
    return { allowed: false, reason: "store-blocked", storeId: store.id };
  }

  return { allowed: true, reason: "none", storeId: store.id };
}
