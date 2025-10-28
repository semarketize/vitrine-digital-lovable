// WhatsApp utility helpers

export type WhatsChannel = "mobile-deeplink" | "mobile-web" | "desktop-web";

// Basic mobile detection; good enough for routing WhatsApp flows
const isMobile = () => /Android|iPhone|iPad|iPod|Windows Phone/i.test(navigator.userAgent || "");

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

export function buildWhatsAppUrl(phone: string, text: string): { url: string; channel: WhatsChannel } {
  const encoded = encodeURIComponent(text || "");
  if (isMobile()) {
    // Prefer deep link on mobile
    return { url: `whatsapp://send?phone=${phone}&text=${encoded}`, channel: "mobile-deeplink" };
  }
  // Use WhatsApp Web on desktop to avoid api.whatsapp.com blocks
  return { url: `https://web.whatsapp.com/send?phone=${phone}&text=${encoded}`, channel: "desktop-web" };
}

export function buildFallbackMobileUrl(phone: string, text: string): string {
  const encoded = encodeURIComponent(text || "");
  return `https://wa.me/${phone}?text=${encoded}`;
}

export async function openWhatsApp({ phone, text }: { phone: string; text: string }): Promise<"opened" | "navigated" | "failed"> {
  const primary = buildWhatsAppUrl(phone, text);
  try {
    console.info("[whatsapp] trying", primary);
    const win = window.open(primary.url, "_blank", "noopener,noreferrer");
    if (win) {
      return "opened";
    }
  } catch (e) {
    console.warn("[whatsapp] window.open blocked", e);
  }

  // Fallbacks when popups are blocked or in iframe contexts
  try {
    if (window.self !== window.top && window.top) {
      (window.top as Window).location.href = primary.url;
      return "navigated";
    }
  } catch (e) {
    console.warn("[whatsapp] top navigation blocked", e);
  }

  try {
    window.location.href = primary.url;
    return "navigated";
  } catch (e) {
    console.warn("[whatsapp] self navigation blocked", e);
  }

  // On mobile, try wa.me as a last resort
  try {
    if (isMobile()) {
      const fallback = buildFallbackMobileUrl(phone, text);
      const win2 = window.open(fallback, "_blank", "noopener,noreferrer");
      if (win2) return "opened";
      window.location.href = fallback;
      return "navigated";
    }
  } catch (e) {
    console.warn("[whatsapp] mobile wa.me fallback blocked", e);
  }

  return "failed";
}
