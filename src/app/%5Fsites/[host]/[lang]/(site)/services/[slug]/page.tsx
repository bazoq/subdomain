import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Check, MessageCircle } from "lucide-react";
import { getSiteContext, requireTenant } from "@/server/site";
import { breadcrumbJsonLd, tenantPageMetadata } from "@/server/site-seo";
import { JsonLd } from "@/components/site/json-ld";
import { serviceJsonLd } from "@/modules/shared/jsonld";
import { Container, Icon, RichText } from "@/templates/ui";
import { ls, t, ui, type LocalizedString } from "@/lib/i18n";
import { cn, formatNumber, formatPKR, whatsappLink } from "@/lib/utils";
import { getService, getServices } from "@/modules/shared/queries";
import { asLocalizedList, asPriceTiers } from "@/modules/shared/content-types";
import { PageHero } from "@/modules/shared/ui/page-hero";
import { ServiceCard, ServicePrice, hasServicePrice } from "@/modules/shared/ui/services-block";
import { sectionData } from "@/modules/shared/ui/section-blocks";
import type { CtaData, HeroData, ProcessData } from "@/modules/shared/ui/section-types";
import { ctaSection, heroSection, processSection } from "@/templates/shared/sections";
import type { SiteContext } from "@/templates/types";
import { ContactForm } from "@/modules/leads/ui/contact-form";
import { servicePerSqFt, tiersAreUnitRates } from "@/modules/printing/tiers";
import { VisaCountryField, VisaCountryNote } from "./visa-country";

type Props = { params: Promise<{ slug: string }> };

/** Whitespace-, case- and end-punctuation-insensitive form, to tell whether the body opens with the summary. */
const norm = (v: string) =>
  v
    .replace(/\s+/g, " ")
    .trim()
    .replace(/[.۔!?؟]+$/u, "")
    .toLowerCase();

/** Bodies shorter than this leave the 2/3 main column mostly empty beside the sidebar, so a process block fills it. */
const SHORT_BODY = 500;

type Step = ProcessData["steps"][number];
const step = (en: string, ur: string, textEn: string, textUr: string, icon: string): Step => ({ title: { en, ur }, text: { en: textEn, ur: textUr }, icon });
/** Fallback steps when the tenant has no enabled `process` section. */
const DEFAULT_STEPS: Record<"law" | "printing" | "other", Step[]> = {
  law: [
    step("Consultation", "مشاورت", "Meet an advocate and go through your matter and documents in confidence.", "کسی وکیل سے مل کر اپنے معاملے اور دستاویزات پر رازداری سے بات کریں۔", "MessageSquare"),
    step("Advice & fee agreement", "مشورہ اور فیس کا معاہدہ", "You get clear options and the fee in writing before any work starts.", "کام شروع ہونے سے پہلے آپ کو واضح راستے اور فیس تحریری طور پر ملتی ہے۔", "FileText"),
    step("Representation", "پیروی", "We draft, file and appear for you, with an update after every hearing.", "ہم دستاویزات تیار کر کے جمع کرتے اور آپ کی پیروی کرتے ہیں، ہر پیشی کے بعد اپ ڈیٹ کے ساتھ۔", "Scale"),
  ],
  printing: [
    step("Send your design", "ڈیزائن بھیجیں", "Upload your PDF/AI file or describe what you need – we can design it for you.", "اپنی فائل اپ لوڈ کریں یا بتائیں کیا چاہیے – ہم ڈیزائن بھی کر سکتے ہیں۔", "Upload"),
    step("Approve the quote", "قیمت منظور کریں", "We reply on WhatsApp with the price and a digital proof within hours.", "ہم واٹس ایپ پر قیمت اور پروف چند گھنٹوں میں بھیجتے ہیں۔", "BadgeCheck"),
    step("Print & deliver", "پرنٹ اور ڈیلیوری", "Pick up from our shop or get it delivered anywhere in Pakistan.", "دکان سے لیں یا پاکستان بھر میں ڈیلیوری۔", "Truck"),
  ],
  other: [
    step("Send an enquiry", "رابطہ کریں", "Call, WhatsApp or use the form below and tell us what you need.", "کال، واٹس ایپ یا نیچے دیے گئے فارم سے بتائیں کہ آپ کو کیا چاہیے۔", "MessageSquare"),
    step("Get the details", "تفصیلات حاصل کریں", "We reply with timings, price and anything you should prepare.", "ہم وقت، قیمت اور ضروری تیاری کی تفصیل کے ساتھ جواب دیتے ہیں۔", "ClipboardCheck"),
    step("Get started", "آغاز کریں", "Confirm a time that suits you and we take it from there.", "اپنی سہولت کا وقت طے کریں، باقی ہم سنبھال لیتے ہیں۔", "CalendarCheck"),
  ],
};

