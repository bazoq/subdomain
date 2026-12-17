import { z } from "zod";
import { POLICY_SLUGS, ZONES_TOKEN, isTokenKey, type PolicySlug } from "./meta";

/**
 * `Tenant.settings.legal` — the store's policy settings, in their own key of the settings document.
 *
 * - `legalSettingsSchema` (READ): lenient, every field has a default; `parseLegalSettings()` never throws and keeps
 *   each field that validates on its own, so one bad value never hides the other settings or a policy page.
 * - `legalSettingsWriteSchema` (WRITE): strict, used by the admin save action; messages are shown as-is in the form.
 *
 * The key is written through `writeLegalSettings()` (./store.ts), which merges it into the raw settings document and
 * never touches the other keys. Client-safe (the admin form imports types and constants from here).
 */

export const OVERRIDE_MAX = 30_000;
export const RETURN_DAYS = { min: 1, max: 90, default: 7 } as const;
export const MIN_AGE = { min: 18, max: 30, default: 18 } as const;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/* ---------- READ ---------- */

const overrideSchema = z.object({ en: z.string().optional(), ur: z.string().optional() });
const policyConfigSchema = z.object({ enabled: z.boolean().default(true), override: overrideSchema.optional() });
export type PolicyConfig = z.infer<typeof policyConfigSchema>;

const policiesSchema = z.object({
  terms: policyConfigSchema.default({ enabled: true }),
  privacy: policyConfigSchema.default({ enabled: true }),
  returns: policyConfigSchema.default({ enabled: true }),
  shipping: policyConfigSchema.default({ enabled: true }),
  disclaimer: policyConfigSchema.default({ enabled: true }),
});

export const legalSettingsSchema = z.object({
  /** Registered / legal entity name, e.g. "Damascus Forge (Pvt.) Ltd."; `{legalName}` falls back to the store name. */
  legalName: z.string().optional(),
  legalNameUr: z.string().optional(),
  /** City whose courts have jurisdiction; `{jurisdictionCity}` falls back to the store city. */
  jurisdictionCity: z.string().optional(),
  jurisdictionCityUr: z.string().optional(),
  /** YYYY-MM-DD; `{effectiveDate}` falls back to the last save of these settings, then the store's creation date. */
  effectiveDate: z.string().regex(DATE_RE).optional(),
  returnDays: z.number().int().min(RETURN_DAYS.min).max(RETURN_DAYS.max).default(RETURN_DAYS.default),
  minAge: z.number().int().min(MIN_AGE.min).max(MIN_AGE.max).default(MIN_AGE.default),
  policies: policiesSchema.default({
    terms: { enabled: true },
    privacy: { enabled: true },
    returns: { enabled: true },
    shipping: { enabled: true },
    disclaimer: { enabled: true },
  }),
  /** ISO time of the last save (set by the server). */
  updatedAt: z.string().optional(),
});

export type LegalSettings = z.infer<typeof legalSettingsSchema>;

export const DEFAULT_LEGAL: LegalSettings = legalSettingsSchema.parse({});

function isRecord(v: unknown): v is Record<string, unknown> {
  return !!v && typeof v === "object" && !Array.isArray(v);
}

/** Lenient read of a `settings.legal` value. Never throws. */
export function parseLegalSettings(raw: unknown): LegalSettings {
  const whole = legalSettingsSchema.safeParse(raw ?? {});
  if (whole.success) return whole.data;
  if (!isRecord(raw)) return DEFAULT_LEGAL;

  const kept: Record<string, unknown> = {};
  const shape = legalSettingsSchema.shape as Record<string, z.ZodType>;
  for (const [key, schema] of Object.entries(shape)) {
    if (key === "policies" || !(key in raw)) continue;
    if (schema.safeParse(raw[key]).success) kept[key] = raw[key];
  }
  const policies: Record<string, PolicyConfig> = {};
  const src = isRecord(raw.policies) ? raw.policies : {};
  for (const slug of POLICY_SLUGS) {
    const p = isRecord(src[slug]) ? src[slug] : {};
    const o = isRecord(p.override) ? p.override : {};
    const override = {
      ...(typeof o.en === "string" ? { en: o.en } : {}),
      ...(typeof o.ur === "string" ? { ur: o.ur } : {}),
    };
    policies[slug] = { enabled: typeof p.enabled === "boolean" ? p.enabled : true, ...(override.en || override.ur ? { override } : {}) };
  }
  kept.policies = policies;
  const salvaged = legalSettingsSchema.safeParse(kept);
  return salvaged.success ? salvaged.data : DEFAULT_LEGAL;
}

/** `settings.legal` of a raw `Tenant.settings` document. */
export function legalFromSettingsDocument(settings: unknown): LegalSettings {
  return parseLegalSettings(isRecord(settings) ? settings.legal : undefined);
}

/** Owner text for a policy in `lang`, or "" (blank text counts as "use the default"). */
export function overrideText(legal: LegalSettings, slug: PolicySlug, lang: "en" | "ur"): string {
  return legal.policies[slug].override?.[lang]?.trim() ?? "";
}

/* ---------- WRITE ---------- */

