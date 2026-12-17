import type { CategoryKey, ModuleKey } from "@/lib/categories";
import { ls } from "@/lib/i18n";

/**
 * Which public lead forms a tenant may receive (security finding 2-A): every site has the contact form; the other
 * keys belong to the module (and category) that renders the form. A submission with any other key is forged:
 * it is refused instead of landing in the admin inbox under an invented form name.
 */
const FORM_KEY_RULES: Record<string, { module?: ModuleKey; category?: CategoryKey }> = {
  contact: {},
  gym_trial: { module: "gym" },
  consultation: { module: "law" },
  quote: { module: "printing" },
  property_inquiry: { module: "realestate" },
  employer_request: { module: "recruiting" },
  // /custom-cake exists for bakeries only (restaurant module + bakery category)
  custom_cake: { module: "restaurant", category: "bakery" },
};

export interface FormKeyTenant {
  category: { key: string; modules: readonly ModuleKey[] };
}

export function formKeyAllowed(tc: FormKeyTenant, formKey: string): boolean {
  const rule = Object.hasOwn(FORM_KEY_RULES, formKey) ? FORM_KEY_RULES[formKey] : undefined;
  if (!rule) return false;
  if (rule.module && !tc.category.modules.includes(rule.module)) return false;
  return !rule.category || tc.category.key === rule.category;
}

/** The form keys a tenant accepts (for docs / admin filters). */
export function allowedFormKeys(tc: FormKeyTenant): string[] {
  return Object.keys(FORM_KEY_RULES).filter((k) => formKeyAllowed(tc, k));
}

/**
 * Rate limits shared by ALL lead forms of a tenant (rotating the form key no longer buys a fresh budget):
 * per visitor IP (publicFormGuard appends the IP to the bucket) and per normalised phone number.
 */
export const LEAD_RATE_LIMITS = {
  ip: { bucket: "form", limit: 5, windowSec: 600 },
  phone: { limit: 5, windowSec: 3600 },
} as const;

export const leadPhoneBucket = (normalisedPhone: string) => `form:phone:${normalisedPhone}`;

export const PHONE_LIMIT_MESSAGE = ls(
  "We have already received several messages from this phone number. Please wait an hour or call us directly.",
  "اس فون نمبر سے پہلے ہی کئی پیغامات موصول ہو چکے ہیں۔ براہ کرم ایک گھنٹہ انتظار کریں یا ہمیں براہ راست کال کریں۔",
);
