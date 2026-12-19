import { z } from "zod";
import { normalizePkPhone, safeExternalUrl, safeLinkHref } from "@/lib/utils";
import type { Lang } from "@/lib/i18n";
import { pkCityUr } from "@/lib/pk-cities";
import { DEFAULT_PAYMENT_SETTINGS, paymentSettingsSchema } from "@/server/payments/settings";
import { normalizeMarketingId, type MarketingIdField } from "@/modules/marketing/ids";

/**
 * `Tenant.settings` — one JSON document, two schemas:
 *
 * - `tenantSettingsSchema` (READ / storage shape): lenient. Every field has a default, strings are
 *   plain strings. Used by `parseSettings()` (public site, admin, seed, super provisioning) and by the
 *   transactional store (`src/server/settings/store.ts`) so a legacy or slightly-off value never breaks
 *   rendering or a flag flip in another section.
 * - `tenantSettingsWriteSchema` (WRITE): strict, per section. Pakistani phone numbers are normalised
 *   to `+92…` and rejected when invalid, e-mails must be e-mails, links must be safe http(s) URLs,
 *   colours must be 6-digit hex, SEO copy is length-limited. Used by the tenant settings action;
 *   every message is EN + UR so the admin form can show it as-is.
 *
 * Client-safe (no server-only imports): the settings form imports types/constants from here.
 */

/* ---------- bilingual field messages ---------- */

const m = (en: string, ur: string) => `${en} · ${ur}`;

export const SETTINGS_MESSAGES = {
  fixFields: m("Please fix the highlighted fields.", "براہ کرم نشان زد خانے درست کریں۔"),
  phoneRequired: m("Phone number is required", "فون نمبر درج کرنا ضروری ہے"),
  phone: m("Enter a valid Pakistani number, e.g. 0300 1234567 or 021 34567890", "درست پاکستانی نمبر درج کریں، مثلاً 0300 1234567 یا 021 34567890"),
  email: m("Enter a valid email address", "درست ای میل ایڈریس درج کریں"),
  url: m("Enter a full link starting with https://", "مکمل لنک درج کریں جو https:// سے شروع ہو"),
  link: m("Enter a page path like /shop or a full https:// link", "صفحے کا راستہ (مثلاً /shop) یا مکمل https:// لنک درج کریں"),
  image: m("Upload an image or paste an https:// image link", "تصویر اپلوڈ کریں یا https:// تصویر کا لنک لگائیں"),
  hex: m("Use a 6-digit hex colour like #1A2B3C, or leave blank", "6 ہندسوں کا ہیکس رنگ استعمال کریں، مثلاً #1A2B3C، یا خالی چھوڑ دیں"),
  mapEmbed: m("Paste the Google Maps embed link (starts with https://www.google.com/maps/embed)", "گوگل میپس کا ایمبیڈ لنک لگائیں (https://www.google.com/maps/embed سے شروع ہوتا ہے)"),
  seoTitle: m("Keep the title under 70 characters", "عنوان 70 حروف سے کم رکھیں"),
  seoDescription: m("Keep the description under 170 characters", "تفصیل 170 حروف سے کم رکھیں"),
  gaId: m("Google IDs start with G- (e.g. G-XXXXXXXXXX)", "گوگل آئی ڈی G- سے شروع ہوتی ہے (مثلاً G-XXXXXXXXXX)"),
  pixelId: m("A Pixel ID is a number of 6–20 digits", "پکسل آئی ڈی 6 سے 20 ہندسوں کا نمبر ہوتی ہے"),
  orderPrefix: m("1–6 capital letters or digits", "1 سے 6 بڑے حروف یا ہندسے"),
  announcementText: m("Enter the announcement text or turn the bar off", "اعلان کا متن درج کریں یا بار بند کر دیں"),
  textLength: m("Keep it under 160 characters", "160 حروف سے کم رکھیں"),
  hours: m("Enter both an opening and a closing time", "کھلنے اور بند ہونے کا وقت دونوں درج کریں"),
  wholeNumber: m("Enter a whole number, 0 or more", "0 یا اس سے بڑا مکمل عدد درج کریں"),
  addressLength: m("Keep the address under 300 characters", "پتہ 300 حروف سے کم رکھیں"),
  cityLength: m("Keep the city under 80 characters", "شہر کا نام 80 حروف سے کم رکھیں"),
  nameLength: m("Keep the name under 120 characters", "نام 120 حروف سے کم رکھیں"),
  ga4Id: m("A GA4 Measurement ID looks like G-XXXXXXXXXX (Admin › Data streams)", "GA4 میژرمنٹ آئی ڈی G-XXXXXXXXXX جیسی ہوتی ہے (Admin › Data streams)"),
  gtmId: m("A Tag Manager ID looks like GTM-XXXXXXX", "ٹیگ مینیجر آئی ڈی GTM-XXXXXXX جیسی ہوتی ہے"),
  adsId: m("A Google Ads ID looks like AW-123456789", "گوگل ایڈز آئی ڈی AW-123456789 جیسی ہوتی ہے"),
  adsLabel: m("A conversion label is 4–64 letters, digits, - or _ (the part after the / in AW-…/label)", "کنورژن لیبل 4 سے 64 حروف، ہندسے، - یا _ ہوتا ہے (AW-…/label میں / کے بعد والا حصہ)"),
  adsLabelNeedsId: m("Enter the Google Ads ID (AW-…) for this conversion label", "اس کنورژن لیبل کے لیے گوگل ایڈز آئی ڈی (AW-…) درج کریں"),
  metaPixelId: m("A Meta Pixel ID is a number of 6–20 digits (Events Manager › Data sources)", "میٹا پکسل آئی ڈی 6 سے 20 ہندسوں کا نمبر ہوتی ہے (Events Manager › Data sources)"),
  tiktokPixelId: m("A TikTok Pixel ID is 8–32 capital letters and digits (Events Manager › Web events)", "ٹک ٹاک پکسل آئی ڈی 8 سے 32 بڑے حروف اور ہندسوں پر مشتمل ہوتی ہے (Events Manager › Web events)"),
  verificationCode: m("Paste the code from the meta tag (the content=\"…\" value), or the whole tag", "میٹا ٹیگ والا کوڈ (content=\"…\" کی ویلیو) یا پورا ٹیگ لگائیں"),
  bingVerification: m("The msvalidate.01 code is 32 letters/digits (0–9, A–F)", "msvalidate.01 کوڈ 32 حروف/ہندسوں (0–9، A–F) پر مشتمل ہوتا ہے"),
  consentMode: m("Choose how visitors give cookie consent", "منتخب کریں کہ وزیٹر کوکی کی اجازت کیسے دیں"),
} as const;

