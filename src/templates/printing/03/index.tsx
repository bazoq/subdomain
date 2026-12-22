/**
 * printing-03 "QuickPrint 24" (#203)
 * Fast-turnaround orange & black shop: black header with an orange condensed wordmark and a
 * live turnaround badge, an urgent all-caps hero with the PriceEstimator card sitting beside
 * it on the dark band, services as compact rows with orange price + unit chips, a
 * compact process and a scrollable portfolio strip.
 */
import * as React from "react";
import Link from "next/link";
import { ArrowRight, Zap } from "lucide-react";
import type { SiteContext, TemplateComponents, TemplateLayoutProps, TemplatePageProps } from "@/templates/types";
import { section } from "@/templates/types";
import { ctaSection, heroSection } from "@/templates/shared/sections";
import { portfolioSection, servicesSection } from "@/templates/shared/packs";
import { renderOrdered } from "@/templates/shared/render";
import { Container, CtaButton, Icon, Img, SectionHeading, WhatsAppFloat, badgeLabel } from "@/templates/ui";
import { t, ui, type LocalizedString } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { getGallery, getServices } from "@/modules/shared/queries";
import { localizedText } from "@/modules/shared/content-types";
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
import { HowItWorks, PriceEstimator } from "@/modules/printing/ui";

type ServicesHeading = HeadingData & { count?: number };

/** Contact subjects follow the shop's actual service list (it offers no posters or photocopy service). */
const PRINT_SUBJECTS: LocalizedString[] = [
  { en: "Business cards", ur: "بزنس کارڈز" },
  { en: "Flyers & brochures", ur: "فلائرز اور بروشرز" },
  { en: "Banners & standees", ur: "بینرز اور اسٹینڈیز" },
  { en: "Stickers & labels", ur: "اسٹیکرز اور لیبلز" },
  { en: "Packaging & boxes", ur: "پیکیجنگ اور ڈبے" },
  { en: "Wedding cards", ur: "شادی کارڈز" },
  { en: "T-shirt printing", ur: "ٹی شرٹ پرنٹنگ" },
  { en: "Other", ur: "دیگر" },
];

const QUOTE_STRIP_TEXT: LocalizedString = {
  en: "Need it by tomorrow? Send your file and get a price within the hour.",
  ur: "کل تک چاہیے؟ اپنی فائل بھیجیں اور ایک گھنٹے میں قیمت حاصل کریں۔",
};

/** Uppercase and wide letter-spacing are Latin-only: letter-spaced Urdu breaks its joined script. */
const RTL_PLAIN = "rtl:normal-case rtl:tracking-normal";

/**
 * The urgent all-caps voice on every page, not only on home: the shared inner pages (/services, /quote,
 * /contact, service detail, gallery, 404) rendered sentence-case h1/h2 titles and buttons ("Contact us",
 * "Frequently asked questions", "Request quote") next to the all-caps home sections and header. Page and
 * section titles and every button inside <main> go caps in English; Urdu keeps its normal case and spacing.
 */
const MAIN_CAPS = [
  "[&_main_:is(h1,h2)]:uppercase rtl:[&_main_:is(h1,h2)]:normal-case",
  "[&_main_.t-btn]:uppercase [&_main_.t-btn]:tracking-wide rtl:[&_main_.t-btn]:normal-case rtl:[&_main_.t-btn]:tracking-normal",
].join(" ");

/**
 * Home section titles: in Urdu the tall Nastaliq title reached up into the small eyebrow line above it
 * ("ہم کیوں" over "ہم سے پرنٹ کیوں کروائیں"), so it gets more room there. (Caps come from MAIN_CAPS.)
 */
const HEAD = "rtl:[&_h2]:mt-4";

/**
 * Orange as text. The bright #f97316 primary is only 2.8:1 on white and 2.6:1 on the cream bands, so every
 * small orange label on a light surface (eyebrows, "Step 1", prices, "View details", today in the hours table,
 * map link, the .t-eyebrow labels of the shared inner pages, the active item in the white phone drawer) failed
 * WCAG AA. Fills, buttons and orange on the black bands keep the bright brand orange; text on light surfaces
 * uses a deeper shade of the same hue (about 5:1 on white, 4.9:1 on cream). Dark bands inside <main> are
 * marked with DARK so they keep the bright orange.
 */
