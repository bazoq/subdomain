import type { Lang } from "@/lib/i18n";

/**
 * Legal policy identifiers, URLs and labels. Client-safe and tiny on purpose: the checkout consent note and the
 * footer links import this file, the long policy texts (./content) are only ever loaded on the server.
 */

export const POLICY_SLUGS = ["terms", "privacy", "returns", "shipping", "disclaimer"] as const;
export type PolicySlug = (typeof POLICY_SLUGS)[number];

export function isPolicySlug(v: unknown): v is PolicySlug {
  return typeof v === "string" && (POLICY_SLUGS as readonly string[]).includes(v);
}

/** Public URL of a policy (fixed contract with the checkout, see PROGRAM.md "Fixed paths"). */
export function policyPath(slug: PolicySlug): string {
  return `/policies/${slug}`;
}

type Bi = { en: string; ur: string };

/** Full page titles (h1, <title>, breadcrumb). */
export const POLICY_TITLES: Record<PolicySlug, Bi> = {
  terms: { en: "Terms & Conditions", ur: "شرائط و ضوابط" },
  privacy: { en: "Privacy Policy", ur: "پرائیویسی پالیسی" },
  returns: { en: "Returns, Refunds & Exchange Policy", ur: "واپسی، رقم کی واپسی اور تبادلے کی پالیسی" },
  shipping: { en: "Shipping & Delivery Policy", ur: "شپنگ اور ڈیلیوری پالیسی" },
  disclaimer: { en: "Product Use, Safety & Liability Disclaimer", ur: "مصنوعات کے استعمال، حفاظت اور ذمہ داری سے متعلق اعلانِ دستبرداری" },
};

/** Short names for link lists (checkout consent sentence, footer row). */
export const POLICY_SHORT: Record<PolicySlug, Bi> = {
  terms: { en: "Terms & Conditions", ur: "شرائط و ضوابط" },
  privacy: { en: "Privacy Policy", ur: "پرائیویسی پالیسی" },
  returns: { en: "Returns Policy", ur: "واپسی کی پالیسی" },
  shipping: { en: "Shipping Policy", ur: "شپنگ پالیسی" },
  disclaimer: { en: "Product Use Disclaimer", ur: "مصنوعات کے استعمال کا اعلانِ دستبرداری" },
};

export function policyTitle(slug: PolicySlug, lang: Lang): string {
  return POLICY_TITLES[slug][lang];
}

export function policyShortTitle(slug: PolicySlug, lang: Lang): string {
  return POLICY_SHORT[slug][lang];
}

/**
 * Older free-form pages (Admin › Pages, /p/<slug>) that the policy pages replace. When the matching policy is enabled,
 * /p/<alias> permanently redirects to /policies/<slug> and is left out of the sitemap, so a store never publishes two
 * competing versions of the same policy. Demo stores were seeded with `privacy-policy` and `terms`.
 */
export const LEGAL_PAGE_ALIASES: Readonly<Record<string, PolicySlug>> = {
  "privacy-policy": "privacy",
  privacy: "privacy",
  "privacy-notice": "privacy",
  terms: "terms",
  "terms-and-conditions": "terms",
  "terms-conditions": "terms",
  "terms-of-service": "terms",
  "terms-of-use": "terms",
  "return-policy": "returns",
  "returns-policy": "returns",
  returns: "returns",
  "refund-policy": "returns",
  "return-and-refund-policy": "returns",
  "returns-and-refunds": "returns",
  "exchange-policy": "returns",
  "shipping-policy": "shipping",
  shipping: "shipping",
  "delivery-policy": "shipping",
  "shipping-and-delivery": "shipping",
  disclaimer: "disclaimer",
  "product-disclaimer": "disclaimer",
};

export function aliasPolicy(pageSlug: string): PolicySlug | null {
  return LEGAL_PAGE_ALIASES[pageSlug.trim().toLowerCase()] ?? null;
}

/** Text tokens the policy texts (defaults and owner overrides) may use. */
export const TOKEN_KEYS = [
  "storeName",
  "legalName",
  "tradingName",
  "address",
  "city",
  "phone",
  "whatsapp",
  "email",
  "domain",
  "effectiveDate",
  "jurisdictionCity",
  "returnDays",
  "minAge",
  "freeShippingAbove",
  "shippingFee",
] as const;
export type TokenKey = (typeof TOKEN_KEYS)[number];

/** Block token: a paragraph made of only this token renders the delivery-zones table (or nothing when there are no zones). */
export const ZONES_TOKEN = "deliveryZones";

export function isTokenKey(v: string): v is TokenKey {
  return (TOKEN_KEYS as readonly string[]).includes(v);
}

/** Admin help: what each token becomes. */
export const TOKEN_HELP: Record<TokenKey | typeof ZONES_TOKEN, string> = {
  storeName: "Store name (Urdu pages use the Urdu name from Settings › Business when set)",
  legalName: "Legal entity name (falls back to the store name)",
  tradingName: "Store name, only when it differs from the legal name (use inside [[ ]])",
  address: "Full address including the city (Settings › Contact)",
  city: "City (Settings › Contact)",
  phone: "Phone number (Settings › Contact)",
  whatsapp: "WhatsApp number (Settings › Contact)",
  email: "Email address (Settings › Contact)",
  domain: "Website domain the page is viewed on",
  effectiveDate: "Effective / last-updated date",
  jurisdictionCity: "City whose courts have jurisdiction (falls back to the store city)",
  returnDays: "Return window in days",
  minAge: "Minimum buyer age",
  freeShippingAbove: "Free-shipping threshold (Settings › Store), when set",
  shippingFee: "Standard shipping fee (Settings › Store)",
  deliveryZones: "On its own line: table of your active delivery zones (Shipping page)",
};
