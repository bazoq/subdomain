/**
 * printing-01 "PrintPress" (#201)
 * CMYK bold, services-first digital & offset printer: white page, a four-band registration
 * colour bar above the header and below the content, a magenta "Get a quote" button in the
 * header, split hero with a print-sample collage, services grid with "From Rs" tags,
 * masonry portfolio and a full-width magenta quote band.
 */
import * as React from "react";
import Link from "next/link";
import { ArrowRight, Printer, Upload } from "lucide-react";
import type { SiteContext, TemplateComponents, TemplateLayoutProps, TemplatePageProps } from "@/templates/types";
import { section } from "@/templates/types";
import { ctaSection, heroSection } from "@/templates/shared/sections";
import { portfolioSection, servicesSection } from "@/templates/shared/packs";
import { renderOrdered } from "@/templates/shared/render";
import { Container, CtaButton, Icon, Img, WhatsAppFloat, badgeLabel } from "@/templates/ui";
import { ls, t, ui } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import {
  AboutBlock,
  AnnouncementBar,
  BrandsMarquee,
  ContactBlock,
  FaqBlock,
  FeaturesBlock,
  GalleryBlock,
  SiteFooter,
  SiteHeader,
  StatsBlock,
  TestimonialsBlock,
  sectionData,
} from "@/modules/shared/ui";
import type { CtaData, GalleryHeadingData, HeadingData, LinkData } from "@/modules/shared/ui/section-types";
import { HowItWorks, PrintServicesGrid } from "@/modules/printing/ui";
import { getGallery, getServices, getTestimonials } from "@/modules/shared/queries";

type ServicesHeading = HeadingData & { count?: number };

const PRINT_SUBJECTS = [
  ls("Business cards", "بزنس کارڈز"),
  ls("Flyers & brochures", "فلائرز اور بروشرز"),
  ls("Banners & flex", "بینرز اور فلیکس"),
  ls("Packaging", "پیکیجنگ"),
  ls("Wedding cards", "شادی کارڈز"),
  ls("Stickers & labels", "اسٹیکرز اور لیبلز"),
  ls("Other", "دیگر"),
];
const ALL_SERVICES = ls("All services", "تمام خدمات");

/** Quote button label: the tenant's own hero button text, falling back to the shared printing string ("کوٹ حاصل کریں"). */
function quoteLink(ctx: SiteContext): LinkData {
  const hero = ctx.sections.hero?.data as { primaryCta?: LinkData } | undefined;
  const label = t(hero?.primaryCta?.label, ctx.lang);
  return { label: label && hero?.primaryCta ? hero.primaryCta.label : ui.printQuote, href: "/quote" };
}

/**
 * Signature: CMYK registration bar (theme tokens stand in for C / M / Y / K).
 * `onDark`: the bar sits on the dark footer, where the dark "K" band would vanish, so it uses a mid grey.
 */
function ColourBar({ className, onDark }: { className?: string; onDark?: boolean }) {
  return (
    <div className={cn("flex h-1.5 w-full", className)} aria-hidden="true">
      <span className="flex-1 bg-t-primary" />
      <span className="flex-1 bg-t-accent" />
      <span className="flex-1 bg-t-primary/40" />
      <span className={cn("flex-1", onDark ? "bg-t-muted-fg" : "bg-t-secondary")} />
    </div>
  );
}