const DARK = "qp-dark";
// literal class strings (Tailwind only sees complete class names in the source)
const INK_CLS = "[&_:is(main,[role=dialog])_:is(.text-t-primary,.t-eyebrow):not(.qp-dark_*)]:text-[color-mix(in_srgb,var(--t-primary)_70%,black)]";
const INK_HOVER = "group-hover:text-[color-mix(in_srgb,var(--t-primary)_70%,black)]";

/**
 * Header: condensed caps nav on the desktop bar only (`header > div > nav`). Targeting every `nav a` also
 * shrank the phone drawer links to letter-spaced 14px caps. The "Get a quote" nav item is dropped on the
 * desktop bar, where the orange header button (md+) already says the same; the drawer keeps it.
 */
const HEADER_CLS = [
  "[&>div>a>span]:uppercase [&>div>a>span]:text-t-primary",
  "[&>div>nav_a]:whitespace-nowrap [&>div>nav_a]:text-sm [&>div>nav_a]:font-semibold [&>div>nav_a]:uppercase [&>div>nav_a]:tracking-wide rtl:[&>div>nav_a]:normal-case rtl:[&>div>nav_a]:tracking-normal",
  "[&>div>nav>a[href='/quote']]:hidden",
  "[&_a.t-btn]:whitespace-nowrap [&_a.t-btn]:font-bold [&_a.t-btn]:uppercase [&_a.t-btn]:tracking-wide rtl:[&_a.t-btn]:normal-case rtl:[&_a.t-btn]:tracking-normal",
].join(" ");

/**
 * Stats band on the dark background. The shared light row colours values with the theme accent, which
 * is #111 here (invisible on the #111 band), and its divide-x rules sit on the outer edge of the 2-column
 * phone grid and on the wrong side in Urdu. Values go orange, rules become logical borders between
 * columns, and values stay left-to-right so "5,000+" does not become "+5,000" in Urdu.
 */
const STATS_FIX =
  "[&_dd]:!text-t-primary [&_dd]:[direction:ltr] [&_dd]:[unicode-bidi:isolate] [&_dl>div]:border-0 [&_dl>div]:border-white/10 [&_dl>div:nth-child(odd):not(:last-child)]:border-e lg:[&_dl>div]:border-e lg:[&_dl>div:last-child]:border-e-0";

/**
 * Hero photo `sizes`: the photo is an `object-cover` backdrop of the whole hero band. Below lg the estimator card
 * stacks under the copy, so the band is ~1110px tall and a portrait photo is scaled to that height (~740px wide), not
 * to a phone's width; from 768px the viewport itself is that wide, and from lg the band is wider than tall.
 * Without `sizes` every phone loaded the 1600px desktop file (4.7x the pixels it shows).
 */
const HERO_SIZES = "(max-width: 767px) 760px, 100vw";

/** The brief puts a big orange "24" in the headline: numbers in the hero title ("ready in 24 hours") go orange. */
function accentDigits(title: string): React.ReactNode {
  const parts = title.split(/(\d+(?:[,.]\d+)*)/);
  return parts.length === 1 ? title : parts.map((p, i) => (i % 2 ? <span key={i} className="text-t-primary">{p}</span> : p));
}

function quoteLink(ctx: SiteContext): LinkData {
  const hero = ctx.sections.hero?.data as { primaryCta?: LinkData } | undefined;
  const label = t(hero?.primaryCta?.label, ctx.lang);
  return { label: label && hero?.primaryCta ? hero.primaryCta.label : ui.getQuote, href: "/quote" };
}

/** Header badge built from the tenant's first hero trust badge (e.g. "24-hr turnaround"). */
function TurnaroundBadge({ ctx }: TemplatePageProps) {
  // parsed through the section schema, so legacy plain-string badges arrive as { en }
  const b = section(ctx, heroSection)?.badges?.find((x) => badgeLabel(x.text, ctx.lang).trim());
  if (!b) return null;
  // outlined, so it does not read as a second orange button right next to the header CTA; from xl only,
  // because at 1024px it squeezed the wordmark to "QUICKPRINT …" and wrapped the nav and CTA onto two lines
  return (
    <span className={cn("hidden items-center gap-1.5 whitespace-nowrap rounded-[var(--t-radius)] border border-t-primary/70 px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-t-primary xl:inline-flex", RTL_PLAIN)}>
      <span className="[&_svg]:size-3.5" aria-hidden="true">
        <Icon name={b.icon} />
      </span>
      <bdi>{badgeLabel(b.text, ctx.lang)}</bdi>
    </span>
  );
}

