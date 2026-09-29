import type { Metadata } from "next";
import { getSiteContext, requireTenant } from "@/server/site";
import { tenantPageMetadata } from "@/server/site-seo";
import { ls, t, ui, type Lang, type LocalizedString } from "@/lib/i18n";
import type { CategoryKey } from "@/lib/categories";
import { PageHero } from "@/modules/shared/ui/page-hero";
import { ContactBlock } from "@/modules/shared/ui/contact-block";
import { FaqBlock } from "@/modules/shared/ui/faq-block";

/**
 * Subject choices for the /contact form (rendered as a select by ContactForm). Always starts with a general
 * enquiry and ends with complaint / other; the middle options follow the tenant's category.
 */
const orderDelivery = ls("Order / delivery", "آرڈر / ڈیلیوری");
const returnsExchange = ls("Return / exchange", "واپسی / تبدیلی");
const VERTICAL_SUBJECTS: Record<CategoryKey, LocalizedString[]> = {
  kitchen: [orderDelivery, returnsExchange, ls("Bulk / wholesale order", "بلک / ہول سیل آرڈر")],
  clothing: [orderDelivery, returnsExchange, ls("Size help", "سائز میں مدد")],
  shoes: [orderDelivery, returnsExchange, ls("Size help", "سائز میں مدد")],
  gifts: [orderDelivery, ls("Custom / corporate gifts", "کسٹم / کارپوریٹ تحائف")],
  blades: [orderDelivery, ls("Custom order", "کسٹم آرڈر")],
  sports: [orderDelivery, returnsExchange, ls("Team / bulk order", "ٹیم / بلک آرڈر")],
  electronics: [orderDelivery, ls("Warranty / repair", "وارنٹی / مرمت")],
  medical: [orderDelivery, ls("Prescription / medicine availability", "نسخہ / دوا کی دستیابی")],
  pizza: [orderDelivery, ls("Party / bulk order", "پارٹی / بلک آرڈر")],
  bakery: [orderDelivery, ls("Custom cake", "کسٹم کیک")],
  printing: [ls("Printing quote", "پرنٹنگ کی قیمت"), ls("Order status", "آرڈر کی صورتحال")],
  recruiting: [ls("Job application", "نوکری کی درخواست"), ls("Hire staff (employers)", "عملہ درکار ہے (آجر)")],
  travel: [ls("Umrah / Hajj package", "عمرہ / حج پیکج"), ls("Tour booking", "ٹور بکنگ"), ls("Visa / tickets", "ویزا / ٹکٹ")],
  gym: [ls("Membership", "ممبرشپ"), ls("Personal training", "پرسنل ٹریننگ")],
  law: [ls("Legal consultation", "قانونی مشاورت"), ls("Case update", "کیس کی تازہ صورتحال")],
  realestate: [ls("Buy / rent a property", "پراپرٹی خریدنا / کرایہ پر لینا"), ls("List my property", "اپنی پراپرٹی لسٹ کروائیں")],
};

function contactSubjects(category: CategoryKey, lang: Lang): string[] {
  const list = [ls("General enquiry", "عمومی معلومات"), ...(VERTICAL_SUBJECTS[category] ?? [ls("Order / booking", "آرڈر / بکنگ")]), ls("Complaint", "شکایت"), ls("Other", "دیگر")];
  return list.map((s) => t(s, lang));
}

export async function generateMetadata(): Promise<Metadata> {
  const [ctx, tc] = await Promise.all([getSiteContext(), requireTenant()]);
  const c = ctx.settings.contact;
  return tenantPageMetadata(tc, ctx.lang, {
    title: t(ui.contactUs, ctx.lang),
    description: [c.phone, c.address, c.city].filter(Boolean).join(" · ") || `Contact ${ctx.tenant.name}.`,
    path: "/contact",
  });
}

export default async function ContactPage() {
  const ctx = await getSiteContext();
  const title = t(ui.contactUs, ctx.lang);
  return (
    <>
      <PageHero ctx={ctx} title={title} breadcrumbs={[{ label: title }]} variant="gradient" />
      <ContactBlock
        ctx={ctx}
        layout="split"
        subjectOptions={contactSubjects(ctx.category.key, ctx.lang)}
        heading={{ ...(ctx.sections.contact?.data as { subtitle?: { en: string; ur?: string } } | undefined), eyebrow: undefined, title: undefined, showForm: true, showMap: true }} />
      <FaqBlock ctx={ctx} take={5} className="bg-t-muted" />
    </>
  );
}