/* ---------- READ schema (lenient, defaults everywhere) ---------- */

export const openingHoursSchema = z.array(
  z.object({
    day: z.number().int().min(0).max(6),
    open: z.string().default("09:00"),
    close: z.string().default("21:00"),
    closed: z.boolean().default(false),
  }),
);
export type OpeningHours = z.infer<typeof openingHoursSchema>;

/** Business identity beyond the `Tenant.name` column (which stays the English / Latin name). */
const businessSchema = z.object({
  /** Urdu-script business name for Urdu pages (header, footer, titles, meta); `Tenant.name` is the fallback. */
  nameUr: z.string().optional(),
});

const brandingSchema = z.object({
  logoUrl: z.string().optional(),
  faviconUrl: z.string().optional(),
  primaryColor: z.string().optional(),
  secondaryColor: z.string().optional(),
  accentColor: z.string().optional(),
  /**
   * White-label: hide the "Powered by <brand>" footer credit. Optional on read (undefined == false, see
   * `hidePoweredBy()` in templates/ui) so older documents and fixtures stay valid; the write schema
   * always stores an explicit boolean (default false).
   */
  hidePoweredBy: z.boolean().optional(),
});

const contactSchema = z.object({
  phone: z.string().default(""),
  phone2: z.string().optional(),
  whatsapp: z.string().default(""),
  email: z.string().default(""),
  address: z.string().default(""),
  city: z.string().default(""),
  /** Urdu-script address / city for Urdu pages (optional; English is the fallback, see `contactPlace`) */
  addressUr: z.string().optional(),
  cityUr: z.string().optional(),
  mapEmbedUrl: z.string().optional(),
});

const socialSchema = z.object({
  facebook: z.string().optional(),
  instagram: z.string().optional(),
  tiktok: z.string().optional(),
  youtube: z.string().optional(),
  linkedin: z.string().optional(),
  twitter: z.string().optional(),
});

