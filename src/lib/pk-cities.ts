/**
 * Urdu names of Pakistani cities, keyed by the lower-cased English name. Client-safe.
 * Used as the Urdu fallback for `settings.contact.city` when the tenant has not typed an Urdu city.
 */
const PK_CITY_UR: Record<string, string> = {
  karachi: "کراچی",
  lahore: "لاہور",
  islamabad: "اسلام آباد",
  rawalpindi: "راولپنڈی",
  faisalabad: "فیصل آباد",
  multan: "ملتان",
  peshawar: "پشاور",
  quetta: "کوئٹہ",
  gujranwala: "گوجرانوالہ",
  sialkot: "سیالکوٹ",
  hyderabad: "حیدرآباد",
  sukkur: "سکھر",
  bahawalpur: "بہاولپور",
  sargodha: "سرگودھا",
  abbottabad: "ایبٹ آباد",
  mardan: "مردان",
  sahiwal: "ساہیوال",
  okara: "اوکاڑہ",
  gujrat: "گجرات",
  jhelum: "جہلم",
  sheikhupura: "شیخوپورہ",
  "rahim yar khan": "رحیم یار خان",
  "dera ghazi khan": "ڈیرہ غازی خان",
  "dera ismail khan": "ڈیرہ اسماعیل خان",
  wazirabad: "وزیرآباد",
  kasur: "قصور",
  mirpur: "میرپور",
  muzaffarabad: "مظفرآباد",
  gilgit: "گلگت",
  skardu: "سکردو",
  swat: "سوات",
  murree: "مری",
  larkana: "لاڑکانہ",
  nawabshah: "نواب شاہ",
  chiniot: "چنیوٹ",
  attock: "اٹک",
  mansehra: "مانسہرہ",
  "mandi bahauddin": "منڈی بہاؤالدین",
};

/** Urdu name of a known Pakistani city ("Lahore" → "لاہور"), or undefined for an unknown / already-Urdu name. */
export function pkCityUr(city: string | null | undefined): string | undefined {
  const key = (city ?? "").trim().toLowerCase().replace(/\s+/g, " ");
  return key ? PK_CITY_UR[key] : undefined;
}
