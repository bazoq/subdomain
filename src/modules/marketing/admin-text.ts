/** Bilingual (EN · UR) messages of Settings › Marketing (server action + form). Client-safe. */

const m = (en: string, ur: string) => `${en} · ${ur}`;

export const MARKETING_TEXT = {
  saved: m("Marketing settings saved.", "مارکیٹنگ سیٹنگز محفوظ ہو گئیں۔"),
  saveFailed: m("Could not save. Please try again.", "محفوظ نہیں ہو سکا۔ دوبارہ کوشش کریں۔"),
  noKey: m(
    "Server tokens are disabled: the platform has no SETTINGS_ENCRYPTION_KEY yet. Ask support to set it.",
    "سرور ٹوکن بند ہیں: پلیٹ فارم پر ابھی SETTINGS_ENCRYPTION_KEY سیٹ نہیں۔ سپورٹ سے رابطہ کریں۔",
  ),
  tokenFormat: m("Paste the full access token (20 or more letters and digits, no spaces)", "مکمل ایکسیس ٹوکن لگائیں (20 یا زیادہ حروف اور ہندسے، بغیر اسپیس)"),
  tokenNeedsMetaPixel: m("Enter the Meta Pixel ID first — the token sends events to that pixel", "پہلے میٹا پکسل آئی ڈی درج کریں — ٹوکن اسی پکسل کو ایونٹس بھیجتا ہے"),
  tokenNeedsTikTokPixel: m("Enter the TikTok Pixel ID first — the token sends events to that pixel", "پہلے ٹک ٹاک پکسل آئی ڈی درج کریں — ٹوکن اسی پکسل کو ایونٹس بھیجتا ہے"),
} as const;
