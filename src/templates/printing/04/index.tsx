/**
 * printing-04 "Signage Studio" (#204)
 * Large-format signage house in dark navy with yellow accents: yellow rule over a dark
 * header, a full-bleed wide banner hero with an Oswald all-caps headline and yellow service
 * chips, service cards that carry size/material notes, portfolio as wide landscape tiles and
 * a client logo strip.
 */
import * as React from "react";
import Link from "next/link";
import { ArrowRight, Ruler } from "lucide-react";
import type { SiteContext, TemplateComponents, TemplateLayoutProps, TemplatePageProps } from "@/templates/types";
import { section } from "@/templates/types";
import { heroSection } from "@/templates/shared/sections";
import { portfolioSection, servicesSection } from "@/templates/shared/packs";
import { renderOrdered } from "@/templates/shared/render";
import { Container, CtaButton, Icon, Img, WhatsAppFloat, badgeLabel } from "@/templates/ui";
import { t, ui, type LocalizedString } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { getGallery } from "@/modules/shared/queries";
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
} from "@/modules/shared/ui";
import type { GalleryHeadingData, HeadingData, LinkData } from "@/modules/shared/ui/section-types";
import { HowItWorks, PrintServicesGrid } from "@/modules/printing/ui";

type ServicesHeading = HeadingData & { count?: number };

/** Contact form subjects, localized (the form showed the English list in Urdu). */
const PRINT_SUBJECTS: LocalizedString[] = [
  { en: "Flex banner", ur: "فلیکس بینر" },
  { en: "Signboard / ACP", ur: "سائن بورڈ / اے سی پی" },
  { en: "Vehicle branding", ur: "وہیکل برانڈنگ" },
  { en: "Exhibition & standee", ur: "نمائش اور اسٹینڈی" },
  { en: "Acrylic & neon", ur: "ایکریلک اور نیون" },
  { en: "Window vinyl", ur: "ونڈو وینائل" },
  { en: "Other", ur: "دیگر" },
];

/**
 * The strip sits right under the contact block, whose subtitle (and the CTA band above it) already promise a price the
 * same day: it answers the other common question instead, a customer with no artwork yet (process step 1).
 */
const QUOTE_STRIP_TEXT: LocalizedString = {
  en: "No artwork yet? Send your size and our designers will make it.",
  ur: "ڈیزائن نہیں ہے؟ اپنا سائز بھیجیں، ہمارے ڈیزائنر بنا دیں گے۔",
};

/** Uppercase and wide letter-spacing are Latin-only: letter-spaced Urdu breaks its joined script. */
const RTL_PLAIN = "rtl:normal-case rtl:tracking-normal";

/**
 * Header: brand, links and CTA stay on one line (the brand was squeezed to "…NAGE STUDIO" in Urdu), in the
 * all-caps voice with Urdu dropping caps and letter-spacing. The mobile drawer follows the same voice: its brand
 * is the yellow caps wordmark and its CTA is all-caps like the nav links above it (they were title case).
 */
const HEADER_CLS = cn(
  "border-b border-t-border [&>div>a>span]:uppercase [&>div>a>span]:tracking-wide [&>div>a>span]:text-t-primary",
  "[&>div>a:first-child]:shrink-0 [&>div>a>span]:whitespace-nowrap",
  "[&_[role=dialog]>div:first-child>span]:uppercase [&_[role=dialog]>div:first-child>span]:tracking-wide [&_[role=dialog]>div:first-child>span]:text-t-primary rtl:[&_[role=dialog]>div:first-child>span]:tracking-normal",
  "[&_nav_a]:whitespace-nowrap [&_nav_a]:text-sm [&_nav_a]:uppercase [&_nav_a]:tracking-wide rtl:[&_nav_a]:normal-case rtl:[&_nav_a]:tracking-normal",
  "[&>div>div>.t-btn]:shrink-0 [&>div>div>.t-btn]:whitespace-nowrap [&_.t-btn]:uppercase [&_.t-btn]:tracking-wide",
  "rtl:[&_.t-btn]:normal-case rtl:[&_.t-btn]:tracking-normal",
);

/** Footer wordmark: the yellow caps of the header brand (it was a title-case "Signage Studio" under a caps header). */
const FOOTER_CLS = "[&_a>span.font-heading]:uppercase [&_a>span.font-heading]:tracking-wide [&_a>span.font-heading]:text-t-primary rtl:[&_a>span.font-heading]:tracking-normal";

