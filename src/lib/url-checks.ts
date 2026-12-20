/*
 * Client-safe URL checks (no zod): @/modules/shared/validation re-exports them next to its zod schemas, but
 * code that runs in the browser imports them from here so zod stays out of the storefront bundles.
 */

export const HTTP_URL = /^https?:\/\/[^\s]+$/i;

/** True for absolute `http(s)://` URLs only (rejects javascript:, data:, protocol-relative). */
export function isHttpUrl(v: string | null | undefined): v is string {
  return !!v && HTTP_URL.test(v.trim());
}

/**
 * Google Maps *embed* URL suitable for an iframe `src`, or null.
 * Accepts only https on google.com / maps.google.com (incl. country TLDs such as google.com.pk)
 * with an embed path (`/maps/embed…`) or `output=embed`. Everything else (share links, other hosts,
 * javascript:) renders as a plain "open in maps" link instead.
 */
export function googleMapsEmbedUrl(raw: string | null | undefined): string | null {
  if (!raw) return null;
  let u: URL;
  try {
    u = new URL(raw.trim());
  } catch {
    return null;
  }
  if (u.protocol !== "https:") return null;
  if (!/^(www\.|maps\.)?google\.(com|com\.[a-z]{2}|co\.[a-z]{2}|[a-z]{2})$/.test(u.hostname)) return null;
  const isMapsPath = u.pathname === "/maps" || u.pathname.startsWith("/maps/");
  if (!isMapsPath) return null;
  const embed = u.pathname.startsWith("/maps/embed") || u.searchParams.get("output") === "embed";
  return embed ? u.toString() : null;
}

/** Image sources may be absolute http(s) URLs or site-relative paths. Empty allowed. */
export function isSafeImageUrl(v: string): boolean {
  const s = v.trim();
  if (!s) return true;
  if (s.startsWith("/") && !s.startsWith("//")) return true;
  return HTTP_URL.test(s);
}
