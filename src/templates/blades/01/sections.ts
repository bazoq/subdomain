/**
 * blades-01 "Damascus Forge" — home sections of its own (the ecommerce pack has no made-to-order story and no
 * category shelf). Both are ordinary section definitions, so the tenant admin edits them under Content like any
 * other section; meta.ts slots them into the page order.
 */
import { f } from "@/templates/fields";
import { defineSection, type SectionDefinition } from "@/templates/types";
import { ls } from "@/lib/i18n";

/** "Commission a blade": the made-to-order story with the lead time and the advance spelled out. */
export const commissionSection = defineSection({
  key: "commission",
  label: "Commission a blade (made to order)",
  fields: [
    f.localized("eyebrow", "Small label"),
    f.localized("title", "Title"),
    f.richtext("body", "Text"),
    f.image("image", "Image"),
    f.repeater("steps", "Steps", [f.localized("title", "Title"), f.localized("text", "Text", { multiline: true })], { max: 4 }),
    f.localized("terms", "Lead time and advance (one short line)"),
    f.link("cta", "Button"),
    f.link("secondaryCta", "Second button"),
  ],
  defaults: {
    eyebrow: ls("Made to order", "آرڈر پر تیار"),
    title: ls("Commission a blade", "اپنی پسند کا بلیڈ بنوائیں"),
    body: ls(
      "Tell us the blade you have in mind: a katana with your family name on the habaki, a shamshir with a verse in gold, a sheath tooled with your initials. Our smiths sketch it, forge it and finish it by hand, and you see photos at every stage.",
      "جو بلیڈ آپ کے ذہن میں ہے ہمیں بتائیں: ہاباکی پر خاندانی نام والی کٹانا، سنہری آیت والی شمشیر، یا آپ کے نام کے حروف والا چمڑے کا غلاف۔ ہمارے کاریگر اس کا خاکہ بناتے، اسے ڈھالتے اور ہاتھ سے فنش کرتے ہیں، اور ہر مرحلے کی تصاویر آپ کو بھیجی جاتی ہیں۔",
    ),
    // a smith at the anvil (not a product photo); the owner replaces it under Content › Commission a blade
    image: "https://images.unsplash.com/photo-1775403909624-1d598d64648f?w=1200&q=80&auto=format&fit=crop",
    steps: [
      { title: ls("Choose and order", "چنیں اور آرڈر کریں"), text: ls("Pick a made-to-order piece and its options, or describe your own design on WhatsApp.", "آرڈر پر بننے والی چیز اور اس کے آپشن چنیں، یا واٹس ایپ پر اپنا ڈیزائن بتائیں۔") },
      { title: ls("Pay the advance", "ایڈوانس ادا کریں"), text: ls("A share of the price (30–50%) or a fixed amount per piece, shown on the product page before you order.", "قیمت کا ایک حصہ (30 سے 50 فیصد) یا فی عدد مقررہ رقم، جو آرڈر سے پہلے پروڈکٹ کے صفحے پر درج ہوتی ہے۔") },
      { title: ls("Forged in 7–28 days", "7 سے 28 دن میں تیار"), text: ls("We confirm the design, then forge, harden and polish it, with photos along the way.", "ہم ڈیزائن کی تصدیق کرتے ہیں، پھر اسے ڈھالتے، سخت اور پالش کرتے ہیں، ساتھ ساتھ تصاویر بھیجتے ہوئے۔") },
      { title: ls("Pay the rest on delivery", "باقی رقم ڈیلیوری پر"), text: ls("The balance is paid when the blade reaches you, packed in a rigid box.", "باقی رقم بلیڈ آپ تک پہنچنے پر ادا ہوتی ہے، مضبوط ڈبے میں پیک۔") },
    ],
    terms: ls("Ready in 7–28 days · 30–50% or a fixed advance · balance on delivery", "7 سے 28 دن میں تیار · 30 سے 50 فیصد یا مقررہ ایڈوانس · باقی ڈیلیوری پر"),
    cta: { label: ls("Shop made to order", "آرڈر پر تیار اشیاء"), href: "/shop?mto=1" },
    secondaryCta: { label: ls("Discuss a design", "ڈیزائن پر بات کریں"), href: "whatsapp" },
  },
});

/** A product shelf from one or more categories ("knives, accessories"): the home's second product row. */
export const shelfSection = defineSection({
  key: "shelf",
  label: "Products from categories",
  fields: [
    f.localized("eyebrow", "Small label"),
    f.localized("title", "Title"),
    f.text("categories", "Category slugs, comma separated (e.g. knives, accessories)"),
    f.number("count", "How many", { min: 4, max: 12 }),
    f.link("cta", "Button"),
  ],
  defaults: {
    eyebrow: ls("Knives & accessories", "چاقو اور لوازمات"),
    title: ls("For the kitchen, the field and the display case", "کچن، میدان اور شوکیس کے لیے"),
    categories: "knives, accessories",
    count: 8,
    cta: { label: ls("All knives", "تمام چاقو"), href: "/shop/c/knives" },
  },
});

export const BLADES_01_SECTIONS: SectionDefinition[] = [commissionSection, shelfSection];