/**
 * Services: wide 2:1 banner-strip photos (the shared 4:3 cards stacked two full screens of photos on desktop,
 * and 16:9 still made eight services about 2,000px tall on desktop and 2,600px on phones).
 * Urdu line-height and summary direction come from the shared card (rtl:leading-7 on the clamped summary, dir="auto"
 * only for an English fallback), so the local leading-8 / bidi workarounds are gone.
 */
const SERVICES_CLS = "[&_article_img]:aspect-[2/1]";

/**
 * Client strip, in the all-caps voice. The shared marquee keeps text names on one line but gives each at least an
 * 8rem box, so short names ("RAVI FOODS") sat in wider boxes than long ones and the gaps between names were uneven:
 * names keep their natural width, so every gap is the track's 3rem. The strip is navy: in the shared card tone it was
 * a third, barely different slate between the slate About and Reviews bands.
 */
const BRANDS_CLS =
  "bg-t-bg [&_.t-marquee>li]:min-w-0 [&_.t-marquee_span]:uppercase [&_.t-marquee_span]:tracking-wide rtl:[&_.t-marquee_span]:normal-case";

/** Testimonials: centred wrapping rows (1 / 2 / 3 per row), so 5 reviews do not leave an empty third column. */
const REVIEWS_CLS =
  "[&_.grid]:flex [&_.grid]:flex-wrap [&_.grid]:justify-center [&_.grid>*]:w-full sm:[&_.grid>*]:w-[calc((100%-1.25rem)/2)] lg:[&_.grid>*]:w-[calc((100%-2.5rem)/3)]";

/**
 * One voice for the whole page: page and section headings (h1/h2) and every button are all-caps like the
 * header and hero (the about "Contact Us", CTA, form and inner-page buttons were title case). Urdu drops the
 * caps and letter-spacing, and gets more room between the small eyebrow and the tall Nastaliq heading, whose
 * ascenders touched the eyebrow ("ہم کیوں" over "ہم سے پرنٹ کیوں کروائیں").
 * The shared service-card "Featured" pill is the sky-blue accent, the only blue on a yellow-on-navy site (home and
 * /services): it takes the primary.
 */
const MAIN_CLS = cn(
  "[&_h1]:uppercase [&_h2]:uppercase [&_.t-btn]:uppercase [&_.t-btn]:tracking-wide",
  "rtl:[&_h1]:normal-case rtl:[&_h2]:normal-case rtl:[&_.t-btn]:normal-case rtl:[&_.t-btn]:tracking-normal rtl:[&_.t-eyebrow+h2]:mt-4",
  "[&_article_.bg-t-accent]:bg-t-primary [&_article_.bg-t-accent]:text-t-primary-fg",
);

/**
 * Stat values stay left-to-right so "5,000+" does not become "+5,000" in Urdu. They are yellow like every other
 * highlight: the shared dark band paints them in the sky-blue accent, the one blue element on the page.
 */
const STATS_CLS = "[&_dd]:[direction:ltr] [&_dd]:[unicode-bidi:isolate] [&_dd]:text-t-primary!";

function quoteLink(ctx: SiteContext): LinkData {
  const hero = ctx.sections.hero?.data as { primaryCta?: LinkData } | undefined;
  const label = t(hero?.primaryCta?.label, ctx.lang);
  return { label: label && hero?.primaryCta ? hero.primaryCta.label : ui.printQuote, href: "/quote" };
}

/* ---------- Layout: yellow rule + dark navy header ---------- */
function Layout({ ctx, children }: TemplateLayoutProps) {
  // Inner-page gradient PageHero: the shared breadcrumb now inherits the primary foreground (navy on yellow),
  // so the template no longer overrides its colours.
  return (
    <div className="flex min-h-screen flex-col bg-t-bg text-t-fg">
      <AnnouncementBar ctx={ctx} variant="primary" />
      <div className="h-1 w-full bg-t-primary" aria-hidden="true" />
      <SiteHeader ctx={ctx} variant="dark" cta={quoteLink(ctx)} className={HEADER_CLS} />
      <main id="main" className={cn("flex-1", MAIN_CLS)}>{children}</main>
      <SiteFooter ctx={ctx} variant="dark" className={FOOTER_CLS} />
      <WhatsAppFloat ctx={ctx} />
    </div>
  );
}