const languagesSchema = z.object({
  urduEnabled: z.boolean().default(false),
  defaultLang: z.enum(["en", "ur"]).default("en"),
});

const commerceSchema = z.object({
  currency: z.literal("PKR").default("PKR"),
  codEnabled: z.boolean().default(true),
  minOrder: z.number().int().min(0).default(0),
  freeShippingAbove: z.number().int().min(0).optional(),
  defaultShippingFee: z.number().int().min(0).default(200),
  orderPrefix: z.string().max(6).default("ORD"),
  whatsappOrders: z.boolean().default(true),
  ageConfirmation: z.boolean().default(false),
  lowStockThreshold: z.number().int().min(0).default(5),
  /** product reviews on the product page (customers write them, the store approves each one before it shows) */
  reviews: z.boolean().default(true),
});

const restaurantSchema = z.object({
  acceptingOrders: z.boolean().default(true),
  delivery: z.boolean().default(true),
  pickup: z.boolean().default(true),
  dineIn: z.boolean().default(false),
  reservations: z.boolean().default(false),
  minDeliveryOrder: z.number().int().min(0).default(500),
  defaultDeliveryFee: z.number().int().min(0).default(100),
  prepTimeMins: z.number().int().min(0).default(30),
  soundAlerts: z.boolean().default(true),
});

const seoSchema = z.object({
  title: z.string().optional(),
  description: z.string().optional(),
  ogImageUrl: z.string().optional(),
  /** legacy: superseded by `marketing.ga4Id` / `marketing.adsId` (read as a fallback, cleared when Marketing is saved) */
  googleAnalyticsId: z.string().optional(),
  /** legacy: superseded by `marketing.metaPixelId` (fallback, see `resolveMarketing`) */
  facebookPixelId: z.string().optional(),
});

/**
 * Tracking IDs, verification codes and the consent mode (src/modules/marketing). Public values only: the server
 * tokens (Meta Conversions API, TikTok Events API) are sealed in the separate top-level key `marketingSecrets`,
 * which this schema does not own, so they never reach `TenantSettings` or a browser.
 */
const marketingSchema = z.object({
  ga4Id: z.string().optional(),
  gtmId: z.string().optional(),
  adsId: z.string().optional(),
  adsPurchaseLabel: z.string().optional(),
  metaPixelId: z.string().optional(),
  tiktokPixelId: z.string().optional(),
  googleVerification: z.string().optional(),
  facebookVerification: z.string().optional(),
  tiktokVerification: z.string().optional(),
  bingVerification: z.string().optional(),
  /** "ask": consent banner, nothing tracked before a choice (default) · "implied": no banner, consent granted */
  consentMode: z.enum(["ask", "implied"]).catch("ask").default("ask"),
});

const notificationsSchema = z.object({
  emailTo: z.string().optional(),
  whatsappTo: z.string().optional(),
});

const announcementSchema = z.object({
  enabled: z.boolean().default(false),
  text: z.string().default(""),
  textUr: z.string().optional(),
  link: z.string().optional(),
});

// zod 4: `.default(v)` returns `v` as-is (inner defaults are NOT applied), so every section default
// below is the complete object. TypeScript enforces this: the default must match the output type.
export const tenantSettingsSchema = z.object({
  business: businessSchema.default({}),
  branding: brandingSchema.default({}),
  contact: contactSchema.default({ phone: "", whatsapp: "", email: "", address: "", city: "" }),
  social: socialSchema.default({}),
  languages: languagesSchema.default({ urduEnabled: false, defaultLang: "en" }),
  commerce: commerceSchema.default({
    currency: "PKR",
    codEnabled: true,
    minOrder: 0,
    defaultShippingFee: 200,
    orderPrefix: "ORD",
    whatsappOrders: true,
    ageConfirmation: false,
    lowStockThreshold: 5,
    reviews: true,
  }),
  restaurant: restaurantSchema.default({
    acceptingOrders: true,
    delivery: true,
    pickup: true,
    dineIn: false,
    reservations: false,
    minDeliveryOrder: 500,
    defaultDeliveryFee: 100,
    prepTimeMins: 30,
    soundAlerts: true,
  }),
  hours: openingHoursSchema.default([]),
  seo: seoSchema.default({}),
  marketing: marketingSchema.default({ consentMode: "ask" }),
  notifications: notificationsSchema.default({}),
  announcement: announcementSchema.default({ enabled: false, text: "" }),
  /** manual payment methods + COD rules (src/server/payments/settings.ts); saved only by the admin payments page */
  payments: paymentSettingsSchema.default(DEFAULT_PAYMENT_SETTINGS),
});