export const LEGAL_MESSAGES = {
  fixFields: "Please fix the highlighted fields.",
  nameLength: "Keep the name under 160 characters.",
  cityLength: "Keep the city under 80 characters.",
  date: "Pick a valid date.",
  returnDays: `Enter a whole number of days from ${RETURN_DAYS.min} to ${RETURN_DAYS.max}.`,
  minAge: `Enter an age from ${MIN_AGE.min} to ${MIN_AGE.max}.`,
  overrideLength: `Keep the text under ${OVERRIDE_MAX.toLocaleString("en-US")} characters.`,
  unknownToken: (names: string[]) => `Unknown token${names.length > 1 ? "s" : ""} ${names.join(", ")}. Use only the tokens listed on this page.`,
  zonesLine: `Put {${ZONES_TOKEN}} on a line of its own.`,
  brackets: "Every [[ needs a matching ]].",
} as const;

const blankToUndefined = (v: unknown) => (typeof v === "string" && v.trim() === "" ? undefined : v);
const optionalText = (max: number, message: string) => z.preprocess(blankToUndefined, z.string().trim().max(max, message).optional());

/** Problems with the tokens / markers of an override text, or null. */
export function overrideProblem(text: string): string | null {
  const unknown = new Set<string>();
  for (const m of text.matchAll(/\{([A-Za-z][A-Za-z0-9]*)\}/g)) {
    if (!isTokenKey(m[1]) && m[1] !== ZONES_TOKEN) unknown.add(`{${m[1]}}`);
  }
  if (unknown.size) return LEGAL_MESSAGES.unknownToken([...unknown]);
  for (const line of text.split(/\r?\n/)) {
    if (line.includes(`{${ZONES_TOKEN}}`) && line.trim() !== `{${ZONES_TOKEN}}`) return LEGAL_MESSAGES.zonesLine;
  }
  const opens = text.split("[[").length - 1;
  const closes = text.split("]]").length - 1;
  if (opens !== closes) return LEGAL_MESSAGES.brackets;
  return null;
}

const overrideTextSchema = z.preprocess(
  blankToUndefined,
  z
    .string()
    .max(OVERRIDE_MAX, LEGAL_MESSAGES.overrideLength)
    .transform((v) => v.replace(/\r\n?/g, "\n").replace(/\s+$/, ""))
    .superRefine((v, ctx) => {
      const problem = overrideProblem(v);
      if (problem) ctx.addIssue({ code: "custom", message: problem });
    })
    .optional(),
);

const policyWriteSchema = z.object({
  enabled: z.boolean(),
  override: z.object({ en: overrideTextSchema, ur: overrideTextSchema }).optional(),
});

const intIn = (min: number, max: number, message: string) =>
  z.preprocess((v) => (typeof v === "string" && v.trim() !== "" ? Number(v) : v), z.number(message).int(message).min(min, message).max(max, message));

export const legalSettingsWriteSchema = z.object({
  legalName: optionalText(160, LEGAL_MESSAGES.nameLength),
  legalNameUr: optionalText(160, LEGAL_MESSAGES.nameLength),
  jurisdictionCity: optionalText(80, LEGAL_MESSAGES.cityLength),
  jurisdictionCityUr: optionalText(80, LEGAL_MESSAGES.cityLength),
  effectiveDate: z.preprocess(
    blankToUndefined,
    z
      .string()
      .trim()
      .refine((v) => DATE_RE.test(v) && !Number.isNaN(new Date(`${v}T00:00:00Z`).getTime()) && new Date(`${v}T00:00:00Z`).toISOString().startsWith(v), LEGAL_MESSAGES.date)
      .optional(),
  ),
  returnDays: intIn(RETURN_DAYS.min, RETURN_DAYS.max, LEGAL_MESSAGES.returnDays),
  minAge: intIn(MIN_AGE.min, MIN_AGE.max, LEGAL_MESSAGES.minAge),
  policies: z.object({
    terms: policyWriteSchema,
    privacy: policyWriteSchema,
    returns: policyWriteSchema,
    shipping: policyWriteSchema,
    disclaimer: policyWriteSchema,
  }),
});

export type LegalSettingsInput = z.input<typeof legalSettingsWriteSchema>;

/** Validated write → the stored shape (empty overrides removed). */
export function toStoredLegal(data: z.output<typeof legalSettingsWriteSchema>, now: Date = new Date()): LegalSettings {
  const policies = {} as LegalSettings["policies"];
  for (const slug of POLICY_SLUGS) {
    const p = data.policies[slug];
    const override = { ...(p.override?.en ? { en: p.override.en } : {}), ...(p.override?.ur ? { ur: p.override.ur } : {}) };
    policies[slug] = { enabled: p.enabled, ...(override.en || override.ur ? { override } : {}) };
  }
  return legalSettingsSchema.parse({
    legalName: data.legalName,
    legalNameUr: data.legalNameUr,
    jurisdictionCity: data.jurisdictionCity,
    jurisdictionCityUr: data.jurisdictionCityUr,
    effectiveDate: data.effectiveDate,
    returnDays: data.returnDays,
    minAge: data.minAge,
    policies,
    updatedAt: now.toISOString(),
  });
}

/** Zod issues → `{ "policies.terms.override.en": message, … }` for the admin form. */
export function legalFieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.map(String).join(".") || "form";
    if (!out[key]) out[key] = issue.message;
  }
  return out;
}