/**
 * Sidebar card heading. It used to repeat the service name right under the h1 hero; it now says what the card is for
 * (the price and the buttons to act on it).
 */
const SIDEBAR_TITLE: Record<"law" | "printing" | "other", LocalizedString> = {
  law: ls("Discuss your matter", "اپنے معاملے پر بات کریں"),
  printing: ls("Ready to print?", "پرنٹ کروانا ہے؟"),
  other: ls("Interested in this service?", "اس سروس میں دلچسپی ہے؟"),
};

/**
 * Template opt-in for the printing "Get a quote" button: `data-quote-cta="accent"` on an ancestor (the template's
 * Layout wrapper) gives it the accent colour of the template's own quote buttons instead of the primary.
 */
const QUOTE_CTA_HOOK = "in-data-[quote-cta=accent]:bg-t-accent in-data-[quote-cta=accent]:text-t-accent-fg";

/** The site's own wording for its /consultation link (CTA band, then hero), so the sidebar button matches the template. */
function consultationLabel(ctx: SiteContext): string {
  const hero = sectionData<HeroData>(ctx, heroSection);
  const hit = [sectionData<CtaData>(ctx, ctaSection)?.cta, hero?.primaryCta, hero?.secondaryCta].find((l) => l?.href?.split(/[?#]/)[0] === "/consultation" && t(l.label, ctx.lang).trim());
  return hit ? t(hit.label, ctx.lang) : t(ui.bookConsultation, ctx.lang);
}

/** ISR: rendered on its first visit per host + language, then cached (nothing at build time). */
export function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const [ctx, tc, { slug }] = await Promise.all([getSiteContext(), requireTenant(), params]);
  const s = await getService(ctx.tenant.id, slug);
  if (!s) return {};
  const name = t(s.name as LocalizedString, ctx.lang);
  return tenantPageMetadata(tc, ctx.lang, {
    title: name,
    description: t(s.summary as LocalizedString, ctx.lang) || undefined,
    path: `/services/${s.slug}`,
    image: s.imageUrl,
  });
}

export default async function ServiceDetailPage({ params }: Props) {
  const [ctx, tc, { slug }] = await Promise.all([getSiteContext(), requireTenant(), params]);
  const s = await getService(ctx.tenant.id, slug);
  if (!s) notFound();
  const ur = ctx.lang === "ur";
  const name = t(s.name as LocalizedString, ctx.lang);
  const summary = t(s.summary as LocalizedString, ctx.lang);
  const body = t(s.description as LocalizedString, ctx.lang);
  // The body usually opens with the summary (the seed builds it that way): repeating it as the hero subtitle read twice.
  const subtitle = summary && !norm(body).startsWith(norm(summary)) ? summary : undefined;
  const features = asLocalizedList(s.features);
  const isLaw = ctx.category.key === "law";
  const isPrinting = ctx.category.key === "printing";
  // a travel visa service's features are its document checklist (passport, bank statement, photos)
  const isVisa = ctx.category.key === "travel" && /visa/.test(s.slug);
  const showPrice = !isLaw && hasServicePrice(s);
  // printing stores `[{ qty, price }]` tiers in `features`: the total for that quantity, or a per-unit rate with
  // volume breaks (per sq ft signage, boxes from 500), told apart by `tiersAreUnitRates`
  const tiers = showPrice ? asPriceTiers(s.features) : [];
  const unitRates = tiersAreUnitRates(tiers);
  const perSqFt = servicePerSqFt(s.priceNote);
  const kind = isLaw ? "law" : isPrinting ? "printing" : "other";
  const others = (await getServices(ctx.tenant.id, { take: 4 })).filter((x) => x.id !== s.id).slice(0, 3);
  const listLabel = isLaw ? t(ui.practiceAreas, ctx.lang) : t(ui.services, ctx.lang);
  const wa = ctx.settings.contact.whatsapp || ctx.settings.contact.phone;
  const waText = ur ? `السلام علیکم ${ctx.tenant.name}، مجھے ${name} میں دلچسپی ہے۔` : `Hi ${ctx.tenant.name}, I am interested in ${name}.`;
  const ctaHref = isLaw ? `/consultation?area=${encodeURIComponent(name)}` : isPrinting ? `/quote?service=${encodeURIComponent(s.id)}` : "#enquire";
  const ctaLabel = isLaw ? consultationLabel(ctx) : isPrinting ? t(ui.printQuote, ctx.lang) : t(ui.contactUs, ctx.lang);
  // A one- or two-line body leaves the main column empty beside the sidebar: show how the service works (the site's own
  // process section when it has one, else category defaults).
  const process = body.trim().length < SHORT_BODY ? sectionData<ProcessData>(ctx, processSection) : null;
  const steps = body.trim().length < SHORT_BODY ? (process?.steps?.length ? process.steps : DEFAULT_STEPS[kind]) : [];
  const stepsTitle = process?.steps?.length && process.title && t(process.title, ctx.lang).trim() ? t(process.title, ctx.lang) : ur ? "طریقہ کار" : "How it works";

  return (
    <>
      <JsonLd
        data={[
          serviceJsonLd(tc, s, ctx.lang),
          breadcrumbJsonLd(tc, [
            { name: t(ui.home, ctx.lang), path: "/" },
            { name: listLabel, path: "/services" },
            { name, path: `/services/${s.slug}` },
          ]),
        ]}
      />
      <PageHero ctx={ctx} title={name} subtitle={subtitle} image={s.imageUrl ?? undefined} variant="gradient" breadcrumbs={[{ label: listLabel, href: "/services" }, { label: name }]} />
      <section className="py-14 sm:py-20">
        <Container className="grid gap-12 lg:grid-cols-3">
          <div className="lg:col-span-2">
            {/* The photo is already the hero background; it is not repeated here. */}
            <RichText value={body} lang={ctx.lang} className="text-base leading-relaxed" />
            {features.length ? (
              <div className="mt-8">
                <h2 className="font-heading text-xl font-bold">{isVisa ? (ur ? "درکار دستاویزات" : "Documents required") : ur ? "کیا شامل ہے" : "What's included"}</h2>
                {isVisa ? <VisaCountryNote lang={ctx.lang} /> : null}
                <ul className="mt-4 grid gap-3 sm:grid-cols-2">
                  {features.map((f, i) => (
                    <li key={i} className="flex items-start gap-2.5 text-sm">
                      <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-t-primary/10 text-t-primary">
                        <Check className="size-3.5" />
                      </span>
                      {t(f, ctx.lang)}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
            {tiers.length ? (
              <div className="mt-10">
                <h2 className="font-heading text-xl font-bold">{perSqFt && unitRates ? (ur ? "رقبے کے حساب سے قیمت" : "Price by area") : ur ? "مقدار کے حساب سے قیمت" : "Price by quantity"}</h2>
                <div className="t-card mt-4 overflow-hidden">
                  <table className="w-full text-sm">
                    <thead className="bg-t-muted text-start text-xs font-semibold uppercase tracking-wide text-t-muted-fg rtl:normal-case rtl:tracking-normal">
                      <tr>
                        <th scope="col" className="px-4 py-3 text-start">{perSqFt && unitRates ? (ur ? "رقبہ (مربع فٹ)" : "Area (sq ft)") : ur ? "مقدار" : "Quantity"}</th>
                        {/* rate tiers (per sq ft signage, boxes from 500) are a price each, not the total */}
                        <th scope="col" className="px-4 py-3 text-end">
                          {unitRates ? (perSqFt ? (ur ? "ریٹ فی مربع فٹ" : "Rate per sq ft") : ur ? "فی پیس قیمت" : "Price each") : ur ? "کل قیمت" : "Total price"}
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-t-border">
                      {tiers.map((tier) => (
                        <tr key={tier.qty}>
                          <td className="px-4 py-3">
                            <bdi>{formatNumber(tier.qty, ctx.lang)}</bdi>
                          </td>
                          <td className="px-4 py-3 text-end font-semibold text-t-fg">
                            <bdi>{formatPKR(tier.price, { lang: ctx.lang })}</bdi>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <p className="mt-2 text-xs text-t-muted-fg rtl:leading-loose">
                  {perSqFt
                    ? ur
                      ? "حتمی قیمت درست سائز، میٹیریل اور فٹنگ کے مطابق کوٹ میں بتائی جاتی ہے۔"
                      : "The final price depends on the exact size, material and fitting, and is confirmed in your quote."
                    : ur
                      ? "حتمی قیمت میٹیریل، فنشنگ اور ڈیزائن کے مطابق کوٹ میں بتائی جاتی ہے۔"
                      : "The final price depends on material, finish and design, and is confirmed in your quote."}
                </p>
              </div>
            ) : null}
            {steps.length ? (
              <div className="mt-10">
                <h2 className="font-heading text-xl font-bold">{stepsTitle}</h2>
                {/* two columns only for an even count: three steps in two columns left an orphan card */}
                <ol className={steps.length % 2 === 0 ? "mt-5 grid gap-4 sm:grid-cols-2" : "mt-5 grid gap-4"}>
                  {steps.map((st, i) => (
                    <li key={i} className="t-card flex items-start gap-4 p-5">
                      <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-t-primary/10 text-t-primary [&_svg]:size-5">
                        <Icon name={st.icon} />
                      </span>
                      <div className="min-w-0">
                        <p className={ur ? "text-sm font-bold leading-loose text-t-primary" : "text-xs font-bold uppercase tracking-[0.15em] text-t-primary"}>{ur ? `مرحلہ ${formatNumber(i + 1, ctx.lang)}` : `Step ${i + 1}`}</p>
                        <h3 className="font-heading mt-1 font-bold text-t-fg">{t(st.title, ctx.lang)}</h3>
                        <p className="mt-1 text-sm text-t-muted-fg rtl:leading-loose">{t(st.text, ctx.lang)}</p>
                      </div>
                    </li>
                  ))}
                </ol>
              </div>
            ) : null}
          </div>
          <aside className="space-y-6">
            <div className="t-card p-6">
              <div className="flex items-center gap-3">
                <span className="flex size-12 shrink-0 items-center justify-center rounded-[var(--t-radius)] bg-t-primary/10 text-t-primary [&_svg]:size-6">
                  <Icon name={s.icon ?? undefined} />
                </span>
                <p className="font-heading min-w-0 text-lg font-bold leading-snug text-t-fg rtl:leading-relaxed">{t(SIDEBAR_TITLE[kind], ctx.lang)}</p>
              </div>
              {showPrice ? (
                <div className="mt-4 border-t border-t-border pt-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-t-muted-fg">{ur ? "قیمت" : "Pricing"}</p>
                  <ServicePrice service={s} lang={ctx.lang} stacked className="font-heading mt-1 block text-xl font-extrabold leading-snug text-t-primary" />
                </div>
              ) : null}
              <Link href={ctaHref} className={cn("t-btn t-btn-primary mt-5 w-full", isPrinting && QUOTE_CTA_HOOK)}>
                {ctaLabel}
              </Link>
              {wa ? (
                <a href={whatsappLink(wa, waText)} target="_blank" rel="noreferrer" className="t-btn t-btn-outline mt-3 w-full text-t-fg">
                  <MessageCircle className="size-4" /> {t(ui.whatsapp, ctx.lang)}
                </a>
              ) : null}
            </div>
            {others.length ? (
              <div>
                {/* "Other practice areas" / "دیگر شعبہ جات" for law, "Other services" / "دیگر خدمات" otherwise */}
                <h3 className="font-heading mb-3 text-sm font-bold uppercase tracking-wide text-t-muted-fg">{ur ? `دیگر ${listLabel}` : `Other ${listLabel.toLowerCase()}`}</h3>
                <div className="t-card divide-y divide-t-border px-4">
                  {others.map((o) => (
                    <ServiceCard key={o.id} ctx={ctx} service={o} variant="list" showPrice={!isLaw} compact className="py-4" />
                  ))}
                </div>
              </div>
            ) : null}
          </aside>
        </Container>
      </section>
      {!isLaw && !isPrinting ? (
        <section id="enquire" className="bg-t-muted py-14 sm:py-20">
          <Container className="max-w-3xl">
            <h2 className="font-heading text-2xl font-bold sm:text-3xl">{ur ? `${name} کے بارے میں پوچھیں` : `Enquire about ${name}`}</h2>
            <div className="t-card mt-6 p-6 sm:p-8">
              <ContactForm lang={ctx.lang} formKey="contact" subjectOptions={[name]} extraFields={isVisa ? <VisaCountryField lang={ctx.lang} /> : undefined} />
            </div>
          </Container>
        </section>
      ) : null}
    </>
  );
}