/* ---------- Layout: colour bar + white header with a magenta quote button ---------- */
function Layout({ ctx, children }: TemplateLayoutProps) {
  const q = quoteLink(ctx);
  const qLabel = t(q.label, ctx.lang);
  // data-quote-cta: the shared service-detail "Get a quote" button follows this template's magenta quote CTA
  return (
    <div className="flex min-h-screen flex-col" data-quote-cta="accent">
      <AnnouncementBar ctx={ctx} variant="dark" />
      <ColourBar />
      <SiteHeader
        ctx={ctx}
        variant="light"
        cta={null}
        // Opaque bar (the shared light header keeps its blur on a pseudo-element, so the drawer is not clipped).
        // The quote button sits beside the desktop nav at every width (icon-only on phones), so the nav's own
        // "Get a quote" item is dropped there, as on printing-02/03; the phone drawer keeps it.
        className="bg-t-bg [&>div>a>span]:tracking-tight [&>div>nav>a[href='/quote']]:hidden"
        rightSlot={
          <Link href={q.href} aria-label={qLabel} className="t-btn t-btn-accent shrink-0 whitespace-nowrap px-3 py-2 text-sm sm:px-4">
            <Upload className="size-4" aria-hidden="true" />
            {/* phones: icon only, so the brand name is not truncated and the label does not wrap */}
            <span className="hidden sm:inline">{qLabel}</span>
          </Link>
        }
      />
      {/* the shared ServiceCard now gives its clamped Urdu summaries Nastaliq leading itself */}
      <main id="main" className="flex-1">
        {children}
      </main>
      <ColourBar onDark />
      <SiteFooter ctx={ctx} variant="dark" />
      <WhatsAppFloat ctx={ctx} />
    </div>
  );
}

/* ---------- Hero: split, print-sample collage, upload CTA ---------- */
function Hero({ ctx }: TemplatePageProps) {
  const h = section(ctx, heroSection);
  if (!h) return null;
  const lang = ctx.lang;
  const primary: LinkData = { label: t(h.primaryCta?.label, lang) ? h.primaryCta.label : ui.printQuote, href: h.primaryCta?.href || "/quote" };
  const tiles = (h.slides ?? []).filter(Boolean).slice(0, 4);
  return (
    <section className="relative overflow-hidden bg-t-bg">
      <Container className="grid items-center gap-12 py-16 lg:grid-cols-[1.05fr_0.95fr] lg:py-24">
        <div className="t-fade-up">
          {t(h.eyebrow, lang) ? (
            <span className="inline-flex items-center gap-2 rounded-[var(--t-radius)] bg-t-primary/10 px-3 py-1.5 text-xs font-bold uppercase tracking-[0.2em] text-t-primary rtl:text-sm rtl:tracking-normal">
              <Printer className="size-4" aria-hidden="true" /> {t(h.eyebrow, lang)}
            </span>
          ) : null}
          <h1 className="font-heading mt-5 text-balance text-4xl font-extrabold leading-[1.05] tracking-tight text-t-fg sm:text-5xl lg:text-6xl">{t(h.title, lang)}</h1>
          <p className="mt-5 max-w-xl text-lg leading-8 text-t-muted-fg">{t(h.subtitle, lang)}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <CtaButton value={primary} ctx={ctx} className="t-btn t-btn-accent" icon={<ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />} />
            <CtaButton value={h.secondaryCta} ctx={ctx} className="t-btn t-btn-outline text-t-primary" />
          </div>
          {h.badges?.some((b) => badgeLabel(b.text, lang).trim()) ? (
            <ul className="mt-9 flex flex-wrap gap-2.5">
              {h.badges.filter((b) => badgeLabel(b.text, lang).trim()).map((b, i) => (
                <li
                  key={i}
                  className={cn(
                    // wide tracking is Latin-only: letter-spaced Urdu breaks its joined script
                    "inline-flex items-center gap-2 rounded-[var(--t-radius)] border-2 px-3 py-1.5 text-xs font-bold uppercase tracking-wide rtl:text-sm rtl:tracking-normal",
                    i % 2 ? "border-t-accent text-t-accent" : "border-t-primary text-t-primary",
                  )}
                >
                  <span className="[&_svg]:size-4" aria-hidden="true">
                    <Icon name={b.icon} />
                  </span>
                  {/* isolated so a Latin run such as "24-hr" keeps its order in RTL */}
                  <bdi>{badgeLabel(b.text, lang)}</bdi>
                </li>
              ))}
            </ul>
          ) : null}
        </div>

        {/* print-sample collage: capped below lg, where it stacks under the copy (full width it ran ~900px tall at 768) */}
        <div className="relative mx-auto w-full max-w-xl lg:max-w-none">
          <span className="absolute -start-3 -top-3 size-16 bg-t-primary/20" aria-hidden="true" />
          <span className="absolute -bottom-3 -end-3 size-16 bg-t-accent/20" aria-hidden="true" />
          {tiles.length >= 2 ? (
            <div className="relative grid grid-cols-2 gap-3">
              {tiles.map((src, i) => (
                <Img
                  key={i}
                  src={src}
                  alt=""
                  priority={i === 0}
                  className={cn(
                    "w-full rounded-[var(--t-radius)] bg-t-muted object-cover shadow-md",
                    tiles.length === 3
                      ? // 3 samples: one tall tile beside two squares, so the 2x2 grid has no hole
                        i === 0
                        ? "row-span-2 h-full min-h-0"
                        : "aspect-square"
                      : tiles.length === 2 || i === 0 || i === 3
                        ? "aspect-[4/5]"
                        : "aspect-square",
                  )}
                  fallback={<Printer className="size-8 opacity-30" />}
                />
              ))}
            </div>
          ) : (
            <Img src={h.image} alt="" priority className="relative aspect-[4/3] w-full rounded-[var(--t-radius)] bg-t-muted object-cover shadow-lg" fallback={<Printer className="size-16 opacity-25" />} />
          )}
        </div>
      </Container>
      <ColourBar className="h-1" />
    </section>
  );
}

