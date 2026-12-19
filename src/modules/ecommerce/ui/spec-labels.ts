import { ls, t, type Lang } from "@/lib/i18n";

/**
 * Labels for the attribute / spec keys the seed and the admin use (matched lower-cased): the generic keys, and the
 * admin's blade presets (BLADE_SPEC_PRESETS: "Blade length", "Hardness (HRC)" …), so a spec table reads in Urdu too.
 */
const SPEC_LABELS: Record<string, ReturnType<typeof ls>> = {
  brand: ls("Brand", "برانڈ"),
  warranty: ls("Warranty", "وارنٹی"),
  material: ls("Material", "میٹیریل"),
  origin: ls("Origin", "ماخذ"),
  length: ls("Length", "لمبائی"),
  size: ls("Size", "سائز"),
  color: ls("Colour", "رنگ"),
  colour: ls("Colour", "رنگ"),
  weight: ls("Weight", "وزن"),
  model: ls("Model", "ماڈل"),
  display: ls("Display", "ڈسپلے"),
  ram: ls("RAM", "ریم"),
  storage: ls("Storage", "اسٹوریج"),
  ssd: ls("SSD", "SSD اسٹوریج"),
  cpu: ls("Processor", "پروسیسر"),
  battery: ls("Battery", "بیٹری"),
  camera: ls("Camera", "کیمرہ"),
  // blade presets (admin) and blade words
  "blade length": ls("Blade length", "بلیڈ کی لمبائی"),
  "overall length": ls("Overall length", "کُل لمبائی"),
  "blade steel": ls("Blade steel", "بلیڈ کا اسٹیل"),
  steel: ls("Steel", "اسٹیل"),
  "hardness (hrc)": ls("Hardness (HRC)", "سختی (HRC)"),
  hardness: ls("Hardness", "سختی"),
  "handle material": ls("Handle material", "دستے کا میٹیریل"),
  handle: ls("Handle", "دستہ"),
  "sheath included": ls("Sheath included", "غلاف شامل"),
  sheath: ls("Sheath", "غلاف"),
  layers: ls("Layers", "تہیں"),
  turnaround: ls("Turnaround", "تیاری کا وقت"),
};

const ACRONYMS = new Set(["gpu", "os", "sim", "usb", "led", "lcd", "hdd", "spf", "mah", "nfc", "hdmi"]);

/** "warranty" → "Warranty" / "وارنٹی"; unknown keys: "blade_type" → "Blade type", acronyms ("gpu") upper-cased; other admin-cased keys are kept. */
export function specLabel(key: string, lang: Lang): string {
  const known = SPEC_LABELS[key.trim().toLowerCase().replace(/[_-]+/g, " ")];
  if (known) return t(known, lang);
  if (/[A-Z]/.test(key)) return key;
  const words = key.replace(/[_-]+/g, " ").trim();
  if (ACRONYMS.has(words)) return words.toUpperCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
}
