import type { Lang } from "@/lib/i18n";

/**
 * Copy for the team member page (/team/[slug]). Kept out of page.tsx: a route file may only export Next's own fields.
 */

/**
 * Heading of the "other members" grid, from the same label as /team (`teamPageTitle`) in both languages:
 * "Our attorneys" → "More from our attorneys" / "ہمارے وکلاء" → "ہمارے دیگر وکلاء", "Trainers" → "ہمارے دیگر ٹرینرز".
 * The generic team keeps "ٹیم کے دیگر افراد" (ٹیم is feminine, so "ہمارے دیگر ٹیم" would be wrong).
 */
export function otherMembersHeading(listLabel: string, lang: Lang): string {
  if (lang !== "ur") return `More from our ${listLabel.replace(/^our\s+/i, "").toLowerCase()}`;
  const noun = listLabel.trim().replace(/^ہمار[ےی]\s+/, "");
  if (!noun || noun === "ٹیم") return "ٹیم کے دیگر افراد";
  return `ہمارے دیگر ${noun}`;
}

/**
 * WhatsApp prefill in the page language, with the member and site names as the visitor reads them (an English
 * message embedding the Urdu tenant name read "I found you on اسٹیٹ پرائم's website").
 */
export function memberWhatsappText(memberName: string, siteName: string, lang: Lang): string {
  return lang === "ur" ? `السلام علیکم ${memberName}، میں نے ${siteName} کی ویب سائٹ پر آپ کا پروفائل دیکھا ہے۔` : `Hi ${memberName}, I found you on ${siteName}'s website.`;
}
