/**
 * Visitor consent for analytics / advertising cookies. Pure helpers (client + server + tests).
 *
 * Stored in the first-party cookie `sf_consent` for 6 months: `v1.<analytics 0|1>.<ads 0|1>.<unix seconds>`, e.g.
 * `v1.1.0.1765870000`. Not HttpOnly (the browser-side tag loader reads it); SameSite=Lax; Secure on https. The server
 * reads it too: server-side purchase events (Meta Conversions API, TikTok Events API) are only sent with ads consent.
 *
 * Google Consent Mode v2 signals derived from it: analytics → analytics_storage; ads → ad_storage, ad_user_data,
 * ad_personalization.
 */
import type { ConsentMode } from "./ids";

export const CONSENT_COOKIE = "sf_consent";
/** Window event that reopens the consent preferences (CookieSettingsLink; `a[href="#cookie-settings"]` also works). */
export const CONSENT_SETTINGS_EVENT = "sf:consent-settings";
/** Window event the tag loader fires once the preferences can be reopened. */
export const CONSENT_READY_EVENT = "sf:consent-ready";
export const CONSENT_MAX_AGE_SECONDS = 182 * 24 * 60 * 60; // ~6 months
const VERSION = "v1";

export interface ConsentChoice {
  analytics: boolean;
  ads: boolean;
}

export interface StoredConsent extends ConsentChoice {
  /** unix seconds of the choice */
  at: number;
}

export const CONSENT_NONE: ConsentChoice = { analytics: false, ads: false };
export const CONSENT_ALL: ConsentChoice = { analytics: true, ads: true };

export function serializeConsent(c: ConsentChoice, nowSeconds: number = Math.floor(Date.now() / 1000)): string {
  return `${VERSION}.${c.analytics ? 1 : 0}.${c.ads ? 1 : 0}.${Math.floor(nowSeconds)}`;
}

/** Parse the cookie value; null when absent, malformed, from another version, or older than 6 months. */
export function parseConsent(value: string | null | undefined, nowSeconds: number = Math.floor(Date.now() / 1000)): StoredConsent | null {
  if (!value) return null;
  const m = /^v1\.([01])\.([01])\.(\d{9,11})$/.exec(value.trim());
  if (!m) return null;
  const at = Number(m[3]);
  if (at > nowSeconds + 300 || nowSeconds - at > CONSENT_MAX_AGE_SECONDS) return null;
  return { analytics: m[1] === "1", ads: m[2] === "1", at };
}

/** Effective consent: "implied" mode grants everything; "ask" uses the stored choice (nothing before a choice). */
export function effectiveConsent(mode: ConsentMode, stored: ConsentChoice | null): ConsentChoice {
  if (mode === "implied") return CONSENT_ALL;
  return stored ? { analytics: stored.analytics, ads: stored.ads } : CONSENT_NONE;
}

export type GoogleConsentState = {
  ad_storage: "granted" | "denied";
  ad_user_data: "granted" | "denied";
  ad_personalization: "granted" | "denied";
  analytics_storage: "granted" | "denied";
};

/** Google Consent Mode v2 parameters for a choice. */
export function googleConsent(c: ConsentChoice): GoogleConsentState {
  const ads = c.ads ? "granted" : "denied";
  return { ad_storage: ads, ad_user_data: ads, ad_personalization: ads, analytics_storage: c.analytics ? "granted" : "denied" };
}

/** `Set-Cookie`-style attribute string for `document.cookie`. */
export function consentCookieString(c: ConsentChoice, secure: boolean, nowSeconds?: number): string {
  return `${CONSENT_COOKIE}=${serializeConsent(c, nowSeconds)}; Max-Age=${CONSENT_MAX_AGE_SECONDS}; Path=/; SameSite=Lax${secure ? "; Secure" : ""}`;
}

/** Read `sf_consent` from a `document.cookie` / `Cookie` header string. */
export function consentFromCookieHeader(header: string | null | undefined, nowSeconds?: number): StoredConsent | null {
  if (!header) return null;
  for (const part of header.split(";")) {
    const i = part.indexOf("=");
    if (i < 0) continue;
    if (part.slice(0, i).trim() === CONSENT_COOKIE) return parseConsent(decodeURIComponent(part.slice(i + 1).trim()), nowSeconds);
  }
  return null;
}