/* ---------- Layout: black header, orange condensed wordmark ---------- */
function Layout({ ctx, children }: TemplateLayoutProps) {
  return (
    <div className={cn("flex min-h-screen flex-col", INK_CLS, MAIN_CAPS)}>
      <AnnouncementBar ctx={ctx} variant="primary" />
      <SiteHeader
        ctx={ctx}
        variant="dark"
        cta={quoteLink(ctx)}
        className={HEADER_CLS}
        rightSlot={<TurnaroundBadge ctx={ctx} />}
      />
      <main id="main" className="flex-1">{children}</main>
      <SiteFooter ctx={ctx} variant="dark" />
      <WhatsAppFloat ctx={ctx} />
    </div>
  );
}

/* ---------- Hero: urgent condensed type + price estimator beside it ---------- */
function Hero({ ctx }: TemplatePageProps) {
  const h = section(ctx, heroSection);
  if (!h) return null;
  const lang = ctx.lang;
  const primary: LinkData = { label: t(h.primaryCta?.label, lang) ? h.primaryCta.label : ui.getQuote, href: h.primaryCta?.href || "/quote" };
  const badges = (h.badges ?? []).filter((b) => badgeLabel(b.text, lang).trim());
  return (
    <section className="relative isolate overflow-hidden bg-t-dark text-t-dark-fg">
      {h.image ? <Img src={h.image} alt="" priority sizes={HERO_SIZES} className="absolute inset-0 -z-10 h-full w-full object-cover opacity-25" /> : null}
      <span className="absolute -top-24 end-[-6rem] -z-10 h-[28rem] w-[28rem] rotate-12 bg-t-primary/20" aria-hidden="true" />
      <Container className="grid items-center gap-10 py-14 lg:grid-cols-[1.05fr_0.95fr] lg:py-20">
        <div className={cn("t-fade-up", DARK)}>
          {t(h.eyebrow, lang) ? (
            <span className={cn("inline-flex items-center gap-2 bg-t-primary px-3 py-1.5 text-xs font-bold uppercase tracking-[0.2em] text-t-primary-fg", RTL_PLAIN, "rtl:text-sm")}>
              <Zap className="size-4" aria-hidden="true" /> {t(h.eyebrow, lang)}
            </span>
          ) : null}
          <h1 className="font-heading mt-5 break-words text-5xl font-bold uppercase leading-[0.95] tracking-tight sm:text-6xl lg:text-7xl">{accentDigits(t(h.title, lang))}</h1>
          <p className="mt-5 max-w-xl text-lg leading-8 text-t-dark-fg/75">{t(h.subtitle, lang)}</p>
          <div className="mt-7 flex flex-wrap gap-3">
            <CtaButton value={primary} ctx={ctx} className={cn("t-btn t-btn-primary text-base font-bold uppercase tracking-wide", RTL_PLAIN)} icon={<ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />} />
            <CtaButton value={h.secondaryCta} ctx={ctx} className={cn("t-btn t-btn-outline uppercase tracking-wide text-t-primary", RTL_PLAIN)} />
          </div>
          {badges.length ? (
            // the first badge is also the header's turnaround badge (xl+, TurnaroundBadge): from xl it is not shown
            // a second time here, a few hundred pixels below the same words
            <ul className={cn("mt-8 flex flex-wrap gap-2", badges.length === 1 && "xl:hidden")}>
              {badges.map((b, i) => (
                <li key={i} className={cn("inline-flex items-center gap-2 rounded-full border border-t-primary/60 px-3 py-1.5 text-xs font-bold uppercase tracking-wide text-t-primary", RTL_PLAIN, "rtl:text-sm", i === 0 && "xl:hidden")}>
                  <span className="[&_svg]:size-3.5" aria-hidden="true">
                    <Icon name={b.icon} />
                  </span>
                  <bdi>{badgeLabel(b.text, lang)}</bdi>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
        {/* a white quote card on the dark band: the estimator's light (translucent) mode is not used, because
            the unlayered .t-card background stays white and its light text became invisible. The card sets no
            text colour of its own, so it inherited the band's white text (heading, labels, tier chips and price
            notes were invisible): reset it to the page foreground. */}
        <PriceEstimator ctx={ctx} quoteHref="/quote" className="text-t-fg shadow-2xl" />
      </Container>
    </section>
  );
}

/* ---------- Signature: services as compact rows with price + unit chips ---------- */
async function SpeedServices({ ctx }: TemplatePageProps) {
  const d = sectionData<ServicesHeading>(ctx, servicesSection);
  if (!d) return null;
  const rows = await getServices(ctx.tenant.id, { take: d.count ?? 8 });
  if (!rows.length) return null;
  const lang = ctx.lang;
  return (
    <section id="print-services" className="bg-t-bg py-14 sm:py-16">
      <Container>
        <SectionHeading eyebrow={d.eyebrow} title={d.title} subtitle={d.subtitle} lang={lang} className={HEAD} />
        <ul className="grid gap-4 sm:grid-cols-2">
          {rows.map((s) => {
            const name = t(s.name as LocalizedString, lang);
            const summary = t(s.summary as LocalizedString, lang);
            // dir="auto" only for the English fallback on an Urdu page: an Urdu summary that opens with a Latin
            // token ("A5/A4 فلائرز…") was turned left-to-right and left-aligned in the right-aligned list
            const rawSummary = s.summary as LocalizedString | string | null;
            const summaryDir = lang === "ur" && !(rawSummary && typeof rawSummary === "object" && rawSummary.ur?.trim()) ? "auto" : undefined;
            const price = servicePriceLabel({ priceFrom: s.priceFrom, priceNote: null }, lang);
            const priceNote = localizedText(s.priceNote, lang);
            return (
              <li key={s.id}>
                <Link href={`/services/${s.slug}`} className="t-card group relative flex h-full items-start gap-4 overflow-hidden p-5 ps-7 transition hover:bg-t-muted">
                  <span className="absolute inset-y-0 start-0 w-1.5 bg-t-primary" aria-hidden="true" />
                  {/* icon tile from lg only: in the 2-column grid at tablet width it squeezed the copy to ~3 words a line */}
                  <span className="hidden size-11 shrink-0 items-center justify-center bg-t-primary/15 text-t-primary lg:flex [&_svg]:size-5" aria-hidden="true">
                    <Icon name={s.icon ?? undefined} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className={cn("font-heading block text-xl font-bold uppercase tracking-tight text-t-fg", INK_HOVER, RTL_PLAIN)}>{name}</span>
                    {/* Nastaliq needs a taller line: at text-sm leading the two clamped Urdu lines collided */}
                    {summary ? <span dir={summaryDir} className="mt-1 line-clamp-2 block text-sm text-t-muted-fg rtl:leading-7">{summary}</span> : null}
                    <span className="mt-3 flex flex-wrap items-center gap-2">
                      {price ? <span className={cn("bg-t-primary px-2.5 py-1 text-xs font-bold uppercase tracking-wide text-t-primary-fg", RTL_PLAIN)}>{price}</span> : null}
                      {/* priceNote is the pricing unit ("per 100 cards"), not a turnaround time: no timer icon */}
                      {priceNote ? (
                        <span className={cn("border border-t-border px-2.5 py-1 text-xs font-bold uppercase tracking-wide text-t-muted-fg", RTL_PLAIN)}>
                          <bdi>{priceNote}</bdi>
                        </span>
                      ) : null}
                    </span>
                  </span>
                  <ArrowRight className={cn("mt-1 size-5 shrink-0 text-t-muted-fg transition group-hover:translate-x-1 rtl:rotate-180 rtl:group-hover:-translate-x-1", INK_HOVER)} aria-hidden="true" />
                </Link>
              </li>
            );
          })}
        </ul>
      </Container>
    </section>
  );
}

/* ---------- Portfolio: scrollable strip of recent jobs ---------- */
async function PortfolioStrip({ ctx }: TemplatePageProps) {
  const d = sectionData<GalleryHeadingData>(ctx, portfolioSection);
  if (!d) return null;
  // The strip must not vanish while the tenant has not filled the portfolio album yet: fall back to the
  // general gallery album (GalleryBlock renders nothing for an empty album).
  const own = d.album || "portfolio";
  const album = (await getGallery(ctx.tenant.id, own, 1)).length ? own : "general";
  // white band: the process strip above is cream, and two cream bands ran into one another
  return <GalleryBlock ctx={ctx} id="portfolio" album={album} heading={d} variant="strip" take={14} className={cn("bg-t-bg py-14 sm:py-16", HEAD)} />;
}

/** True when the home CTA banner renders (enabled, with a title or text): the same condition as CtaBlock's. */
function hasCtaBanner(ctx: SiteContext): boolean {
  const d = sectionData<{ title?: LocalizedString; text?: LocalizedString }>(ctx, ctaSection);
  return !!d && !!(t(d.title, ctx.lang) || t(d.text, ctx.lang));
}

/** Orange band with a black button: on #111 it ran straight into the #111 footer and read as its top row. */
function QuoteStrip({ ctx }: TemplatePageProps) {
  return (
    <section className="bg-t-primary py-8 text-t-primary-fg">
      <Container className="flex flex-col items-center justify-center gap-4 text-center sm:flex-row sm:gap-6">
        <p className={cn("font-heading text-xl font-bold uppercase tracking-wide", RTL_PLAIN)}>{t(QUOTE_STRIP_TEXT, ctx.lang)}</p>
        <Link href="/quote" className={cn("t-btn t-btn-accent shrink-0 whitespace-nowrap hover:opacity-90 text-base font-bold uppercase tracking-wide", RTL_PLAIN)}>
          <Zap className="size-4" aria-hidden="true" /> {t(quoteLink(ctx).label, ctx.lang)}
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
        services: () => <SpeedServices ctx={ctx} />,
        process: () => <HowItWorks ctx={ctx} variant="steps" className={cn("bg-t-muted py-12 sm:py-14", HEAD)} />,
        portfolio: () => <PortfolioStrip ctx={ctx} />,
        features: () => <FeaturesBlock ctx={ctx} variant="grid" columns={4} className={cn("bg-t-muted py-14 sm:py-16", HEAD)} />,
        stats: () => <StatsBlock ctx={ctx} variant="row" light className={cn("[&_dd]:uppercase", STATS_FIX, DARK)} />,
        // the centered variant stacks a 4:3 photo (about 580px tall) over the copy: a wide crop keeps the band compact
        about: () => <AboutBlock ctx={ctx} variant="centered" className={cn("bg-t-muted sm:[&_img]:aspect-[16/9]", HEAD)} />,
        brands: () => <BrandsMarquee ctx={ctx} />,
        testimonials: () => <TestimonialsBlock ctx={ctx} variant="carousel" className={HEAD} />,
        faq: () => <FaqBlock ctx={ctx} variant="accordion" className={cn("bg-t-muted", HEAD)} />,
        // the banner button uses the theme accent (#111): a black button on the darkened photo. Use orange.
        cta: () => <CtaBlock ctx={ctx} variant="banner" className={cn(HEAD, DARK, "[&_.t-btn-accent]:!bg-t-primary [&_.t-btn-accent]:!text-t-primary-fg")} />,
        contact: () => (
          <>
            {/* split layout: the shared map takes lg:h-full of the whole form column and ran past the section
                over the quote strip, so it gets a fixed height on desktop */}
            <ContactBlock ctx={ctx} layout="split" formKey="contact" subjectOptions={PRINT_SUBJECTS.map((o) => t(o, ctx.lang))} className={cn("lg:[&_div:has(>iframe)]:h-72", HEAD)} />
            {/* the closing strip and the CTA banner made the same pitch twice on one page ("send your file, get a
                price within the hour" / "upload it now and get a quote within the hour"): the strip only closes the
                page when the tenant has switched the CTA banner off */}
            {hasCtaBanner(ctx) ? null : <QuoteStrip ctx={ctx} />}
          </>
        ),
      })}
    </>
  );
}

export const components: TemplateComponents = { Layout, Home };
