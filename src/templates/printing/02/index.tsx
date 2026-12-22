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
import { enabled, renderOrdered } from "@/templates/shared/render";
import { Container, CtaButton, Icon, Img, SectionHeading, WhatsAppFloat, badgeLabel } from "@/templates/ui";
import { t, ui, type LocalizedString } from "@/lib/i18n";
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

/** Wide letter-spacing and uppercase are Latin-only: letter-spaced Urdu breaks its joined script. */
const RTL_PLAIN = "rtl:normal-case rtl:tracking-normal";

/**
 * Shared blocks (about, CTA, contact form, quote page, 404 …) render sentence-case buttons, which read as a second
 * button style next to the letter-spaced uppercase hero / header / strip buttons. Set every button in <main> in the
 * same pressed-type style; Urdu keeps normal case and spacing.
 */
const MAIN_BTNS =
  "[&_.t-btn]:uppercase [&_.t-btn]:tracking-[0.15em] rtl:[&_.t-btn]:normal-case rtl:[&_.t-btn]:tracking-normal";

/**
 * Shared icon tiles (features list, about highlights, contact details, map placeholder, /quote process) are
 * filled `bg-t-primary/10` squares and circles: with the near-black primary they read as flat grey chips, and the
 * circles break the square-cornered brief. Restyle them as the same hairline plate with an accent glyph that the
 * letterpress service cards use. Scoped to <span> so `hover:bg-t-primary/10` links/buttons are not matched.
 */
const PLATE_ICONS =
  "[&_span[class*='bg-t-primary/10']]:rounded-none [&_span[class*='bg-t-primary/10']]:border [&_span[class*='bg-t-primary/10']]:border-t-border [&_span[class*='bg-t-primary/10']]:bg-t-bg [&_span[class*='bg-t-primary/10']]:text-t-accent";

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

/**
 * The hero flat-lay: full container width below lg (phones load a ~480px file instead of the 1600px one). From lg it
 * is one column (456–584px) but as tall as the plate (600–700px), and `object-cover` scales it by that height, so the
 * column width would pick a file too small (blurry at 1024): ask for 720px there. No `crop`: the box is 3:2, then
 * 21:9, then the plate's height.
 */
const HERO_IMG_SIZES = "(min-width: 1024px) 720px, (min-width: 640px) calc(100vw - 48px), calc(100vw - 32px)";

