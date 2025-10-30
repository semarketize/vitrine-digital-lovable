// WhatsApp utility helpers with robust fallback strategies

export type WhatsChannel = "deep" | "android-intent" | "api" | "web" | "wa";
export type OpenResult = { status: "opened" | "navigated" | "failed"; channel?: WhatsChannel };

const isMobile = () => /Android|iPhone|iPad|iPod|Windows Phone/i.test(navigator.userAgent || "");
const isAndroid = () => /Android/i.test(navigator.userAgent || "");

// Normalize Brazilian numbers to international format without '+' e.g., 5511999999999
export function normalizePhoneBR(raw: string): string {
  if (!raw) return "";
  let cleaned = String(raw).replace(/\D/g, "");
  if (!cleaned.startsWith("55")) {
    cleaned = "55" + cleaned;
  }
  // Remove zero imediatamente após o DDI (caso de "55011...")
  if (cleaned.startsWith("550")) {
    cleaned = "55" + cleaned.slice(3);
  }
  return cleaned;
}

// Build WhatsApp URL with specific mode
export function buildWhatsAppUrl(phone: string, text: string, mode: WhatsChannel = "api"): string {
  const encoded = encodeURIComponent(text || "");
  switch (mode) {
    case "deep":
      return `whatsapp://send?phone=${phone}&text=${encoded}`;
    case "android-intent":
      return `intent://send/?phone=${phone}&text=${encoded}#Intent;scheme=whatsapp;package=com.whatsapp;end`;
    case "api":
      return `https://api.whatsapp.com/send?phone=${phone}&text=${encoded}`;
    case "web":
      return `https://web.whatsapp.com/send?phone=${phone}&text=${encoded}`;
    case "wa":
      return `https://wa.me/${phone}?text=${encoded}`;
    default:
      return `https://api.whatsapp.com/send?phone=${phone}&text=${encoded}`;
  }
}

// Try to open URL with multiple fallback strategies
async function openWithFallback(url: string): Promise<"opened" | "navigated" | "failed"> {
  const DEBUG = import.meta.env.DEV;
  const isInIframe = window.self !== window.top;
  
  // Try popup first (works in all environments)
  try {
    const win = window.open(url, "_blank", "noopener,noreferrer");
    if (win) {
      return "opened";
    }
  } catch (e) {
    if (DEBUG) console.warn("[whatsapp] window.open blocked", e);
  }

  // If in iframe (preview mode), don't try direct navigation
  if (isInIframe) {
    if (DEBUG) console.warn("[whatsapp] In iframe, skipping direct navigation");
    return "failed";
  }

  // Try direct navigation (only outside iframe)
  try {
    window.location.href = url;
    return "navigated";
  } catch (e) {
    if (DEBUG) console.warn("[whatsapp] direct navigation blocked", e);
  }

  return "failed";
}

// Open WhatsApp with robust fallback strategy
export async function openWhatsApp({ 
  phone, 
  text, 
  preferred 
}: { 
  phone: string; 
  text: string; 
  preferred?: "deep" | "api" 
}): Promise<OpenResult> {
  const normalizedPhone = normalizePhoneBR(phone);
  
  // Build candidate list based on preferred mode and platform
  const candidates: WhatsChannel[] = [];
  
  if (preferred === "deep") {
    // User explicitly wants app
    candidates.push("deep");
    if (isAndroid()) candidates.push("android-intent");
    candidates.push("api", "wa");
  } else if (preferred === "api") {
    candidates.push("api", "wa");
  } else {
    // Auto strategy
  if (isMobile()) {
    candidates.push("deep");
    if (isAndroid()) candidates.push("android-intent");
    candidates.push("wa", "api"); // prefer wa.me on mobile to avoid iframe/XFO issues
  } else {
    // Desktop: prefer wa.me first, then fall back to api and web
    candidates.push("wa", "api", "web");
  }
  }

  // Try each candidate
  const DEBUG = import.meta.env.DEV;
  
  for (const channel of candidates) {
    const url = buildWhatsAppUrl(normalizedPhone, text, channel);
    if (DEBUG) console.info(`[whatsapp] trying channel: ${channel}`);
    
    const result = await openWithFallback(url);
    
    if (result !== "failed") {
      if (DEBUG) console.info(`[whatsapp] success via ${channel}:`, result);
      return { status: result, channel };
    }
  }

  if (DEBUG) console.warn("[whatsapp] all channels failed");
  return { status: "failed" };
}
