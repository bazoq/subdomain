/**
 * travel-08 "Visa Desk" (#808)
 * Visa consultancy first, navy & mint. White header with navy logo + stamp icon (client dropdown on
 * phones/tablets) and "Check visa requirements". Two-column hero: headline + country select card that
 * links to the visa service, passport photo. Services block prominent as checklist cards with
 * "Documents required"; process with stamps. Clean, navy/mint, document motifs.
 */
import * as React from "react";
import Link from "next/link";
import { ArrowRight, Check, ClipboardList, FileCheck2, Stamp } from "lucide-react";
import type { Service } from "@/generated/prisma/client";
import type { TemplateComponents, TemplateLayoutProps, TemplatePageProps } from "@/templates/types";
import { section } from "@/templates/types";
import { heroSection, processSection } from "@/templates/shared/sections";
import { destinationsSection, featuredPackagesSection, umrahSection } from "@/templates/shared/packs";
import { renderOrdered } from "@/templates/shared/render";
import { badgeLabel, Container, CtaButton, Icon, Img, SectionHeading, SmartLink, WhatsAppFloat } from "@/templates/ui";
import { t, ui, type LocalizedString } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { getServices, getTestimonials } from "@/modules/shared/queries";
import { asLocalizedList } from "@/modules/shared/content-types";
import type { HeadingData } from "@/modules/shared/ui/section-types";
import {
  AboutBlock,
  AnnouncementBar,
  ContactBlock,
  CtaBlock,
  FaqBlock,
  FeaturesBlock,
  GalleryBlock,
  SiteFooter,
  StatsBlock,
  TestimonialsBlock,
  servicePriceLabel,
} from "@/modules/shared/ui";
import { FeaturedPackages, UmrahHighlights } from "@/modules/travel/ui";
import { VisaHeader } from "./islands";
import { HEADER_CTA } from "./strings";
import { headerCtx } from "@/templates/client-ctx";

/* ---------- Strings ---------- */
const COUNTRY: LocalizedString = { en: "Country", ur: "ملک" };
const SELECT_COUNTRY: LocalizedString = { en: "Select a country", ur: "ملک منتخب کریں" };
const APPROVED: LocalizedString = { en: "Approved", ur: "منظور شدہ" };
const DOCS_REQUIRED: LocalizedString = { en: "Documents required", ur: "درکار دستاویزات" };
/** Label for a non-visa service's own features ("All major airlines", "Pay in PKR" are not documents). */
const WHATS_INCLUDED: LocalizedString = { en: "What's included", ur: "کیا شامل ہے" };
const STEP: LocalizedString = { en: "Step", ur: "مرحلہ" };
/** Services-section button (a bare "Services" under the services heading read like a nav item). */
const ALL_SERVICES: LocalizedString = { en: "All services", ur: "تمام خدمات" };
/** Contact-form subject choices per language (the chosen label is what the agency receives). */
const SUBJECTS: Record<"en" | "ur", string[]> = {
  en: ["Visit visa", "Study visa", "Work visa", "Tickets", "Package", "Other"],
  ur: ["وزٹ ویزا", "اسٹڈی ویزا", "ورک ویزا", "ٹکٹ", "پیکج", "دیگر"],
};

/**
 * Visa countries for the hero select. The select used to list the tour destinations ("Hunza & Skardu",
 * "Makkah & Madinah"), which are not visa countries.
 */
const VISA_COUNTRIES: LocalizedString[] = [
  { en: "United Arab Emirates", ur: "متحدہ عرب امارات" },
  { en: "Saudi Arabia", ur: "سعودی عرب" },
  { en: "Turkey", ur: "ترکی" },
  { en: "Malaysia", ur: "ملائیشیا" },
  { en: "Thailand", ur: "تھائی لینڈ" },
  { en: "Azerbaijan", ur: "آذربائیجان" },
  { en: "United Kingdom", ur: "برطانیہ" },
  { en: "Schengen (Europe)", ur: "شینگن (یورپ)" },
  { en: "Canada", ur: "کینیڈا" },
  { en: "United States", ur: "امریکہ" },
];

