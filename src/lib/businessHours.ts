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

/**
 * Formats business hours for display in footer
 */
export function formatBusinessHours(businessHours: Record<string, { open: string; close: string }> | null | undefined): string | null {
  if (!businessHours || typeof businessHours !== "object") return null;
  
  const dayNames: Record<string, string> = {
    monday: "Seg",
    tuesday: "Ter",
    wednesday: "Qua",
    thursday: "Qui",
    friday: "Sex",
    saturday: "Sáb",
    sunday: "Dom"
  };
  
  const orderedDays = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"];
  const lines: string[] = [];
  
  for (const day of orderedDays) {
    const hours = businessHours[day];
    if (hours && hours.open && hours.close) {
      lines.push(`${dayNames[day]}: ${hours.open} - ${hours.close}`);
    }
  }
  
  return lines.length > 0 ? lines.join('\n') : null;
}
