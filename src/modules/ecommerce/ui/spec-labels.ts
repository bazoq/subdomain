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
  // more electronics keys ("gpu" stayed the Latin "GPU" on Urdu product pages)
  gpu: ls("Graphics card", "گرافکس کارڈ"),
  graphics: ls("Graphics", "گرافکس"),
  processor: ls("Processor", "پروسیسر"),
  chip: ls("Chip", "چپ"),
  memory: ls("Memory", "میموری"),
  hdd: ls("Hard drive", "ہارڈ ڈرائیو"),
  screen: ls("Screen", "اسکرین"),
  "screen size": ls("Screen size", "اسکرین کا سائز"),
  resolution: ls("Resolution", "ریزولوشن"),
  "refresh rate": ls("Refresh rate", "ریفریش ریٹ"),
  os: ls("Operating system", "آپریٹنگ سسٹم"),
  "operating system": ls("Operating system", "آپریٹنگ سسٹم"),
  connectivity: ls("Connectivity", "کنیکٹیویٹی"),
  ports: ls("Ports", "پورٹس"),
  charging: ls("Charging", "چارجنگ"),
  capacity: ls("Capacity", "گنجائش"),
  power: ls("Power", "پاور"),
  voltage: ls("Voltage", "وولٹیج"),
  dimensions: ls("Dimensions", "پیمائش"),
  condition: ls("Condition", "حالت"),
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

/** "warranty" → "Warranty" / "وارنٹی"; unknown keys: "blade_type" → "Blade type", acronyms ("hdmi") upper-cased; other admin-cased keys are kept. */
export function specLabel(key: string, lang: Lang): string {
  const known = SPEC_LABELS[key.trim().toLowerCase().replace(/[_-]+/g, " ")];
  if (known) return t(known, lang);
  if (/[A-Z]/.test(key)) return key;
  const words = key.replace(/[_-]+/g, " ").trim();
  if (ACRONYMS.has(words)) return words.toUpperCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/** Arabic-script letters (Urdu, Arabic, presentation forms). */
const ARABIC_SCRIPT = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/;

/**
 * `lang` for an attribute / spec value on the product page: "en" on Urdu pages when the value has Latin letters and no
 * Arabic-script ones (a brand "Sony", a model "Core i5-13400F", "8 GB"), so it is read with English pronunciation and is
 * not counted as untranslated copy; undefined otherwise (Urdu or mixed values, numbers only, English pages).
 */
export function latinValueLang(value: string, lang: Lang): "en" | undefined {
  return lang === "ur" && /[A-Za-z]/.test(value) && !ARABIC_SCRIPT.test(value) ? "en" : undefined;
}
