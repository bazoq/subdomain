import { htmlLang } from "@/lib/i18n";

/**
 * Admin language decision (G2, 2026-12-18): the tenant admin is ENGLISH and left-to-right, always.
 *
 * Why: every admin page, nav entry, form label, toast and server message is written in English; there is no admin
 * language switch. The only language cookie on a tenant host is the storefront's `sf_lang` (set by the visitor's
 * language toggle or the admin's "Preview EN / اردو" links), and the tenant root layout used to turn the admin
 * into an RTL Urdu document whenever that cookie said `ur` — English text laid out right-to-left, plus a few
 * pieces that followed the cookie into Urdu (mixed-language screens).
 *
 * What stays bilingual: storefront CONTENT fields (product names, section texts, Urdu business name …) keep their
 * Urdu inputs (`lang="ur" dir="rtl"`), and customer-facing texts written by the admin (WhatsApp / e-mail to a
 * customer) follow the ORDER's language, not the admin's.
 */
export const ADMIN_LANG = "en" as const;
export const ADMIN_DIR = "ltr" as const;
/**
 * The admin's `<html lang>`: exactly what the tenant root layout renders for English ("en-PK", htmlLang). proxy.ts
 * serves the admin from the `en` segment, so the server HTML already says so; the script / effect below must set
 * the SAME value, or React reports a hydration mismatch on <html> (it did with a bare "en").
 */
export const ADMIN_HTML_LANG = htmlLang(ADMIN_LANG);

/**
 * Inline script for admin documents: runs while the HTML is parsed, before first paint, so an admin page reached
 * with `sf_lang=ur` never shows an RTL frame. (The `<html>` element belongs to the shared tenant root layout,
 * which renders `lang`/`dir` from the storefront language; it cannot tell an admin request apart without reading
 * headers, which would make every public page dynamic.)
 */
export const ADMIN_DOCUMENT_SCRIPT = `(function(d){d.lang=${JSON.stringify(ADMIN_HTML_LANG)};d.dir=${JSON.stringify(ADMIN_DIR)};})(document.documentElement);`;
