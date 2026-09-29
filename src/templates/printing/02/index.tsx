/**
 * printing-02 "Paper & Ink" (#202)
 * Kraft letterpress press for wedding cards, stationery and premium packaging: paper-toned
 * surfaces, square corners and Playfair headings. Thin uppercase nav with an outlined quote
 * button, a hero set in a double-ruled "pressed plate" frame, services as embossed
 * letterpress cards with a From-Rs footer, and the portfolio framed as the centrepiece.
 */
import * as React from "react";
import Link from "next/link";
import { ArrowRight, Stamp } from "lucide-react";
import type { SiteContext, TemplateComponents, TemplateLayoutProps, TemplatePageProps } from "@/templates/types";
import { section } from "@/templates/types";
import { heroSection } from "@/templates/shared/sections";
import { portfolioSection, servicesSection } from "@/templates/shared/packs";
import { renderOrdered } from "@/templates/shared/render";
import { Container, CtaButton, Icon, Img, SectionHeading, WhatsAppFloat } from "@/templates/ui";
import { t, ui, type Lang, type LocalizedString } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { getGallery, getServices } from "@/modules/shared/queries";
import {
  AboutBlock,
  AnnouncementBar,
  BrandsMarquee,
  ContactBlock,
  CtaBlock,
  FaqBlock,
  FeaturesBlock,
  GalleryBlock,
  SiteFooter,
  SiteHeader,
  StatsBlock,
  TestimonialsBlock,
  sectionData,
  servicePriceLabel,
} from "@/modules/shared/ui";
import type { GalleryHeadingData, HeadingData, LinkData } from "@/modules/shared/ui/section-types";
import { HowItWorks } from "@/modules/printing/ui";

type ServicesHeading = HeadingData & { count?: number };

const PRINT_SUBJECTS: LocalizedString[] = [
  { en: "Wedding cards", ur: "شادی کارڈز" },
  { en: "Invitations", ur: "دعوت نامے" },
  { en: "Packaging & boxes", ur: "پیکیجنگ اور ڈبے" },
  { en: "Letterheads & stationery", ur: "لیٹر ہیڈ اور اسٹیشنری" },
  { en: "Business cards", ur: "بزنس کارڈز" },
  { en: "Labels & tags", ur: "لیبل اور ٹیگ" },
  { en: "Other", ur: "دیگر" },
];

const QUOTE_STRIP_TEXT: LocalizedString = {
  en: "Have a print job in mind? Send your file and sizes for a same-day price.",
  ur: "کوئی پرنٹ کا کام ہے؟ اپنی فائل اور سائز بھیجیں، اسی دن قیمت حاصل کریں۔",
};

/**
 * Hero trust badges are plain text in the section schema (not localized), so Urdu showed English (and
 * "24-hr turnaround" reordered to "hr turnaround-24"). Translate the stock phrases; anything the owner
 * typed is shown as written, bidi-isolated so its digits keep their order.
 */
const BADGE_UR: Record<string, string> = {
  "24-hr turnaround": "24 گھنٹے میں تیاری",
  "free design check": "ڈیزائن کی مفت جانچ",
  "cash on delivery": "کیش آن ڈیلیوری",
  "nationwide delivery": "ملک بھر میں ڈیلیوری",
};
function badgeText(text: string, lang: Lang) {
  return lang === "ur" ? (BADGE_UR[text.trim().toLowerCase()] ?? text) : text;
}

/** Wide letter-spacing and uppercase are Latin-only: letter-spaced Urdu breaks its joined script. */
const RTL_PLAIN = "rtl:normal-case rtl:tracking-normal";

/** Letterpress plate: hairline border with an offset outer rule (pure CSS emboss). */
const EMBOSS = "border border-t-border bg-t-bg outline outline-1 outline-offset-4 outline-t-border";

