// Normalize Brazilian phone numbers to international format
export function normalizePhoneBR(raw: string): string {
  if (!raw) return "";
  let cleaned = String(raw).replace(/\D/g, "");
  
  // Add Brazil country code if not present
  if (!cleaned.startsWith("55")) {
    cleaned = "55" + cleaned;
  }
  
  // Remove leading zero after country code (e.g., 55011... → 5511...)
  if (cleaned.startsWith("550")) {
    cleaned = "55" + cleaned.slice(3);
  }
  
  return cleaned;
}