/* ---------- Hero: full-bleed wide banner, condensed caps headline, service chips ---------- */
function Hero({ ctx }: TemplatePageProps) {
  const h = section(ctx, heroSection);
  if (!h) return null;
  const lang = ctx.lang;
  const primary: LinkData = { label: t(h.primaryCta?.label, lang) ? h.primaryCta.label : ui.printQuote, href: h.primaryCta?.href || "/quote" };
  const badges = (h.badges ?? []).filter((b) => badgeLabel(b.text, lang).trim());
  return (
    <section className="relative isolate overflow-hidden bg-t-dark text-t-dark-fg">
      {h.image ? <Img src={h.image} alt="" priority className="absolute inset-0 -z-10 h-full w-full object-cover opacity-75" /> : null}
      {/* The banner photo was at 40% under an 80% navy wash, so the hero read as a flat dark block. Phones and
          tablets, where the copy spans the width, keep an even scrim; from lg the scrim is solid behind the copy and
          fades toward the far side, so the wide photo shows there. */}
      <div
        className="absolute inset-0 -z-10 bg-t-dark/75 lg:bg-transparent lg:bg-gradient-to-r lg:from-t-dark lg:from-35% lg:via-t-dark/80 lg:via-60% lg:to-t-dark/20 rtl:-scale-x-100"
        aria-hidden="true"
      />
      <div className="absolute inset-x-0 bottom-0 -z-10 h-1/3 bg-gradient-to-t from-t-dark/90 to-transparent" aria-hidden="true" />
      <Container className="flex min-h-[26rem] flex-col justify-end py-16 lg:min-h-[34rem] lg:py-24">
        <div className="t-fade-up max-w-4xl">
          {t(h.eyebrow, lang) ? (
            // narrower tracking on phones: at 0.25em the three-part eyebrow left "BRANDING" alone on a second line at 390
            <span className={cn("inline-flex items-center gap-2 border-s-4 border-t-primary ps-3 text-xs font-bold uppercase tracking-[0.12em] text-t-primary sm:tracking-[0.25em]", RTL_PLAIN, "rtl:text-sm")}>
              {t(h.eyebrow, lang)}
            </span>
          ) : null}
          <h1 className={cn("font-heading mt-5 text-4xl font-bold uppercase leading-[1.02] tracking-tight text-balance sm:text-5xl lg:text-7xl", RTL_PLAIN)}>{t(h.title, lang)}</h1>
          <p className="mt-5 max-w-2xl text-lg leading-8 text-t-dark-fg/75">{t(h.subtitle, lang)}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <CtaButton value={primary} ctx={ctx} className={cn("t-btn t-btn-primary uppercase tracking-wide", RTL_PLAIN)} icon={<ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />} />
            <CtaButton value={h.secondaryCta} ctx={ctx} className={cn("t-btn t-btn-outline uppercase tracking-wide text-t-primary", RTL_PLAIN)} />
          </div>
        </div>
      </Container>
      {badges.length ? (
        <div className="relative border-t border-t-border bg-t-muted/80">
          <Container>
            {/* chips wrap: as a hidden-scrollbar row, phones cut the third chip mid-word ("VEHIC") with no hint of more */}
            <ul className="flex flex-wrap gap-2 py-4">
              {badges.map((b, i) => (
                <li key={i} className={cn("inline-flex shrink-0 items-center gap-2 rounded-[var(--t-radius)] bg-t-primary/15 px-3 py-1.5 text-xs font-bold uppercase tracking-wide text-t-primary", RTL_PLAIN, "rtl:text-sm")}>
                  <span className="[&_svg]:size-3.5" aria-hidden="true">
                    <Icon name={b.icon} />
                  </span>
                  {/* isolated so a Latin run such as "24-hr" keeps its order in RTL */}
                  <bdi>{badgeLabel(b.text, lang)}</bdi>
                </li>
              ))}
            </ul>
          </Container>
        </div>
      ) : null}
    </section>
  );
}