/**
 * Starter document checklists, shown on a checklist card only when the service has no features of its own
 * (the demo services have none, so the signature "Documents required" block never rendered). Matched by
 * keyword in the slug; a service that matches nothing shows no checklist rather than invented documents.
 */
const DEFAULT_DOCS: { match: RegExp; docs: LocalizedString[] }[] = [
  {
    match: /visa/,
    docs: [
      { en: "Passport, valid 6+ months", ur: "پاسپورٹ، کم از کم 6 ماہ کی میعاد" },
      { en: "CNIC copy", ur: "شناختی کارڈ کی کاپی" },
      { en: "2 photos, white background", ur: "2 تصاویر، سفید پس منظر" },
      { en: "6-month bank statement", ur: "6 ماہ کی بینک اسٹیٹمنٹ" },
      { en: "Hotel & return ticket booking", ur: "ہوٹل اور واپسی ٹکٹ کی بکنگ" },
    ],
  },
  {
    match: /ticket|flight|air/,
    docs: [
      { en: "Passport or CNIC copy", ur: "پاسپورٹ یا شناختی کارڈ کی کاپی" },
      { en: "Names exactly as on passport", ur: "نام بالکل پاسپورٹ کے مطابق" },
      { en: "Valid visa (international)", ur: "درست ویزا (بین الاقوامی سفر)" },
    ],
  },
  {
    match: /hotel/,
    docs: [
      { en: "Passport or CNIC copy", ur: "پاسپورٹ یا شناختی کارڈ کی کاپی" },
      { en: "Check-in & check-out dates", ur: "چیک اِن اور چیک آؤٹ کی تاریخیں" },
      { en: "Names of all guests", ur: "تمام مہمانوں کے نام" },
    ],
  },
  {
    match: /insurance/,
    docs: [
      { en: "Passport copy", ur: "پاسپورٹ کی کاپی" },
      { en: "Travel dates & destination", ur: "سفر کی تاریخیں اور منزل" },
      { en: "Date of birth of each traveller", ur: "ہر مسافر کی تاریخ پیدائش" },
    ],
  },
];

/**
 * The checklist for a card and its label. A visa service's own features are its document list; any other
 * service's own features are selling points (airlines, vouchers, PKR payment), so they are labelled
 * "What's included" instead of "Documents required". The starter lists are always documents.
 */
function serviceDocs(s: Service): { items: LocalizedString[]; label: LocalizedString } {
  const own = asLocalizedList(s.features);
  if (own.length) return { items: own.slice(0, 5), label: /visa/.test(s.slug) ? DOCS_REQUIRED : WHATS_INCLUDED };
  return { items: DEFAULT_DOCS.find((d) => d.match.test(s.slug))?.docs ?? [], label: DOCS_REQUIRED };
}

/**
 * How many cards to show and in how many columns so the last row is never half empty
 * (5 testimonials in 3 columns left 2 cards and a hole).
 */
function fullRows(n: number): { take: number; columns: 2 | 3 } {
  if (n % 3 === 0 || n < 3) return { take: n, columns: 3 };
  if (n === 4) return { take: 4, columns: 2 };
  return { take: n - (n % 3), columns: 3 };
}

/* ---------- Layout ---------- */
function Layout({ ctx, children }: TemplateLayoutProps) {
  return (
    <div className="flex min-h-screen flex-col bg-t-bg">
      <AnnouncementBar ctx={ctx} variant="primary" />
      <VisaHeader ctx={headerCtx(ctx)} />
      <main id="main" className="flex-1">{children}</main>
      {/* no hours table in the footer: it made the contact column ~400px taller than the link columns, and the
          contact section (home and /contact) already shows the hours with the open-now status */}
      <SiteFooter ctx={ctx} variant="dark" showHours={false} />
      <WhatsAppFloat ctx={ctx} />
    </div>
  );
}