export type TenantSettings = z.infer<typeof tenantSettingsSchema>;
export type SettingsSection = keyof TenantSettings;

/** Object sections (everything except `hours`), used for per-field salvage on read. */
const SECTION_OBJECTS: Partial<Record<SettingsSection, z.ZodObject>> = {
  business: businessSchema,
  branding: brandingSchema,
  contact: contactSchema,
  social: socialSchema,
  languages: languagesSchema,
  commerce: commerceSchema,
  restaurant: restaurantSchema,
  seo: seoSchema,
  marketing: marketingSchema,
  notifications: notificationsSchema,
  announcement: announcementSchema,
  payments: paymentSettingsSchema,
};

function isRecord(v: unknown): v is Record<string, unknown> {
  return !!v && typeof v === "object" && !Array.isArray(v);
}

/**
 * Lenient read: never throws. A valid document is returned as-is (with defaults filled). When the
 * stored blob is off, the fallback is per field, not per document: each section keeps the fields that
 * validate on their own and defaults the rest; a corrupt `hours` array keeps its valid entries.
 */
export function parseSettings(raw: unknown): TenantSettings {
  const whole = tenantSettingsSchema.safeParse(raw ?? {});
  if (whole.success) return whole.data;

  const src = isRecord(raw) ? raw : {};
  const salvaged: Record<string, unknown> = {};
  const shape = tenantSettingsSchema.shape as Record<string, z.ZodType>;
  for (const key of Object.keys(shape) as SettingsSection[]) {
    const value = src[key];
    if (value === undefined) continue; // default
    if (shape[key].safeParse(value).success) {
      salvaged[key] = value;
      continue;
    }
    if (key === "hours") {
      if (Array.isArray(value)) salvaged.hours = value.filter((h) => openingHoursSchema.element.safeParse(h).success);
      continue;
    }
    const inner = SECTION_OBJECTS[key];
    if (!inner || !isRecord(value)) continue; // default
    const kept: Record<string, unknown> = {};
    for (const [field, fieldSchema] of Object.entries(inner.shape as Record<string, z.ZodType>)) {
      if (field in value && fieldSchema.safeParse(value[field]).success) kept[field] = value[field];
    }
    if (shape[key].safeParse(kept).success) salvaged[key] = kept;
  }
  return tenantSettingsSchema.parse(salvaged);
}

export const DEFAULT_HOURS: OpeningHours = [0, 1, 2, 3, 4, 5, 6].map((day) => ({
  day,
  open: "10:00",
  close: "22:00",
  closed: false,
}));

/* ---------- WRITE schema (strict, per section, bilingual messages) ---------- */

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const HEX_RE = /^#[0-9a-fA-F]{6}$/;
const TIME_RE = /^\d{2}:\d{2}$/;
const GA_RE = /^(G|UA|AW|GT)-[A-Z0-9-]{4,}$/i;
const PIXEL_RE = /^\d{6,20}$/;
const ORDER_PREFIX_RE = /^[A-Z0-9]{1,6}$/;
const SITE_PATH_RE = /^\/(?!\/)\S*$/;

type Validator = (v: string) => string | null;

