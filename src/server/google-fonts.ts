import "server-only";
import { errorFields, log } from "@/lib/log";

/**
 * Template fonts without a render-blocking cross-origin stylesheet.
 *
 * A `<link rel="stylesheet" href="https://fonts.googleapis.com/css2?…">` blocks the first paint until a second origin
 * (DNS + TLS + CSS) answers — measured on the production demo it finished ~700 ms after the site's own CSS. Instead the
 * server fetches that CSS once (data cache, a week like the tenant layout) and the layout inlines it in a `<style>`:
 * the `@font-face` rules carry `font-display: swap`, so text paints at once in the fallback font and the woff2 files
 * (fonts.gstatic.com, already allowed by the CSP `font-src`) swap in when they arrive.
 *
 * Only `@font-face` blocks whose every `url()` is an https://fonts.gstatic.com file are accepted; anything else (or a
 * failed / slow fetch) returns null and the layout keeps the plain `<link>`.
 */

const GOOGLE_CSS_PREFIX = "https://fonts.googleapis.com/css2?";
/** Google serves woff2 + unicode-range subsets only to a modern browser user agent. */
const MODERN_UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
const MAX_CSS = 150_000;
const TIMEOUT_MS = 3_000;
const WEEK = 604_800;

/**
 * The CSS when it is nothing but `@font-face { … }` blocks with fonts.gstatic.com sources and `font-display: swap`;
 * otherwise null. Comments are dropped.
 */
export function safeFontFaceCss(css: string): string | null {
  if (!css || css.length > MAX_CSS) return null;
  const body = css.replace(/\/\*[^*]*\*+(?:[^/*][^*]*\*+)*\//g, "").trim();
  if (!body) return null;
  // no way to leave the <style> element, run script or pull in other CSS
  if (/[<>]|@import|expression\s*\(|javascript:|\\/i.test(body)) return null;
  const blocks = body.match(/@font-face\s*\{[^{}]*\}/g) ?? [];
  if (!blocks.length || blocks.join("").replace(/\s+/g, "") !== body.replace(/\s+/g, "")) return null;
  for (const b of blocks) {
    const urls = [...b.matchAll(/url\(\s*([^)]*?)\s*\)/g)].map((m) => m[1].replace(/^["']|["']$/g, ""));
    if (!urls.length || urls.some((u) => !/^https:\/\/fonts\.gstatic\.com\/[A-Za-z0-9/_.-]+$/.test(u))) return null;
    if (!/font-display\s*:\s*swap/.test(b)) return null;
  }
  return blocks.join("\n");
}

/** The inlinable CSS for a Google Fonts css2 URL (see the module note), or null to keep the `<link>`. */
export async function googleFontsCss(href: string | null | undefined): Promise<string | null> {
  if (!href || !href.startsWith(GOOGLE_CSS_PREFIX) || !href.includes("display=swap")) return null;
  try {
    const res = await fetch(href, { headers: { "user-agent": MODERN_UA }, next: { revalidate: WEEK }, signal: AbortSignal.timeout(TIMEOUT_MS) });
    if (!res.ok) {
      log.warn("google-fonts: css fetch failed, keeping the stylesheet link", { status: res.status });
      return null;
    }
    const css = safeFontFaceCss(await res.text());
    if (!css) log.warn("google-fonts: unexpected css, keeping the stylesheet link", { href });
    return css;
  } catch (err) {
    log.warn("google-fonts: css fetch error, keeping the stylesheet link", errorFields(err));
    return null;
  }
}