/* ---------- Portfolio: wide landscape tiles ---------- */
async function WidePortfolio({ ctx }: TemplatePageProps) {
  const d = sectionData<GalleryHeadingData>(ctx, portfolioSection);
  if (!d) return null;
  // The whole section vanished when the portfolio album was empty (GalleryBlock renders nothing for an
  // empty album): fall back to the general album.
  const own = d.album || "portfolio";
  const album = (await getGallery(ctx.tenant.id, own, 1)).length ? own : "general";
  // Two columns: an odd photo count left one tile alone beside an empty half-row (5 photos on the demo), so the
  // home block shows an even number; the full set stays on /gallery.
  const count = (await getGallery(ctx.tenant.id, album, 6)).length;
  const take = count > 1 ? count - (count % 2) : count;
  // Wide 16:9 tiles, two per row (one on phones), instead of a masonry of mixed portrait/landscape ratios.
  // Navy band between the slate process strip and the slate "why us" band, so the bands alternate.
  return (
    <GalleryBlock
      ctx={ctx}
      id="portfolio"
      album={album}
      heading={d}
      variant="grid"
      columns={2}
      take={take}
      className="bg-t-bg [&_.grid>button]:aspect-[16/9] max-sm:[&_.grid]:grid-cols-1"
    />
  );
}

/* ---------- Quote strip under the contact block ---------- */
function QuoteStrip({ ctx }: TemplatePageProps) {
  return (
    <section className="border-t border-t-border bg-t-muted py-8">
      <Container className="flex flex-col items-center justify-center gap-4 text-center sm:flex-row sm:gap-6">
        <p className={cn("font-heading text-xl font-bold uppercase tracking-wide", RTL_PLAIN)}>{t(QUOTE_STRIP_TEXT, ctx.lang)}</p>
        <Link href="/quote" className={cn("t-btn t-btn-primary shrink-0 whitespace-nowrap uppercase tracking-wide", RTL_PLAIN)}>
          <Ruler className="size-4" aria-hidden="true" /> {t(quoteLink(ctx).label, ctx.lang)}
        </Link>
      </Container>
    </section>
  );
}

/**
 * CTA band, on the home page and (as the Cta slot) on the shared inner pages such as /services: a yellow button like
 * every other call to action. The stock banner used on inner pages had the lone sky-blue accent button.
 */
function PageCta({ ctx }: TemplatePageProps) {
  return <CtaBlock ctx={ctx} variant="card" className="bg-t-muted" buttonClassName="t-btn t-btn-primary" />;
}

/* ---------- Home ---------- */
function Home({ ctx }: TemplatePageProps) {
  const svc = sectionData<ServicesHeading>(ctx, servicesSection);
  return (
    <>
      <Hero ctx={ctx} />
      {renderOrdered(ctx, {
        services: () => <PrintServicesGrid ctx={ctx} columns={2} take={svc?.count ?? 8} heading={svc ?? undefined} showFeatures className={SERVICES_CLS} />,
        process: () => <HowItWorks ctx={ctx} variant="steps" className="bg-t-muted" />,
        portfolio: () => <WidePortfolio ctx={ctx} />,
        features: () => <FeaturesBlock ctx={ctx} variant="grid" columns={4} className="bg-t-muted" />,
        stats: () => <StatsBlock ctx={ctx} variant="cards" light className={STATS_CLS} />,
        about: () => <AboutBlock ctx={ctx} variant="image-left" className="bg-t-muted" />,
        brands: () => <BrandsMarquee ctx={ctx} className={BRANDS_CLS} />,
        testimonials: () => <TestimonialsBlock ctx={ctx} variant="grid" columns={3} className={cn("bg-t-muted", REVIEWS_CLS)} />,
        faq: () => <FaqBlock ctx={ctx} variant="two-column" />,
        cta: () => <PageCta ctx={ctx} />,
        contact: () => (
          <>
            {/* split layout: the shared map takes lg:h-full of the whole form column and ran past the section
                over the quote strip, so it gets a fixed height on desktop */}
            <ContactBlock
              ctx={ctx}
              layout="split"
              formKey="contact"
              subjectOptions={PRINT_SUBJECTS.map((o) => t(o, ctx.lang))}
              className="lg:[&_div:has(>iframe)]:h-72"
            />
            <QuoteStrip ctx={ctx} />
          </>
        ),
      })}
    </>
  );
}

export const components: TemplateComponents = { Layout, Home, Cta: PageCta };