const validPkPhone: Validator = (v) => normalizePkPhone(v);
const validEmail: Validator = (v) => (v.length <= 120 && EMAIL_RE.test(v) ? v : null);
const validHex: Validator = (v) => (HEX_RE.test(v) ? v.toUpperCase() : null);
/** Absolute http(s) URL; a bare domain such as `facebook.com/page` gets `https://`. */
const validExternalUrl: Validator = (v) => {
  const r = safeLinkHref(v);
  return r && r.external && /^https?:/i.test(r.href) && r.href.length <= 1000 ? r.href : null;
};
/** Same-origin path (`/shop`, `#offers`) or absolute http(s) URL; bare words become paths. */
const validSiteLink: Validator = (v) => {
  const r = safeLinkHref(v);
  if (!r || r.href.length > 1000) return null;
  if (r.external && !/^https?:/i.test(r.href)) return null;
  return r.href;
};
/** Uploaded asset URL (R2 public URL) or same-origin path. */
const validImageUrl: Validator = (v) => (SITE_PATH_RE.test(v) && v.length <= 1000 ? v : safeExternalUrl(v));
/** Google Maps embed `src`: https on a google.* host with a `/maps/embed…` path (or `output=embed`). */
const validMapEmbedUrl: Validator = (v) => {
  let u: URL;
  try {
    u = new URL(v);
  } catch {
    return null;
  }
  if (u.protocol !== "https:") return null;
  if (!/^(www\.|maps\.)?google\.(com|com\.[a-z]{2}|co\.[a-z]{2}|[a-z]{2})$/.test(u.hostname)) return null;
  if (u.pathname !== "/maps" && !u.pathname.startsWith("/maps/")) return null;
  return u.pathname.startsWith("/maps/embed") || u.searchParams.get("output") === "embed" ? u.toString() : null;
};
const validGaId: Validator = (v) => (GA_RE.test(v) ? v.toUpperCase() : null);
const validPixelId: Validator = (v) => (PIXEL_RE.test(v) ? v : null);
/** Tracking ID / verification code in the format of `field` (src/modules/marketing/ids.ts; pasted snippets accepted). */
const marketingId =
  (field: MarketingIdField): Validator =>
  (v) =>
    normalizeMarketingId(field, v);

const blankToUndefined = (v: unknown) => (typeof v === "string" && v.trim() === "" ? undefined : v);

function checked(validate: Validator, message: string) {
  return z.string().trim().transform((v, ctx) => {
    const out = validate(v);
    if (out === null) {
      ctx.addIssue({ code: "custom", message });
      return z.NEVER;
    }
    return out;
  });
}
/** Required string field with a strict format (blank → `requiredMessage`). */
function required(validate: Validator, message: string, requiredMessage: string) {
  return z.string().trim().min(1, requiredMessage).pipe(checked(validate, message));
}
/** Stored as `""` when blank (fields whose read shape is `string` with `default("")`). */
function orBlank(validate: Validator, message: string) {
  return z.string().trim().transform((v, ctx) => {
    if (v === "") return "";
    const out = validate(v);
    if (out === null) {
      ctx.addIssue({ code: "custom", message });
      return z.NEVER;
    }
    return out;
  });
}
/** Stored as `undefined` when blank (fields whose read shape is `string | undefined`). */
function optional(validate: Validator, message: string) {
  return z.preprocess(blankToUndefined, checked(validate, message).optional());
}
function optionalText(max: number, message: string) {
  return z.preprocess(blankToUndefined, z.string().trim().max(max, message).optional());
}
const wholeNumber = z.number(SETTINGS_MESSAGES.wholeNumber).int(SETTINGS_MESSAGES.wholeNumber).min(0, SETTINGS_MESSAGES.wholeNumber);

