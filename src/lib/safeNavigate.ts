/**
 * Validates a notification/deep-link URL before navigation to prevent open-redirect
 * attacks. Only allows internal (relative) paths or URLs on a trusted host whitelist.
 */
const TRUSTED_HOSTS = new Set<string>([
  "vitrine-digital-lovable.lovable.app",
  "minhavitrinedigital.com.br",
  "www.minhavitrinedigital.com.br",
]);

export function getSafeNavigationPath(rawUrl: string | null | undefined): string {
  if (!rawUrl || typeof rawUrl !== "string") return "/";
  const url = rawUrl.trim();
  if (!url) return "/";

  // Internal relative path (must start with single slash, not protocol-relative "//")
  if (url.startsWith("/") && !url.startsWith("//")) return url;

  try {
    const parsed = new URL(url, window.location.origin);
    if (parsed.origin === window.location.origin) {
      return parsed.pathname + parsed.search + parsed.hash;
    }
    if (parsed.protocol === "https:" && TRUSTED_HOSTS.has(parsed.hostname)) {
      return parsed.pathname + parsed.search + parsed.hash;
    }
  } catch {
    // fall through
  }
  return "/";
}
