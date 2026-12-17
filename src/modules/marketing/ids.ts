/**
 * Marketing / tracking identifiers: formats, normalisation and the effective public config of a tenant.
 * Client-safe and pure (imported by tenant-settings.ts, the admin form, the public tag loader and tests).
 *
 * Every ID ends up inside a script URL or a vendor call, so it is validated twice: on save (bilingual field errors)
 * and again when the public page reads it (`resolveMarketing` drops anything that does not match), so a legacy or
 * hand-edited value can never inject markup or a foreign URL.
 */

export type ConsentMode = "ask" | "implied";

/** Stored shape of `settings.marketing` (all optional strings; validated on write and on read). */
export interface MarketingSettings {
  ga4Id?: string;
  gtmId?: string;
  adsId?: string;
  adsPurchaseLabel?: string;
  metaPixelId?: string;
  tiktokPixelId?: string;
  googleVerification?: string;
  facebookVerification?: string;
  tiktokVerification?: string;
  bingVerification?: string;
  consentMode: ConsentMode;
}

export type MarketingIdField = Exclude<keyof MarketingSettings, "consentMode">;

/** Public, validated config used to load tags on tenant pages (never contains secrets). */
export interface MarketingConfig {
  ga4Id: string | null;
  gtmId: string | null;
  adsId: string | null;
  adsPurchaseLabel: string | null;
  metaPixelId: string | null;
  tiktokPixelId: string | null;
  consentMode: ConsentMode;
}

/** `content` values of the site-verification `<meta>` tags. */
export interface VerificationCodes {
  google: string | null;
  facebook: string | null;
  tiktok: string | null;
  bing: string | null;
}

const RULES: Record<MarketingIdField, { re: RegExp; upper?: boolean }> = {
  ga4Id: { re: /^G-[A-Z0-9]{4,20}$/, upper: true },
  gtmId: { re: /^GTM-[A-Z0-9]{4,12}$/, upper: true },
  adsId: { re: /^AW-\d{6,15}$/, upper: true },
  adsPurchaseLabel: { re: /^[A-Za-z0-9_-]{4,64}$/ },
  metaPixelId: { re: /^\d{6,20}$/ },
  tiktokPixelId: { re: /^[A-Z0-9]{8,32}$/, upper: true },
  googleVerification: { re: /^[A-Za-z0-9_-]{10,100}$/ },
  facebookVerification: { re: /^[A-Za-z0-9]{10,64}$/ },
  tiktokVerification: { re: /^[A-Za-z0-9_-]{10,100}$/ },
  bingVerification: { re: /^[A-Fa-f0-9]{32}$/, upper: true },
};

/**
 * People paste whole snippets: `<meta name="google-site-verification" content="abc…" />`, `AW-123/label`, a URL with
 * `?id=G-…`. Pull the value out before validating.
 */
function extractValue(field: MarketingIdField, raw: string): string {
  let v = raw.trim();
  const content = v.match(/content\s*=\s*["']([^"']+)["']/i);
  if (content) v = content[1].trim();
  if (field === "ga4Id" || field === "gtmId" || field === "adsId") {
    const id = v.match(field === "ga4Id" ? /\bG-[A-Z0-9]{4,20}\b/i : field === "gtmId" ? /\bGTM-[A-Z0-9]{4,12}\b/i : /\bAW-\d{6,15}\b/i);
    if (id && v.length > id[0].length) v = id[0];
  }
  if (field === "metaPixelId") v = v.replace(/[\s-]/g, "");
  return v;
}

/** Normalised value, or null when it does not match the field's format. Empty input → null too. */
export function normalizeMarketingId(field: MarketingIdField, raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const v = extractValue(field, raw);
  if (!v) return null;
  const rule = RULES[field];
  const out = rule.upper ? v.toUpperCase() : v;
  return rule.re.test(out) ? out : null;
}

/** "AW-123456789/AbC-dEf" pasted into the Ads ID field → id + label. */
export function splitAdsConversion(raw: string): { adsId: string; label: string } | null {
  const m = raw.trim().match(/^(AW-\d{6,15})\/([A-Za-z0-9_-]{4,64})$/i);
  return m ? { adsId: m[1].toUpperCase(), label: m[2] } : null;
}

export function isConsentMode(v: unknown): v is ConsentMode {
  return v === "ask" || v === "implied";
}

type SettingsLike = {
  marketing?: Partial<MarketingSettings> | null;
  seo?: { googleAnalyticsId?: string; facebookPixelId?: string } | null;
};

/**
 * Effective public tracking config. `settings.marketing` wins; the legacy `seo.googleAnalyticsId` (G- or AW-) and
 * `seo.facebookPixelId` are used only when the Marketing section has no value of its own. Invalid values are dropped.
 */
export function resolveMarketing(settings: SettingsLike | null | undefined): MarketingConfig {
  const m = settings?.marketing ?? {};
  const legacyGoogle = settings?.seo?.googleAnalyticsId ?? "";
  const pick = (field: MarketingIdField, legacy?: string) => normalizeMarketingId(field, m[field]) ?? (legacy ? normalizeMarketingId(field, legacy) : null);
  const adsId = pick("adsId", legacyGoogle);
  return {
    ga4Id: pick("ga4Id", legacyGoogle),
    gtmId: pick("gtmId"),
    adsId,
    adsPurchaseLabel: adsId ? normalizeMarketingId("adsPurchaseLabel", m.adsPurchaseLabel) : null,
    metaPixelId: pick("metaPixelId", settings?.seo?.facebookPixelId),
    tiktokPixelId: pick("tiktokPixelId"),
    consentMode: isConsentMode(m.consentMode) ? m.consentMode : "ask",
  };
}

/** True when at least one tag would load (nothing is rendered otherwise: no banner, no scripts). */
export function hasAnyTag(c: MarketingConfig): boolean {
  return Boolean(c.ga4Id || c.gtmId || c.adsId || c.metaPixelId || c.tiktokPixelId);
}

/** Validated verification codes for the `<meta>` tags. */
export function resolveVerification(settings: SettingsLike | null | undefined): VerificationCodes {
  const m = settings?.marketing ?? {};
  return {
    google: normalizeMarketingId("googleVerification", m.googleVerification),
    facebook: normalizeMarketingId("facebookVerification", m.facebookVerification),
    tiktok: normalizeMarketingId("tiktokVerification", m.tiktokVerification),
    bing: normalizeMarketingId("bingVerification", m.bingVerification),
  };
}

/** Next.js `Metadata["verification"]` for the codes that are set (undefined when none). */
export function verificationMetadata(codes: VerificationCodes): { google?: string; other?: Record<string, string> } | undefined {
  const other: Record<string, string> = {};
  if (codes.facebook) other["facebook-domain-verification"] = codes.facebook;
  if (codes.tiktok) other["tiktok-developers-site-verification"] = codes.tiktok;
  if (codes.bing) other["msvalidate.01"] = codes.bing;
  const out: { google?: string; other?: Record<string, string> } = {};
  if (codes.google) out.google = codes.google;
  if (Object.keys(other).length) out.other = other;
  return out.google || out.other ? out : undefined;
}

/** Feed paths served on every ecommerce tenant host (see src/proxy.ts TENANT_HOST_FILES). */
export const FEED_PATHS = {
  google: "/feeds/google.xml",
  meta: "/feeds/meta.csv",
  tiktok: "/feeds/tiktok.xml",
} as const;
export type FeedKind = keyof typeof FEED_PATHS;