export const tenantSettingsWriteSchema = z.object({
  business: businessSchema.extend({
    nameUr: optionalText(120, SETTINGS_MESSAGES.nameLength),
  }),
  branding: brandingSchema.extend({
    logoUrl: optional(validImageUrl, SETTINGS_MESSAGES.image),
    faviconUrl: optional(validImageUrl, SETTINGS_MESSAGES.image),
    primaryColor: optional(validHex, SETTINGS_MESSAGES.hex),
    secondaryColor: optional(validHex, SETTINGS_MESSAGES.hex),
    accentColor: optional(validHex, SETTINGS_MESSAGES.hex),
    hidePoweredBy: z.boolean().default(false),
  }),
  contact: contactSchema.extend({
    phone: required(validPkPhone, SETTINGS_MESSAGES.phone, SETTINGS_MESSAGES.phoneRequired),
    phone2: optional(validPkPhone, SETTINGS_MESSAGES.phone),
    whatsapp: orBlank(validPkPhone, SETTINGS_MESSAGES.phone),
    email: orBlank(validEmail, SETTINGS_MESSAGES.email),
    address: z.string().trim().max(300, SETTINGS_MESSAGES.addressLength),
    city: z.string().trim().max(80, SETTINGS_MESSAGES.cityLength),
    addressUr: optionalText(300, SETTINGS_MESSAGES.addressLength),
    cityUr: optionalText(80, SETTINGS_MESSAGES.cityLength),
    mapEmbedUrl: optional(validMapEmbedUrl, SETTINGS_MESSAGES.mapEmbed),
  }),
  social: socialSchema.extend({
    facebook: optional(validExternalUrl, SETTINGS_MESSAGES.url),
    instagram: optional(validExternalUrl, SETTINGS_MESSAGES.url),
    tiktok: optional(validExternalUrl, SETTINGS_MESSAGES.url),
    youtube: optional(validExternalUrl, SETTINGS_MESSAGES.url),
    linkedin: optional(validExternalUrl, SETTINGS_MESSAGES.url),
    twitter: optional(validExternalUrl, SETTINGS_MESSAGES.url),
  }),
  languages: languagesSchema,
  commerce: commerceSchema.extend({
    minOrder: wholeNumber.default(0),
    freeShippingAbove: wholeNumber.optional(),
    defaultShippingFee: wholeNumber.default(200),
    orderPrefix: z.string().trim().toUpperCase().regex(ORDER_PREFIX_RE, SETTINGS_MESSAGES.orderPrefix).default("ORD"),
    lowStockThreshold: wholeNumber.default(5),
  }),
  restaurant: restaurantSchema.extend({
    minDeliveryOrder: wholeNumber.default(500),
    defaultDeliveryFee: wholeNumber.default(100),
    prepTimeMins: wholeNumber.default(30),
  }),
  hours: openingHoursSchema.superRefine((rows, ctx) => {
    rows.forEach((h, i) => {
      if (!h.closed && (!TIME_RE.test(h.open) || !TIME_RE.test(h.close))) ctx.addIssue({ code: "custom", message: SETTINGS_MESSAGES.hours, path: [i] });
    });
  }),
  seo: seoSchema.extend({
    title: optionalText(70, SETTINGS_MESSAGES.seoTitle),
    description: optionalText(170, SETTINGS_MESSAGES.seoDescription),
    ogImageUrl: optional(validImageUrl, SETTINGS_MESSAGES.image),
    // legacy fields, no longer in the SEO form (Settings › Marketing): keep a valid stored value, drop an invalid one
    // silently so it can never block an SEO save
    googleAnalyticsId: z.preprocess((v) => (typeof v === "string" && validGaId(v.trim()) ? validGaId(v.trim()) : undefined), z.string().optional()),
    facebookPixelId: z.preprocess((v) => (typeof v === "string" && validPixelId(v.trim()) ? v.trim() : undefined), z.string().optional()),
  }),
  marketing: marketingSchema
    .extend({
      ga4Id: optional(marketingId("ga4Id"), SETTINGS_MESSAGES.ga4Id),
      gtmId: optional(marketingId("gtmId"), SETTINGS_MESSAGES.gtmId),
      adsId: optional(marketingId("adsId"), SETTINGS_MESSAGES.adsId),
      adsPurchaseLabel: optional(marketingId("adsPurchaseLabel"), SETTINGS_MESSAGES.adsLabel),
      metaPixelId: optional(marketingId("metaPixelId"), SETTINGS_MESSAGES.metaPixelId),
      tiktokPixelId: optional(marketingId("tiktokPixelId"), SETTINGS_MESSAGES.tiktokPixelId),
      googleVerification: optional(marketingId("googleVerification"), SETTINGS_MESSAGES.verificationCode),
      facebookVerification: optional(marketingId("facebookVerification"), SETTINGS_MESSAGES.verificationCode),
      tiktokVerification: optional(marketingId("tiktokVerification"), SETTINGS_MESSAGES.verificationCode),
      bingVerification: optional(marketingId("bingVerification"), SETTINGS_MESSAGES.bingVerification),
      consentMode: z.enum(["ask", "implied"], SETTINGS_MESSAGES.consentMode).default("ask"),
    })
    .superRefine((v, ctx) => {
      if (v.adsPurchaseLabel && !v.adsId) ctx.addIssue({ code: "custom", message: SETTINGS_MESSAGES.adsLabelNeedsId, path: ["adsId"] });
    }),
  notifications: notificationsSchema.extend({
    emailTo: optional(validEmail, SETTINGS_MESSAGES.email),
    whatsappTo: optional(validPkPhone, SETTINGS_MESSAGES.phone),
  }),
  announcement: announcementSchema
    .extend({
      text: z.string().trim().max(160, SETTINGS_MESSAGES.textLength).default(""),
      textUr: optionalText(160, SETTINGS_MESSAGES.textLength),
      link: optional(validSiteLink, SETTINGS_MESSAGES.link),
    })
    .superRefine((a, ctx) => {
      if (a.enabled && !a.text) ctx.addIssue({ code: "custom", message: SETTINGS_MESSAGES.announcementText, path: ["text"] });
    }),
});