/**
 * Stats row dividers. The shared `divide-x rtl:divide-x-reverse` puts a rule on the outer edge of the
 * 2-column phone grid and, in Urdu, on the page edge instead of between the last two numbers. Draw the
 * rules with logical borders instead: between the two columns on phones, between all four on desktop.
 * Values ("5,000+", "1M+") are Latin runs: keep them left-to-right so the "+" does not jump in Urdu.
 */
const STATS_RULES =
  "[&_dl>div]:border-0 [&_dl>div]:border-t-border [&_dl>div:nth-child(odd):not(:last-child)]:border-e lg:[&_dl>div]:border-e lg:[&_dl>div:last-child]:border-e-0 [&_dd]:[direction:ltr]";

function quoteLink(ctx: SiteContext): LinkData {
  const hero = ctx.sections.hero?.data as { primaryCta?: LinkData } | undefined;
  const label = t(hero?.primaryCta?.label, ctx.lang);
  return { label: label && hero?.primaryCta ? hero.primaryCta.label : ui.getQuote, href: "/quote" };
}

/* ---------- Layout: kraft header, serif wordmark, thin nav ---------- */
function Layout({ ctx, children }: TemplateLayoutProps) {
  const q = quoteLink(ctx);
  return (
    <div className="flex min-h-screen flex-col bg-t-bg">
      <AnnouncementBar ctx={ctx} variant="dark" />
      <SiteHeader
        ctx={ctx}
        variant="light"
        cta={null}
        /* The shared light header's backdrop-blur makes the sticky header the containing block of the
           fixed mobile drawer, which then collapsed to the 64px header strip (links hidden) and, in Urdu,
           stuck out sideways as horizontal scroll. The header is near-opaque, so drop the filter. */
        className={cn(
          "border-b-0 [backdrop-filter:none]! [&>div>a>span]:text-lg [&>div>a>span]:font-bold [&>div>a>span]:tracking-[0.08em] sm:[&>div>a>span]:text-xl sm:[&>div>a>span]:tracking-[0.12em]",
          "[&_nav_a]:text-[0.7rem] [&_nav_a]:uppercase [&_nav_a]:tracking-[0.2em] rtl:[&_nav_a]:text-sm rtl:[&_nav_a]:normal-case rtl:[&_nav_a]:tracking-normal",
        )}
        rightSlot={
          /* phones: the quote link lives in the drawer nav, so the outlined button (which wrapped onto two
             lines and truncated the wordmark) is hidden there; `!` beats the unlayered `.t-btn` display */
          <Link href={q.href} className={cn("t-btn t-btn-outline whitespace-nowrap px-4 py-2 text-[0.7rem] uppercase tracking-[0.2em] text-t-fg max-sm:hidden!", RTL_PLAIN, "rtl:text-sm")}>
            {t(q.label, ctx.lang)}
          </Link>
        }
      />
      <div className="border-b border-t-border" aria-hidden="true">
        <div className="mx-auto h-px max-w-[calc(100%-2rem)] bg-t-border" />
      </div>
      <main id="main" className="flex-1">{children}</main>
      <SiteFooter ctx={ctx} variant="dark" />
      <WhatsAppFloat ctx={ctx} />
    </div>
  );
}