/* ---------- Hero: two-column, country select card ---------- */
async function Hero({ ctx }: TemplatePageProps) {
  const h = section(ctx, heroSection);
  if (!h) return null;
  const lang = ctx.lang;
  // the country card opens the visa service itself when there is one (its page has the checklist and enquiry
  // buttons); otherwise the services list
  const services = await getServices(ctx.tenant.id);
  const visa = services.find((s) => /visa/.test(s.slug));
  const action = visa ? `/services/${visa.slug}` : HEADER_CTA.href;
  // Urdu drops the letter-spacing and uppercase, which pull the joined Nastaliq letters apart
  const smallCaps = "uppercase tracking-widest rtl:normal-case rtl:tracking-normal";
  return (
    <section className="relative overflow-hidden bg-t-muted">
      <Container className="grid items-center gap-12 py-16 lg:grid-cols-[1.1fr_0.9fr] lg:py-24">
        <div className="t-fade-up">
          {t(h.eyebrow, lang) ? (
            <span className={cn("inline-flex items-center gap-2 rounded-[var(--t-radius)] bg-t-accent/20 px-3 py-1 text-xs font-bold text-t-primary", smallCaps)}>
              <Stamp className="size-3.5" aria-hidden="true" /> {t(h.eyebrow, lang)}
            </span>
          ) : null}
          {/* balanced lines: at 768 the Urdu title left a lone "سکیں" on its second line */}
          <h1 className="font-heading mt-5 text-balance text-4xl font-bold leading-[1.08] tracking-tight text-t-fg sm:text-5xl lg:text-6xl">{t(h.title, lang)}</h1>
          <p className="mt-5 max-w-xl text-pretty text-lg leading-8 text-t-muted-fg">{t(h.subtitle, lang)}</p>
          {/* country select card → the visa service */}
          <form action={action} method="get" className="t-card mt-8 flex max-w-lg flex-col gap-2 p-2 shadow-lg sm:flex-row">
            <label className="flex-1">
              <span className="sr-only">{t(COUNTRY, lang)}</span>
              <select name="country" defaultValue="" className="t-input h-full">
                <option value="">{t(SELECT_COUNTRY, lang)}</option>
                {VISA_COUNTRIES.map((c) => (
                  <option key={c.en} value={t(c, lang)}>
                    {t(c, lang)}
                  </option>
                ))}
              </select>
            </label>
            <button type="submit" className="t-btn t-btn-primary whitespace-nowrap">
              <FileCheck2 className="size-4" aria-hidden="true" /> {t(HEADER_CTA.label, lang)}
            </button>
          </form>
          {/* phones: stacked full-width buttons (the wrapped ghost "Get a quote" looked indented under the outline one) */}
          <div className="mt-6 flex max-w-lg flex-col gap-3 sm:flex-row sm:flex-wrap">
            <CtaButton value={h.primaryCta} ctx={ctx} className="t-btn t-btn-outline text-t-primary" icon={<ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />} />
            <CtaButton value={h.secondaryCta} ctx={ctx} className="t-btn t-btn-ghost text-t-fg" />
          </div>
          {h.badges?.length ? (
            <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2">
              {h.badges.map((b, i) => (
                <li key={i} className="flex items-center gap-2 text-sm font-medium text-t-fg">
                  <Icon name={b.icon} className="size-4 shrink-0 text-t-accent" />
                  {/* bdi keeps a Latin label such as "24/7 support" in order inside the RTL page */}
                  <bdi>{badgeLabel(b.text, lang)}</bdi>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
        <div className="relative mx-auto w-full max-w-md">
          {/* the frame sat 16px outside the photo, flush with (and clipped at) the screen edge on phones */}
          <div className="absolute -end-2 -top-2 h-full w-full rounded-[var(--t-radius)] border-2 border-dashed border-t-primary/40 sm:-end-4 sm:-top-4" aria-hidden="true" />
          {/* 4:3 while stacked under the copy (phones/tablets): the 4:5 portrait made the hero ~1300px tall at 390 and 768 */}
          <Img src={h.image} loading="eager" fetchPriority="high" alt="" className="relative aspect-[4/3] w-full lg:aspect-[4/5] rounded-[var(--t-radius)] object-cover shadow-xl" fallback={<Stamp className="size-16 opacity-30" />} />
          <span className={cn("absolute -bottom-5 start-6 flex -rotate-6 items-center gap-2 rounded-[var(--t-radius)] border-2 border-t-accent bg-t-bg px-4 py-2 text-xs font-extrabold text-t-primary shadow-md", smallCaps)}>
            <Check className="size-4 text-t-accent" aria-hidden="true" /> {t(APPROVED, lang)}
          </span>
        </div>
      </Container>
    </section>
  );
}

/* ---------- Signature: visa services as checklist cards ---------- */
function ChecklistCard({ s, ctx }: { s: Service; ctx: TemplatePageProps["ctx"] }) {
  const lang = ctx.lang;
  const { items: docs, label: docsLabel } = serviceDocs(s);
  const price = servicePriceLabel(s, lang);
  return (
    <Link href={`/services/${s.slug}`} className="t-card group flex h-full flex-col p-6 transition hover:-translate-y-0.5 hover:border-t-primary hover:shadow-lg">
      <div className="flex items-start justify-between gap-3">
        <span className="flex size-11 items-center justify-center rounded-[var(--t-radius)] bg-t-primary/10 text-t-primary [&_svg]:size-5">
          <Icon name={s.icon ?? undefined} />
        </span>
        <Stamp className="size-5 text-t-accent opacity-60" aria-hidden="true" />
      </div>
      <h3 className="font-heading mt-4 text-lg font-bold group-hover:text-t-primary">{t(s.name as LocalizedString, lang)}</h3>
      {/* Urdu: Nastaliq needs taller lines, or the clamped summary and the checklist rows touch */}
      <p className="mt-1 line-clamp-3 text-sm text-t-muted-fg rtl:mt-2 rtl:leading-7">{t(s.summary as LocalizedString, lang)}</p>
      {docs.length ? (
        <div className="mt-4 rounded-[var(--t-radius)] bg-t-muted p-3">
          <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-t-muted-fg rtl:text-xs rtl:normal-case rtl:tracking-normal">
            <ClipboardList className="size-3.5" aria-hidden="true" /> {t(docsLabel, lang)}
          </p>
          <ul className="mt-2 space-y-1.5 text-sm rtl:space-y-1 rtl:leading-7">
            {docs.map((d, i) => (
              <li key={i} className="flex items-start gap-2">
                <span className="mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-sm border border-t-primary/40 bg-t-bg text-t-primary" aria-hidden="true">
                  <Check className="size-3" />
                </span>
                {t(d, lang)}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      <span className="mt-auto flex items-center justify-between gap-3 pt-4 text-sm font-semibold text-t-primary">
        {/* dir="auto": the shared Urdu label mixes "Rs 5,000 سے" with an English note, which bidi scrambled */}
        <span className="min-w-0" dir="auto">
          {price || t(ui.readMore, lang)}
        </span>
        <ArrowRight className="size-4 shrink-0 transition group-hover:translate-x-1 rtl:rotate-180 rtl:group-hover:-translate-x-1" aria-hidden="true" />
      </span>
    </Link>
  );
}

async function Services({ ctx }: TemplatePageProps) {
  const h = ctx.sections.services?.data as (HeadingData & { count?: number }) | undefined;
  const rows = await getServices(ctx.tenant.id, { take: h?.count || 9 });
  if (!rows.length) return null;
  // Centred wrapping rows so the last row is never a lone card (4 services in 3 columns left "Travel
  // Insurance" on its own): 4 per row on wide screens when the count divides by 4 but not 3, else 3.
  const four = rows.length % 4 === 0 && rows.length % 3 !== 0;
  const item = four ? "sm:w-[calc(50%-12px)] xl:w-[calc(25%-18px)]" : "sm:w-[calc(50%-12px)] lg:w-[calc(33.333%-16px)]";
  return (
    <section id="services" className="py-16 sm:py-20">
      <Container>
        <SectionHeading eyebrow={h?.eyebrow} title={h?.title ?? ui.services} subtitle={h?.subtitle} lang={ctx.lang} />
        <div className="flex flex-wrap justify-center gap-6">
          {rows.map((s) => (
            <div key={s.id} className={cn("w-full", item)}>
              <ChecklistCard s={s} ctx={ctx} />
            </div>
          ))}
        </div>
        <div className="mt-10 text-center">
          <Link href="/services" className="t-btn t-btn-primary">
            {t(ALL_SERVICES, ctx.lang)} <ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />
          </Link>
        </div>
      </Container>
    </section>
  );
}

/* ---------- Signature: process with stamps ---------- */
function StampProcess({ ctx }: TemplatePageProps) {
  const p = section(ctx, processSection);
  if (!p || !p.steps?.length) return null;
  const lang = ctx.lang;
  return (
    // `[&_.t-eyebrow]:text-t-accent!`: the unlayered `.t-eyebrow` colour beat the heading's light variant,
    // leaving a navy "HOW IT WORKS" on the navy band
    <section id="process" className="bg-t-dark py-16 text-t-dark-fg sm:py-20 [&_.t-eyebrow]:text-t-accent!">
      <Container>
        <SectionHeading eyebrow={p.eyebrow} title={p.title} lang={lang} light />
        <ol className="grid gap-8 sm:grid-cols-3">
          {p.steps.map((s, i) => (
            <li key={i} className="relative text-center">
              <span className="mx-auto flex size-24 -rotate-6 items-center justify-center rounded-full border-4 border-double border-t-accent text-t-accent [&_svg]:size-9" aria-hidden="true">
                <Icon name={s.icon} />
              </span>
              {/* Urdu: no letter-spacing (it broke up "مرحلہ") and a little more room above the Nastaliq title */}
              <span className="mt-4 block text-xs font-bold uppercase tracking-[0.25em] text-t-accent rtl:text-sm rtl:normal-case rtl:tracking-normal">
                {t(STEP, lang)} {i + 1}
              </span>
              <h3 className="font-heading mt-1 text-lg font-bold rtl:mt-3">{t(s.title, lang)}</h3>
              <p className="mt-2 text-sm text-t-dark-fg/70">{t(s.text, lang)}</p>
            </li>
          ))}
        </ol>
      </Container>
    </section>
  );
}

/* ---------- Destinations: country list ---------- */
function Destinations({ ctx }: TemplatePageProps) {
  const d = section(ctx, destinationsSection);
  if (!d || !d.items?.length) return null;
  return (
    <section id="destinations" className="bg-t-muted py-16 sm:py-20">
      <Container>
        <SectionHeading eyebrow={d.eyebrow} title={d.title} lang={ctx.lang} />
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {d.items.map((it, i) => (
            <li key={i}>
              <SmartLink href={it.href || "/packages"} ctx={ctx} className="t-card group flex items-center gap-4 p-3 transition hover:border-t-primary">
                <Img src={it.image} alt="" className="size-16 shrink-0 rounded-[var(--t-radius)] bg-t-muted object-cover" fallback={<Stamp className="size-6 opacity-30" />} />
                <span className="min-w-0">
                  <span className="font-heading block truncate font-bold group-hover:text-t-primary">{t(it.name, ctx.lang)}</span>
                  {t(it.note, ctx.lang) ? <span className="block truncate text-xs text-t-muted-fg">{t(it.note, ctx.lang)}</span> : null}
                </span>
              </SmartLink>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}

/* ---------- Umrah ---------- */
function Umrah({ ctx }: TemplatePageProps) {
  const u = section(ctx, umrahSection);
  if (!u) return null;
  const lang = ctx.lang;
  return (
    <section id="umrah" className="py-16 sm:py-20">
      <Container className="grid items-center gap-10 lg:grid-cols-2">
        <Img src={u.image} alt="" className="aspect-[4/3] w-full rounded-[var(--t-radius)] object-cover" fallback={<Icon name="Moon" className="size-14 opacity-30" />} />
        <div>
          <h2 className="font-heading text-3xl font-bold sm:text-4xl">{t(u.title, lang)}</h2>
          <p className="mt-4 text-t-muted-fg">{t(u.text, lang)}</p>
          {u.points?.length ? (
            <ul className="mt-6 space-y-2">
              {u.points.map((p, i) => (
                <li key={i} className="flex items-center gap-2 text-sm font-medium">
                  <Check className="size-4 shrink-0 text-t-accent" aria-hidden="true" /> {t(p.text, lang)}
                </li>
              ))}
            </ul>
          ) : null}
          <div className="mt-8">
            <CtaButton value={u.cta} ctx={ctx} className="t-btn t-btn-primary" />
          </div>
        </div>
      </Container>
      {/* The highlights' own heading ("Umrah" / "Umrah with peace of mind" / subtitle) repeated the intro right
          above it: show only the highlight cards. id={null}: already inside this section's own #umrah. */}
      <UmrahHighlights ctx={ctx} id={null} showHeading={false} showPackages={false} className="pb-0 pt-14 sm:pb-0 sm:pt-14" />
    </section>
  );
}

/* ---------- Home ---------- */
async function Home({ ctx }: TemplatePageProps) {
  const fp = section(ctx, featuredPackagesSection);
  // same arguments as the block's own query, so it is served from the per-request cache
  const reviews = fullRows((await getTestimonials(ctx.tenant.id, 12)).length);
  return (
    <>
      <Hero ctx={ctx} />
      {renderOrdered(ctx, {
        services: () => <Services ctx={ctx} />,
        process: () => <StampProcess ctx={ctx} />,
        featuredPackages: () => (fp ? <FeaturedPackages ctx={ctx} take={fp.count || 6} eyebrow={t(fp.eyebrow, ctx.lang)} title={fp.title} /> : null),
        destinations: () => <Destinations ctx={ctx} />,
        umrah: () => <Umrah ctx={ctx} />,
        // The shared list is one narrow column in a centred 48rem box, so short items left its right half empty.
        // Two columns of reasons on sm+ fill the box evenly.
        features: () => (
          <FeaturesBlock
            ctx={ctx}
            variant="list"
            className="bg-t-muted sm:[&_ul]:grid sm:[&_ul]:grid-cols-2 sm:[&_ul]:gap-x-10 sm:[&_ul]:gap-y-8 sm:[&_ul>li]:m-0!"
          />
        ),
        stats: () => <StatsBlock ctx={ctx} variant="row" className="bg-t-bg" />,
        about: () => <AboutBlock ctx={ctx} variant="split" className="bg-t-muted" />,
        gallery: () => <GalleryBlock ctx={ctx} variant="grid" columns={4} />,
        testimonials: () => <TestimonialsBlock ctx={ctx} variant="grid" take={reviews.take} columns={reviews.columns} className="bg-t-muted" />,
        faq: () => <FaqBlock ctx={ctx} variant="two-column" />,
        cta: () => <CtaBlock ctx={ctx} variant="split" />,
        // From lg the shared split layout lets the map fill only the height left under the form (the old forced
        // 16:9 box made the right column ~250px taller than the info column). Tablets: the stacked full-width
        // 4:3 map was a ~540px block at 768, so it is 16:9 there.
        contact: () => (
          <ContactBlock
            ctx={ctx}
            layout="split"
            formKey="contact"
            subjectOptions={SUBJECTS[ctx.lang === "ur" ? "ur" : "en"]}
            className="bg-t-muted sm:max-lg:[&_.aspect-\[4\/3\]]:aspect-video"
          />
        ),
      })}
    </>
  );
}

export const components: TemplateComponents = { Layout, Home };