/* ---------- Services: whole rows only, plus a link to the full list ---------- */
async function ServicesGrid({ ctx, heading }: { ctx: SiteContext; heading?: ServicesHeading }) {
  const total = (await getServices(ctx.tenant.id)).length;
  const wanted = Math.min(heading?.count ?? 8, total);
  // 3-column grid: round down to whole rows so the last row has no orphan cards
  const take = wanted > 3 ? wanted - (wanted % 3) : wanted;
  return (
    <div className="bg-t-muted">
      <PrintServicesGrid ctx={ctx} columns={3} take={take} heading={heading} className="bg-t-muted" />
      {total > take ? (
        <div className="-mt-6 flex justify-center pb-16 sm:-mt-8 sm:pb-20">
          <Link href="/services" className="t-btn t-btn-outline text-t-primary">
            {t(ALL_SERVICES, ctx.lang)} <ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />
          </Link>
        </div>
      ) : null}
    </div>
  );
}

/* ---------- Portfolio: masonry of gallery album ---------- */
async function PortfolioMasonry({ ctx }: TemplatePageProps) {
  const d = sectionData<GalleryHeadingData>(ctx, portfolioSection);
  if (!d) return null;
  // The signature masonry must not vanish while the tenant has not filled the portfolio album yet:
  // fall back to the general gallery album.
  const own = d.album || "portfolio";
  const ownCount = (await getGallery(ctx.tenant.id, own, 12)).length;
  const album = ownCount ? own : "general";
  const count = ownCount || (await getGallery(ctx.tenant.id, album, 12)).length;
  // 3 masonry columns: whole rows only, so one column does not run a full tile longer than the others
  const take = count > 3 ? count - (count % 3) : count;
  return <GalleryBlock ctx={ctx} id="portfolio" album={album} heading={d} variant="masonry" columns={3} take={take || 12} className="border-t border-t-border" />;
}

/* ---------- Reviews: grid without an orphan last row ---------- */
async function Reviews({ ctx }: TemplatePageProps) {
  const n = (await getTestimonials(ctx.tenant.id)).length;
  // 3 columns when the count fills whole rows, 2 columns for 4, otherwise round down to whole rows of 3
  // (5 reviews in 3 columns left a lone row of 2 next to an empty slot).
  const columns = n === 4 ? 2 : 3;
  const take = n % 3 === 0 || n < 3 || n === 4 ? n : n - (n % 3);
  // the shared 3-column grid is 2 columns from sm to lg, which again leaves a lone card on tablets: go 3-up at md
  return (
    <TestimonialsBlock
      ctx={ctx}
      variant="grid"
      columns={columns}
      take={take || 12}
      className={cn("bg-t-muted", columns === 3 && "md:[&_.grid]:grid-cols-3")}
    />
  );
}

/* ---------- Signature CTA: magenta quote band ---------- */
/** The quote band's data, or null when the band does not render (section off, or neither title nor text). */
function quoteBandData(ctx: SiteContext): CtaData | null {
  const d = sectionData<CtaData>(ctx, ctaSection);
  return d && (t(d.title, ctx.lang) || t(d.text, ctx.lang)) ? d : null;
}

