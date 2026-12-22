/**
 * Client-side pre-check of the shared lead form (ContactForm): the same required / phone / email rules and the same
 * localized messages as the server action (`submitLead`: leadSchema + `publicZodFailure`), so an empty or mistyped
 * submit shows its errors at once instead of after a server round trip (~2 s on a busy server). The server still
 * validates everything; this file only decides when not to send.
 *
 * Client-safe on purpose: `publicMessages` (server-only) and `normalizeContactPhone` (zod module) are mirrored here, and
 * tests/unit/fu1-followups.test.ts keeps both copies equal.
 */
import { ls, t, type Lang } from "@/lib/i18n";
import { normalizePkPhone } from "@/lib/utils";

/** Mirrors of `publicMessages` in src/modules/shared/public-form.ts (kept equal by the unit test). */
export const leadMessages = {
  fixFields: ls("Please fix the highlighted fields.", "براہ کرم نشان زد خانے درست کریں۔"),
  invalidPhone: ls("Please enter a valid mobile number (03XX-XXXXXXX).", "براہ کرم درست موبائل نمبر (⁦03XX-⁠XXXXXXX⁩) درج کریں۔"),
  enterName: ls("Please enter your name.", "براہ کرم اپنا نام درج کریں۔"),
  invalidEmail: ls("Please enter a valid email address.", "براہ کرم درست ای میل ایڈریس درج کریں۔"),
};

/**
 * `normalizeContactPhone` (src/modules/shared/validation.ts) without zod: a Pakistani number, or an explicit
 * international one (+ or 00, not +92 / 0092) with 7–15 digits.
 */
export function contactPhoneOk(raw: string): boolean {
  if (normalizePkPhone(raw)) return true;
  const compact = (raw ?? "").replace(/[^\d+]/g, "");
  if (!/^(\+|00)/.test(compact) || /^(\+|00)92/.test(compact)) return false;
  const digits = compact.replace(/^(\+|00)/, "").replace(/\D/g, "");
  return digits.length >= 7 && digits.length <= 15;
}

/** Looser than the server's email rule on purpose: it may let a bad address through (the server answers), never block a good one. */
const EMAIL_SHAPE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** An empty required extra field (`x_…` input or select marked `required`), named by its visible label. */
export type RequiredExtra = { key: string; label: string; kind: "select" | "input" };

/**
 * Message for an empty required extra field, built from its label ("Your fitness goal *" → "Please select your fitness
 * goal." / "براہ کرم آپ کا مقصد منتخب کریں۔"); a generic one without a label.
 */
export function requiredExtraMessage(label: string, kind: RequiredExtra["kind"], lang: Lang): string {
  const name = label.replace(/\s*\*\s*$/, "").trim();
  if (!name) return lang === "ur" ? "براہ کرم یہ خانہ پُر کریں۔" : "Please fill in this field.";
  if (lang === "ur") return `براہ کرم ${name} ${kind === "select" ? "منتخب کریں" : "درج کریں"}۔`;
  // "Your goal" → "your goal", but "CNIC number" stays as written
  const lead = /^[A-Z][a-z]/.test(name) ? name.charAt(0).toLowerCase() + name.slice(1) : name;
  return `${kind === "select" ? "Please select" : "Please enter"} ${lead}.`;
}

/**
 * Field errors the server would return for these values (empty object = send it): name (2+ characters), phone (a
 * valid number), email (when filled in) and the required extra fields.
 */
export function leadFieldErrors(values: { name: string; phone: string; email: string }, extras: RequiredExtra[], lang: Lang): Record<string, string> {
  const out: Record<string, string> = {};
  if (values.name.trim().length < 2) out.name = t(leadMessages.enterName, lang);
  const phone = values.phone.trim();
  if (phone.length < 7 || phone.length > 20 || !contactPhoneOk(phone)) out.phone = t(leadMessages.invalidPhone, lang);
  const email = values.email.trim();
  if (email && !EMAIL_SHAPE.test(email)) out.email = t(leadMessages.invalidEmail, lang);
  for (const x of extras) out[x.key] = requiredExtraMessage(x.label, x.kind, lang);
  return out;
}