/* ---------- Hero: pressed plate frame, serif headline, flat-lay beneath ---------- */
function Hero({ ctx }: TemplatePageProps) {
  const h = section(ctx, heroSection);
  if (!h) return null;
  const lang = ctx.lang;
  const primary: LinkData = { label: t(h.primaryCta?.label, lang) ? h.primaryCta.label : ui.getQuote, href: h.primaryCta?.href || "/quote" };
  return (
    <section className="bg-t-muted">
      <Container className="py-14 sm:py-20">
        <div className={cn("t-fade-up mx-auto max-w-3xl px-6 py-12 text-center sm:px-12 sm:py-16", EMBOSS)}>
          {t(h.eyebrow, lang) ? <span className={cn("block text-[0.7rem] font-bold uppercase tracking-[0.3em] text-t-accent", RTL_PLAIN, "rtl:text-sm")}>{t(h.eyebrow, lang)}</span> : null}
          <h1 className="font-heading mt-5 text-4xl font-bold leading-[1.1] text-t-fg sm:text-5xl lg:text-6xl">{t(h.title, lang)}</h1>
          <span className="mx-auto mt-6 flex items-center justify-center gap-3 text-t-accent" aria-hidden="true">
            <span className="h-px w-12 bg-t-border" />
            <Stamp className="size-4" />
            <span className="h-px w-12 bg-t-border" />
          </span>
          <p className="mx-auto mt-6 max-w-xl text-base leading-8 text-t-muted-fg">{t(h.subtitle, lang)}</p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <CtaButton value={primary} ctx={ctx} className={cn("t-btn t-btn-primary uppercase tracking-[0.15em]", RTL_PLAIN)} />
            <CtaButton value={h.secondaryCta} ctx={ctx} className={cn("t-btn t-btn-outline uppercase tracking-[0.15em] text-t-fg", RTL_PLAIN)} />
          </div>
          {h.badges?.length ? (
            <ul className="mt-10 flex flex-wrap items-center justify-center gap-x-8 gap-y-3 border-t border-t-border pt-6">
              {h.badges.map((b, i) => (
                <li key={i} className={cn("flex items-center gap-2 text-[0.7rem] font-bold uppercase tracking-[0.2em] text-t-muted-fg", RTL_PLAIN, "rtl:text-sm")}>
                  <span className="text-t-accent [&_svg]:size-4" aria-hidden="true">
                    <Icon name={b.icon} />
                  </span>
                  <bdi>{badgeText(b.text ?? "", lang)}</bdi>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
        {h.image ? <Img src={h.image} alt="" className="mx-auto mt-12 aspect-[21/9] w-full max-w-5xl border border-t-border object-cover" /> : null}
      </Container>
    </section>
  );
}

/* ---------- Signature: services as embossed letterpress cards ---------- */
async function LetterpressServices({ ctx }: TemplatePageProps) {
  const d = sectionData<ServicesHeading>(ctx, servicesSection);
  if (!d) return null;
  const rows = await getServices(ctx.tenant.id, { take: d.count ?? 8 });
  if (!rows.length) return null;
  const lang = ctx.lang;
  return (
    <section id="print-services" className="bg-t-bg py-16 sm:py-20">
      <Container>
        <SectionHeading eyebrow={d.eyebrow} title={d.title} subtitle={d.subtitle} lang={lang} />
        {/* centred flex rows: 8 services (3 + 3 + 2) no longer leave an empty slot at the row end */}
        <ul className="flex flex-wrap justify-center gap-8">
          {rows.map((s) => {
            const name = t(s.name as LocalizedString, lang);
            const summary = t(s.summary as LocalizedString, lang);
            const price = servicePriceLabel(s, lang);
            return (
              <li key={s.id} className="w-full sm:w-[calc((100%-2rem)/2)] lg:w-[calc((100%-4rem)/3)]">
                <Link href={`/services/${s.slug}`} className={cn("group flex h-full flex-col items-center p-7 text-center transition hover:bg-t-muted", EMBOSS)}>
                  <span className="flex size-12 items-center justify-center border border-t-border text-t-accent [&_svg]:size-5">
                    <Icon name={s.icon ?? undefined} />
                  </span>
                  <h3 className="font-heading mt-5 text-xl font-bold text-t-fg group-hover:text-t-accent">{name}</h3>
                  {summary ? <p className="mt-2 line-clamp-3 text-sm leading-6 text-t-muted-fg">{summary}</p> : null}
                  {/* spacer: the price rule sat flush under the summary; keep room above it and push it down */}
                  <span className="mt-auto block pt-5" aria-hidden="true" />
                  <span className={cn("w-full text-balance border-t border-t-border pt-4 text-[0.7rem] font-bold uppercase tracking-[0.12em] text-t-accent sm:tracking-[0.2em]", RTL_PLAIN, "rtl:text-xs")}>
                    {price || t(ui.viewDetails, lang)}
                    <ArrowRight className="ms-2 inline-block size-3.5 align-[-0.15em] transition group-hover:translate-x-1 rtl:rotate-180 rtl:group-hover:-translate-x-1" aria-hidden="true" />
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </Container>
    </section>
  );
}

/* ---------- Portfolio: the centrepiece, framed on kraft ---------- */
async function FramedPortfolio({ ctx }: TemplatePageProps) {
  const d = sectionData<GalleryHeadingData>(ctx, portfolioSection);
  if (!d) return null;
  // The centrepiece must not render as an empty framed heading while the portfolio album is still empty:
  // fall back to the general gallery album, and drop the whole frame when there are no images at all.
  const own = d.album || "portfolio";
  const album = (await getGallery(ctx.tenant.id, own, 1)).length ? own : "general";
  const count = (await getGallery(ctx.tenant.id, album, 12)).length;
  if (!count) return null;
  // 3 columns on desktop: whole rows only
  const take = count > 3 ? count - (count % 3) : count;
  return (
    <section id="portfolio" className="bg-t-muted py-16 sm:py-24">
      <Container>
        <div className={cn("p-6 sm:p-10", EMBOSS)}>
          <SectionHeading eyebrow={d.eyebrow} title={d.title} lang={ctx.lang} />
          <GalleryBlock ctx={ctx} album={album} variant="grid" columns={3} take={take} bare className="[&_img]:rounded-none" />
        </div>
      </Container>
    </section>
  );
}

function QuoteStrip({ ctx }: TemplatePageProps) {
  return (
    <section className="border-t border-t-border bg-t-bg py-8">
      <Container className="flex flex-col items-center justify-center gap-4 text-center sm:flex-row sm:gap-6">
        <p className="font-heading text-lg text-t-fg">{t(QUOTE_STRIP_TEXT, ctx.lang)}</p>
        <Link href="/quote" className={cn("t-btn t-btn-primary shrink-0 whitespace-nowrap uppercase tracking-[0.15em]", RTL_PLAIN)}>
          {t(ui.getQuote, ctx.lang)}
        </Link>
      </Container>
    </section>
  );
}

/* ---------- Home ---------- */
function Home({ ctx }: TemplatePageProps) {
  return (
    <>
      <Hero ctx={ctx} />
      {renderOrdered(ctx, {
        services: () => <LetterpressServices ctx={ctx} />,
        process: () => <HowItWorks ctx={ctx} variant="timeline" className="bg-t-muted" />,
        portfolio: () => <FramedPortfolio ctx={ctx} />,
        features: () => <FeaturesBlock ctx={ctx} variant="list" />,
        stats: () => <StatsBlock ctx={ctx} variant="row" className={cn("border-y border-t-border bg-t-bg [&_dd]:font-heading", STATS_RULES)} />,
        about: () => <AboutBlock ctx={ctx} variant="image-left" className="bg-t-muted" />,
        brands: () => <BrandsMarquee ctx={ctx} speed="slow" className="bg-t-bg" />,
        testimonials: () => <TestimonialsBlock ctx={ctx} variant="single" className="border-y border-t-border bg-t-muted" />,
        faq: () => <FaqBlock ctx={ctx} variant="accordion" />,
        cta: () => <CtaBlock ctx={ctx} variant="split" className="bg-t-muted" />,
        contact: () => (
          <>
            {/* hours are already listed in the footer on every page: do not repeat the table here */}
            <ContactBlock ctx={ctx} layout="stacked" formKey="contact" showHours={false} subjectOptions={PRINT_SUBJECTS.map((o) => t(o, ctx.lang))} className="border-t border-t-border" />
            <QuoteStrip ctx={ctx} />
          </>
        ),
      })}
    </>
  );
}

export const components: TemplateComponents = { Layout, Home };
