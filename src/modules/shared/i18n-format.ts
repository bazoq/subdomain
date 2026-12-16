import { formatNumber } from "@/lib/utils";

type Lang = "en" | "ur";

/** List separator: Urdu uses the Arabic comma "،" ("اضافی پنیر، کلاسک"), English ", ". */
export function listSeparator(lang: Lang): string {
  return lang === "ur" ? "، " : ", ";
}

/** Joins the non-empty parts of a list with the language's comma ("Extra cheese, Olives" / "اضافی پنیر، زیتون"). */
export function joinList(parts: readonly string[], lang: Lang): string {
  return parts.filter((p) => p.trim().length > 0).join(listSeparator(lang));
}

/**
 * Accessible name of a header cart link/button: the visible label plus what is in it, so the count bubble is
 * announced ("Cart, 2 items" / "کارٹ، 2 آئٹمز"; empty: "Cart, empty" / "کارٹ، خالی"). It starts with the visible
 * label, so voice control ("click Cart") still matches (WCAG 2.5.3).
 */
export function cartCountLabel(label: string, count: number, lang: Lang): string {
  const n = Number.isFinite(count) && count > 0 ? Math.floor(count) : 0;
  const sep = listSeparator(lang);
  if (n === 0) return `${label}${sep}${lang === "ur" ? "خالی" : "empty"}`;
  const num = formatNumber(n, lang);
  if (lang === "ur") return `${label}${sep}${num} ${n === 1 ? "آئٹم" : "آئٹمز"}`;
  return `${label}${sep}${num} ${n === 1 ? "item" : "items"}`;
}
