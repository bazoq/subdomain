import type { Lang } from "@/lib/i18n";

/**
 * Pharmacy bits of the storefront (shared by the PDP, the cart line, the cart drawer and the order summary).
 *
 * Prescription notes take the store's own colours, like the Rx badge on cards (`bg-t-secondary`): a fixed sky box
 * (`bg-sky-50 text-sky-900`, `text-sky-700`) was a blue note on green and amber pharmacy palettes (medical-02). The
 * text is 60% secondary mixed with the text colour, which stays AA on the page, the cards, the muted bands and the
 * note's own 10% wash for every template palette (4.7:1 at worst; tests/unit/ecommerce-c4.test.ts).
 */
export const RX_INK = "text-[color-mix(in_srgb,var(--t-secondary)_60%,var(--t-fg))]";
/** The PDP prescription notice box: 10% secondary wash, 30% secondary border, `RX_INK` text. */
export const RX_NOTE = "border border-t-secondary/30 bg-t-secondary/10 text-[color-mix(in_srgb,var(--t-secondary)_60%,var(--t-fg))]";

/**
 * Common dosage forms in Urdu. The field is free text (admin, seed: "Tablet", "Capsule", "Effervescent tablet"), so
 * only these known forms are translated, case-insensitively and in the singular or plural; anything else is shown as
 * entered. Generic names, brands and strengths are never translated.
 */
const DOSAGE_FORMS_UR = new Map<string, string>([
  ["tablet", "گولی"],
  ["effervescent tablet", "جوش دار گولی"],
  ["chewable tablet", "چبانے والی گولی"],
  ["capsule", "کیپسول"],
  ["syrup", "شربت"],
  ["suspension", "سسپنشن"],
  ["injection", "انجکشن"],
  ["cream", "کریم"],
  ["ointment", "مرہم"],
  ["gel", "جیل"],
  ["lotion", "لوشن"],
  ["drop", "قطرے"],
  ["eye drop", "آنکھ کے قطرے"],
  ["ear drop", "کان کے قطرے"],
  ["sachet", "ساشے"],
  ["powder", "پاؤڈر"],
  ["spray", "اسپرے"],
  ["inhaler", "انہیلر"],
  ["solution", "محلول"],
]);

/** A product's dosage form in the page language: the Urdu name of a common form on Urdu pages, else as entered. */
export function dosageFormLabel(value: string, lang: Lang): string {
  if (lang !== "ur") return value;
  const key = value.trim().toLowerCase().replace(/\s+/g, " ");
  return DOSAGE_FORMS_UR.get(key) ?? DOSAGE_FORMS_UR.get(key.replace(/s$/, "")) ?? value;
}
