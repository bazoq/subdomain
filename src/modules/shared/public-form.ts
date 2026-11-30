import "server-only";
import { requireRequestTenant, currentLang } from "@/server/site";
import { clientIp, rateLimit } from "@/server/rate-limit";
import type { TenantContext } from "@/server/tenant";
import { ls, t, ui, type Lang } from "@/lib/i18n";
import type { ZodError } from "zod";
import { fail, fromZod, success, type ActionResult } from "@/lib/action-result";
import { errorFields, log } from "@/lib/log";

/**
 * Common guard for every public (visitor) server action:
 *   tenant from host -> honeypot -> per-IP rate limit (DB fixed window).
 * Returns the tenant context + language on success, or a ready-made ActionResult to return.
 */
export const publicMessages = {
  tooMany: ls("Too many submissions from this connection. Please try again in a few minutes.", "اس کنکشن سے بہت زیادہ درخواستیں موصول ہوئیں۔ براہ کرم چند منٹ بعد دوبارہ کوشش کریں۔"),
  // same Urdu wording as the checkout forms (ecommerce / restaurant messages.ts)
  fixFields: ls("Please fix the highlighted fields.", "براہ کرم نشان زد خانے درست کریں۔"),
  // Urdu: the pattern sits mid-sentence as a left-to-right isolate (U+2066 … U+2069) with a word joiner (U+2060) after
  // its hyphen. At the sentence end the Nastaliq full stop next to ")" read as "(03XX-XXXXXXX)-", and narrow
  // phones broke the line after "03XX-".
  invalidPhone: ls("Please enter a valid mobile number (03XX-XXXXXXX).", "براہ کرم درست موبائل نمبر (⁦03XX-⁠XXXXXXX⁩) درج کریں۔"),
  enterName: ls("Please enter your name.", "براہ کرم اپنا نام درج کریں۔"),
  invalidEmail: ls("Please enter a valid email address.", "براہ کرم درست ای میل ایڈریس درج کریں۔"),
  tooLong: ls("This entry is too long.", "یہ اندراج بہت طویل ہے۔"),
  unavailable: ls("This item is no longer available.", "یہ آئٹم اب دستیاب نہیں ہے۔"),
  uploadFailed: ls("The uploaded file could not be verified. Please upload it again.", "اپ لوڈ کی گئی فائل کی تصدیق نہیں ہو سکی۔ براہ کرم دوبارہ اپ لوڈ کریں۔"),
  serverError: ui.somethingWrong,
} as const;

export type PublicGuard = { ok: true; tc: TenantContext; lang: Lang; ip: string } | { ok: false; result: ActionResult<never> };

export async function publicFormGuard(opts: {
  /** rate-limit bucket key, e.g. "form:contact" or "apply" */
  bucket: string;
  /** honeypot field value from the submission (must be empty) */
  honeypot?: string | null;
  /** message returned to bots (pretend success) */
  honeypotMessage?: string;
  limit?: number;
  windowSec?: number;
}): Promise<PublicGuard> {
  const tc = await requireRequestTenant();
  const lang = await currentLang();
  if (opts.honeypot) {
    // bot: pretend success without touching the DB
    return { ok: false, result: success(opts.honeypotMessage ?? t(ui.thankYou, lang)) as ActionResult<never> };
  }
  if (tc.tenant.status === "SUSPENDED") {
    return { ok: false, result: fail(t(publicMessages.unavailable, lang)) };
  }
  const ip = await clientIp();
  let rl: { ok: boolean };
  try {
    rl = await rateLimit({ bucket: `${opts.bucket}:${ip}`, limit: opts.limit ?? 5, windowSec: opts.windowSec ?? 600, tenantId: tc.tenant.id });
  } catch (err) {
    // the limiter must never take the form down; fail open but log
    log.error("public_form.ratelimit_unavailable", { bucket: opts.bucket, tenantId: tc.tenant.id, ...errorFields(err) });
    rl = { ok: true };
  }
  if (!rl.ok) return { ok: false, result: fail(t(publicMessages.tooMany, lang)) };
  return { ok: true, tc, lang, ip };
}

/** Wrap an unexpected error into a bilingual, non-leaking failure. */
export function publicFailure(lang: Lang, err: unknown): ActionResult<never> {
  log.error("public_form.failed", errorFields(err));
  return fail(t(publicMessages.serverError, lang));
}

/**
 * Zod failure of a public form, in the page language: the banner is `fixFields`, and the common visitor
 * fields (name / phone / email, plus any `extra` path → message pairs) get bilingual messages instead of the
 * schema's English text. Over-long values on other paths get a localized "too long"; anything else keeps
 * the schema message.
 */
export function publicZodFailure(err: ZodError, lang: Lang, extra: Record<string, string> = {}): ActionResult<never> {
  const messages: Record<string, string> = {
    name: t(publicMessages.enterName, lang),
    phone: t(publicMessages.invalidPhone, lang),
    email: t(publicMessages.invalidEmail, lang),
    ...extra,
  };
  for (const issue of err.issues) {
    const key = issue.path.join(".");
    if (!(key in messages) && issue.code === "too_big") messages[key] = t(publicMessages.tooLong, lang);
  }
  return fromZod(err, { message: t(publicMessages.fixFields, lang), messages });
}