function quoteLink(ctx: SiteContext): LinkData {
  const hero = ctx.sections.hero?.data as { primaryCta?: LinkData } | undefined;
  const label = t(hero?.primaryCta?.label, ctx.lang);
  // printing wording ("کوٹ حاصل کریں"), the same as the nav, CTA band and quote form submit
  return { label: label && hero?.primaryCta ? hero.primaryCta.label : ui.printQuote, href: "/quote" };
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
        className={cn(
          "border-b-0 [&>div>a>span]:text-lg [&>div>a>span]:font-bold [&>div>a>span]:tracking-[0.08em] sm:[&>div>a>span]:text-xl sm:[&>div>a>span]:tracking-[0.12em]",
          /* thin letter-spaced nav on the desktop bar only (`header > div > nav`): applied to every nav it also
             shrank the phone drawer links to 11px, too small to read or tap */
          "[&>div>nav_a]:text-[0.7rem] [&>div>nav_a]:uppercase [&>div>nav_a]:tracking-[0.2em] rtl:[&>div>nav_a]:text-sm rtl:[&>div>nav_a]:normal-case rtl:[&>div>nav_a]:tracking-normal",
          /* the outlined quote button is always visible next to the desktop nav (button sm+, nav lg+), so drop
             the duplicate "Get a quote" nav item there; the phone drawer keeps it */
          "[&>div>nav>a[href='/quote']]:hidden",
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
      <main id="main" className={cn("flex-1", MAIN_BTNS, PLATE_ICONS)}>{children}</main>
      <SiteFooter ctx={ctx} variant="dark" />
      <WhatsAppFloat ctx={ctx} />
    </div>
  );
}

/* ---------- Hero: pressed plate frame, serif headline, flat-lay beside it (lg+) or beneath ---------- */
function Hero({ ctx }: TemplatePageProps) {
  const h = section(ctx, heroSection);
  if (!h) return null;
  const lang = ctx.lang;
  const primary: LinkData = { label: t(h.primaryCta?.label, lang) ? h.primaryCta.label : ui.printQuote, href: h.primaryCta?.href || "/quote" };
  const split = !!h.image;
  return (
    <section className="bg-t-muted">
      {/* lg+: the plate and the flat-lay side by side. Stacked, the photo started below the fold (y≈830 at 1440×900),
          so a laptop visitor saw only a text box. Phones and tablets keep the plate above a wide crop, tightened so
          the photo starts inside the first screen. RTL flips the columns with the grid. */}
      <Container className={cn("py-10 sm:py-16", split && "lg:grid lg:grid-cols-2 lg:items-stretch lg:gap-12")}>
        <div className={cn("t-fade-up mx-auto w-full max-w-3xl px-6 py-10 text-center sm:px-12 sm:py-14", split && "lg:flex lg:max-w-none lg:flex-col lg:justify-center lg:px-10", EMBOSS)}>
          {t(h.eyebrow, lang) ? <span className={cn("block text-balance text-[0.7rem] font-bold uppercase tracking-[0.3em] text-t-accent", RTL_PLAIN, "rtl:text-sm")}>{t(h.eyebrow, lang)}</span> : null}
          {/* balanced: "care" / "ہوا" were left alone on the last line */}
          <h1 className={cn("font-heading mt-5 text-balance text-4xl font-bold leading-[1.1] text-t-fg sm:text-5xl", split ? "xl:text-6xl" : "lg:text-6xl")}>{t(h.title, lang)}</h1>
          <span className="mx-auto mt-6 flex items-center justify-center gap-3 text-t-accent" aria-hidden="true">
            <span className="h-px w-12 bg-t-border" />
            <Stamp className="size-4" />
            <span className="h-px w-12 bg-t-border" />
          </span>
          <p className="mx-auto mt-6 max-w-xl text-pretty text-base leading-7 text-t-muted-fg sm:leading-8">{t(h.subtitle, lang)}</p>
          {/* phones: the buttons stack; a shared minimum width stops them reading as two mismatched blocks */}
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <CtaButton value={primary} ctx={ctx} className={cn("t-btn t-btn-primary uppercase tracking-[0.15em] max-sm:min-w-56", RTL_PLAIN)} />
            <CtaButton value={h.secondaryCta} ctx={ctx} className={cn("t-btn t-btn-outline uppercase tracking-[0.15em] text-t-fg max-sm:min-w-56", RTL_PLAIN)} />
          </div>
          {h.badges?.some((b) => badgeLabel(b.text, lang).trim()) ? (
            <ul className="mt-10 flex flex-wrap items-center justify-center gap-x-8 gap-y-3 border-t border-t-border pt-6">
              {h.badges.filter((b) => badgeLabel(b.text, lang).trim()).map((b, i) => (
                <li key={i} className={cn("flex items-center gap-2 text-[0.7rem] font-bold uppercase tracking-[0.2em] text-t-muted-fg", RTL_PLAIN, "rtl:text-sm")}>
                  <span className="text-t-accent [&_svg]:size-4" aria-hidden="true">
                    <Icon name={b.icon} />
                  </span>
                  {/* isolated so a Latin run such as "24-hr" keeps its order in RTL */}
                  <bdi>{badgeLabel(b.text, lang)}</bdi>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
        {/* a 21:9 band is only ~150px tall on a phone: use a taller crop there. lg+: the photo fills the column
            beside the plate (absolute, so a portrait file cannot make the row taller than the plate) */}
        {split ? (
          // w-full: auto margins make a grid item shrink to its content, and the absolute photo has none
          <div className="relative mx-auto mt-8 w-full max-w-5xl sm:mt-12 lg:mt-0 lg:max-w-none">
            <Img src={h.image} alt="" priority sizes={HERO_IMG_SIZES} className="aspect-[3/2] w-full border border-t-border object-cover sm:aspect-[21/9] lg:absolute lg:inset-0 lg:aspect-auto lg:h-full lg:outline lg:outline-1 lg:outline-offset-4 lg:outline-t-border" />
          </div>
        ) : null}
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
                  {/* Nastaliq needs a taller line: at leading-6 the Urdu lines touched */}
                  {summary ? <p dir="auto" className="mt-2 line-clamp-3 text-sm leading-6 text-t-muted-fg rtl:leading-8">{summary}</p> : null}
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
  // follows the kraft process timeline by default: a rule keeps the two kraft bands from running into one
  return (
    <section id="portfolio" className="border-t border-t-border bg-t-muted py-16 sm:py-24">
      <Container>
        <div className={cn("p-6 sm:p-10", EMBOSS)}>
          <SectionHeading eyebrow={d.eyebrow} title={d.title} lang={ctx.lang} />
          <GalleryBlock ctx={ctx} album={album} variant="grid" columns={3} take={take} bare square />
        </div>
      </Container>
    </section>
  );
}

function QuoteStrip({ ctx }: TemplatePageProps) {
  const q = quoteLink(ctx);
  return (
    <section className="border-t border-t-border bg-t-bg py-8">
      <Container className="flex flex-col items-center justify-center gap-4 text-center sm:flex-row sm:gap-6">
        <p className="font-heading text-lg text-t-fg">{t(QUOTE_STRIP_TEXT, ctx.lang)}</p>
        <Link href={q.href} className={cn("t-btn t-btn-primary shrink-0 whitespace-nowrap uppercase tracking-[0.15em]", RTL_PLAIN)}>
          {t(q.label, ctx.lang)}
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
        /* flat print, not a floating photo: the same hairline frame as the hero image (the shared shadow is already
           none on this radius-none theme) */
        about: () => <AboutBlock ctx={ctx} variant="image-left" className="bg-t-muted [&_img]:border [&_img]:border-t-border" />,
        brands: () => <BrandsMarquee ctx={ctx} speed="slow" className="bg-t-bg" />,
        testimonials: () => <TestimonialsBlock ctx={ctx} variant="single" className="border-y border-t-border bg-t-muted" />,
        faq: () => <FaqBlock ctx={ctx} variant="accordion" />,
        cta: () => <CtaBlock ctx={ctx} variant="split" className="bg-t-muted" />,
        contact: () => (
          <>
            {/* hours are already listed in the footer on every page: do not repeat the table here */}
            {/* design choice: the stacked layout splits into two columns from md; on this press the details read
                as one calm column above a full-width form until lg */}
            <ContactBlock
              ctx={ctx}
              layout="stacked"
              formKey="contact"
              showHours={false}
              subjectOptions={PRINT_SUBJECTS.map((o) => t(o, ctx.lang))}
              className="border-t border-t-border max-lg:[&_.space-y-10>.grid]:grid-cols-1"
            />
            {/* the CTA band just above already asks for the file and a quote (in near-identical words): the strip
                is only the fallback when that band is switched off */}
            {enabled(ctx, "cta") ? null : <QuoteStrip ctx={ctx} />}
          </>
        ),
      })}
    </>
  );
}

export const components: TemplateComponents = { Layout, Home };
