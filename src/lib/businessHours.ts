import { Json } from "@/integrations/supabase/types";

/**
 * Checks if a store is currently open based on its business hours
 */
export function isStoreOpen(businessHours: Json | null | undefined): boolean {
  if (!businessHours || typeof businessHours !== "object") return false;
  
  const days = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
  const now = new Date();
  const dayName = days[now.getDay()];
  const hours = (businessHours as Record<string, string>)[dayName];
  
  if (!hours || hours.toLowerCase() === "fechado") return false;
  
  const [start, end] = hours.split("-").map(h => h.trim());
  if (!start || !end) return false;
  
  const currentMinutes = now.getHours() * 60 + now.getMinutes();
  const [startH, startM] = start.split(":").map(Number);
  const [endH, endM] = end.split(":").map(Number);
  
  const startMinutes = startH * 60 + (startM || 0);
  const endMinutes = endH * 60 + (endM || 0);
  
  return currentMinutes >= startMinutes && currentMinutes <= endMinutes;
}