export type TenantSettingsWrite = z.infer<typeof tenantSettingsWriteSchema>;

/**
 * Zod issues from a `tenantSettingsWriteSchema` section → `{ fieldKey: message }` as the settings
 * form expects: field names for object sections, `hours.<day>` for opening hours (the schema reports
 * the array index; `submitted` is the array that was validated, in the same order).
 */
export function settingsFieldErrors(section: SettingsSection, error: z.ZodError, submitted?: unknown): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    let key = issue.path.map(String).join(".");
    if (section === "hours") {
      const idx = Number(issue.path[0]);
      const row = Array.isArray(submitted) ? (submitted[idx] as { day?: unknown } | undefined) : undefined;
      key = `hours.${typeof row?.day === "number" ? row.day : Number.isInteger(idx) ? idx : "all"}`;
    }
    if (!key) key = section;
    if (!out[key]) out[key] = issue.message;
  }
  return out;
}

/* ---------- localized contact place ---------- */

const URDU_SCRIPT = /[؀-ۿ]/;

/**
 * Business name to show in `lang`: on Urdu pages `settings.business.nameUr` when the tenant entered one in Urdu
 * script, else the `Tenant.name` column (the English / Latin name, which English pages always use).
 */
export function businessName(name: string, settings: { business?: { nameUr?: string } } | null | undefined, lang: Lang): string {
  if (lang === "ur") {
    const ur = settings?.business?.nameUr?.trim();
    if (ur && URDU_SCRIPT.test(ur)) return ur;
  }
  return name;
}

/**
 * "address, city" without repeating the city when the address already names it ("Main Boulevard, Lahore" +
 * "Lahore"). An Urdu address is joined with the Urdu comma.
 */
export function joinAddress(address: string | null | undefined, city: string | null | undefined): string {
  const a = (address ?? "").trim().replace(/[,،\s]+$/, "");
  const c = (city ?? "").trim();
  if (!a) return c;
  if (!c) return a;
  const esc = c.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  if (new RegExp(`(^|[\\s,،\\-])${esc}($|[\\s,،.۔\\-])`, "iu").test(a)) return a;
  return URDU_SCRIPT.test(a) ? `${a}، ${c}` : `${a}, ${c}`;
}

export type ContactPlace = {
  /** street address in the page language (the English one when no Urdu address was entered) */
  address: string;
  /** city in the page language (on Urdu pages: `cityUr`, else the Urdu name of a known city, else the English) */
  city: string;
  /** address + city in one script: an English-only address keeps the English city, so the line never mixes scripts */
  full: string;
  /** English address + city, for map searches (Google geocodes the Latin address best) and admin screens */
  fullEn: string;
};

/**
 * Address and city to show in `lang`. English pages use `address` / `city`. Urdu pages use `addressUr` /
 * `cityUr` when the tenant filled them in; a missing Urdu city falls back to the Urdu name of a known
 * Pakistani city ("Lahore" → "لاہور"), and a missing Urdu address to the English one.
 */
export function contactPlace(contact: Pick<TenantSettings["contact"], "address" | "city" | "addressUr" | "cityUr">, lang: Lang): ContactPlace {
  const address = (contact.address ?? "").trim();
  const city = (contact.city ?? "").trim();
  const fullEn = joinAddress(address, city);
  if (lang !== "ur") return { address, city, full: fullEn, fullEn };
  const addressUr = contact.addressUr?.trim() ?? "";
  const cityUr = contact.cityUr?.trim() || pkCityUr(city) || city;
  return {
    address: addressUr || address,
    city: cityUr,
    full: addressUr ? joinAddress(addressUr, cityUr) : address ? fullEn : cityUr,
    fullEn,
  };
}