function QuoteBand({ ctx }: TemplatePageProps) {
  const d = quoteBandData(ctx);
  if (!d) return null;
  const title = t(d.title, ctx.lang);
  const text = t(d.text, ctx.lang);
  return (
    <section id="cta" className="bg-t-accent text-t-accent-fg">
      <Container className="flex flex-col items-center gap-5 py-14 text-center sm:py-16">
        <span className="flex size-12 items-center justify-center rounded-full bg-t-accent-fg/20" aria-hidden="true">
          <Upload className="size-6" />
        </span>
        {title ? <h2 className="font-heading text-balance text-3xl font-extrabold tracking-tight sm:text-4xl">{title}</h2> : null}
        {/* full-strength white: at 90% opacity the copy fell below AA contrast on the magenta band */}
        {text ? <p className="max-w-2xl text-balance text-lg leading-relaxed rtl:leading-[2]">{text}</p> : null}
        <CtaButton value={d.cta} ctx={ctx} className="t-btn bg-t-secondary text-t-dark-fg" icon={<ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />} />
      </Container>
    </section>
  );
}

/** Small strip under the contact section pointing at the quote page (only when the quote band is off). */
function QuoteStrip({ ctx }: TemplatePageProps) {
  const q = quoteLink(ctx);
  return (
    <section className="border-t border-t-border bg-t-muted py-6">
      <Container className="flex justify-center">
        <Link href={q.href} className="t-btn t-btn-accent">
          <Upload className="size-4" aria-hidden="true" /> {t(q.label, ctx.lang)}
        </Link>
      </Container>
    </section>
  );
}

/* ---------- Home ---------- */
function Home({ ctx }: TemplatePageProps) {
  const svc = sectionData<ServicesHeading>(ctx, servicesSection);
  return (
    <>
      <Hero ctx={ctx} />
      {renderOrdered(ctx, {
        services: () => <ServicesGrid ctx={ctx} heading={svc ?? undefined} />,
        process: () => <HowItWorks ctx={ctx} variant="steps" />,
        portfolio: () => <PortfolioMasonry ctx={ctx} />,
        features: () => <FeaturesBlock ctx={ctx} variant="grid" columns={4} className="bg-t-muted" />,
        stats: () => (
          <StatsBlock
            ctx={ctx}
            variant="cards"
            light
            // The unlayered .t-card background beats the block's bg-white/5, which left white labels on white
            // cards. Values are isolated LTR so "24 hr" / "5,000+" keep their order in Urdu, and use a lifted
            // magenta: the accent itself is tuned for white text on it and reads dim on the near-black band.
            className="[&_.t-card]:!border-white/10 [&_.t-card]:!bg-white/5 [&_dd]:[direction:ltr] [&_dd]:[unicode-bidi:isolate] [&_dd]:!text-[color-mix(in_srgb,var(--t-accent)_70%,white)]"
          />
        ),
        about: () => <AboutBlock ctx={ctx} variant="split" />,
        brands: () => <BrandsMarquee ctx={ctx} />,
        testimonials: () => <Reviews ctx={ctx} />,
        faq: () => <FaqBlock ctx={ctx} variant="two-column" />,
        cta: () => <QuoteBand ctx={ctx} />,
        contact: () => (
          <>
            <ContactBlock
              ctx={ctx}
              layout="split"
              formKey="contact"
              subjectOptions={PRINT_SUBJECTS.map((s) => t(s, ctx.lang))}
              // Weekly hours stay in the info column: the footer only shows today's line, and without the table
              // the column ended ~400px above the form and map at lg. (The map height is set by the shared split layout.)
              className="bg-t-muted"
            />
            {/* With the magenta band on the page, a second "Get a quote" strip one screen below it (next to the
                header button and the footer link) repeated the same call to action; it is the fallback path only. */}
            {quoteBandData(ctx) ? null : <QuoteStrip ctx={ctx} />}
          </>
        ),
      })}
    </>
  );
}

export const components: TemplateComponents = { Layout, Home };
