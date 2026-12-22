/**
 * realestate-03 "Plot Point" (#1603)
 * Earthy green & sand for plot dealers and investment advisors. Green header with a
 * WhatsApp button, map-style CSS-grid hero with an investment headline and society chips,
 * areas as society cards with "from Rs" notes, emphasised stats (ROI, plots sold) and a
 * transfer-process timeline. Grid motifs, data-forward, square-ish corners.
 */
import * as React from "react";
import { ArrowRight, LandPlot, MapPinned, TrendingUp } from "lucide-react";
import type { TemplateComponents, TemplateLayoutProps, TemplatePageProps } from "@/templates/types";
import { section } from "@/templates/types";
import { heroSection, statsSection } from "@/templates/shared/sections";
import { areasSection, featuredPropertiesSection, servicesSection } from "@/templates/shared/packs";
import { renderOrdered } from "@/templates/shared/render";
import { Container, CtaButton, Icon, Img, SectionHeading, SmartLink, WhatsAppFloat, badgeLabel } from "@/templates/ui";
import { t, ui, type LocalizedString } from "@/lib/i18n";
import { StatValue } from "@/modules/shared/ui/section-blocks";
import { cn } from "@/lib/utils";
import { gridSizes } from "@/lib/responsive-image";
import {
  AboutBlock,
  AnnouncementBar,
  ContactBlock,
  CtaBlock,
  FaqBlock,
  FeaturesBlock,
  ProcessBlock,
  ServicesBlock,
  SiteFooter,
  SiteHeader,
  TeamBlock,
  TestimonialsBlock,
  sectionData,
} from "@/modules/shared/ui";
import type { HeadingData, LinkData, StatsData } from "@/modules/shared/ui/section-types";
import { FeaturedProperties } from "@/modules/realestate/ui";
import { getServices, getTeam, getTestimonials } from "@/modules/shared/queries";

type FeaturedData = HeadingData & { count?: number; cta?: LinkData };
type AreasData = HeadingData & { items: { name: LocalizedString | string; image: string; href: string; note: LocalizedString }[] };
type ServicesHeading = HeadingData & { count?: number };

/** Hero chip label: the areas section titled "Browse by area" follows right below, so the chips get their own label. */
const chipsLabel: LocalizedString = { en: "Popular societies", ur: "مقبول سوسائٹیز" };

/** Map-style grid lines (theme border colour) used behind the hero and stats. */
const GRID_BG = "bg-[linear-gradient(to_right,var(--t-border)_1px,transparent_1px),linear-gradient(to_bottom,var(--t-border)_1px,transparent_1px)] bg-[size:2.5rem_2.5rem]";

/**
 * Hero photo width: from lg the 0.9fr column of `lg:grid-cols-[1.1fr_0.9fr]` (gap-12) minus the survey-frame padding
 * (p-3), one full-width column below lg (p-2.5 on phones). 502px once the container stops growing at 1280.
 */
const HERO_SIZES = "(min-width: 1280px) 502px, (min-width: 1024px) calc((100vw - 112px) * 0.45 - 24px), (min-width: 640px) calc(100vw - 72px), calc(100vw - 52px)";

/**
 * Society cards (bordered `.t-card`): from sm the `gap-5 sm:grid-cols-2 lg:grid-cols-4` cells (what
 * `gridSizes({ base: 1, sm: 2, lg: 4, gap: 20, inset: 2 })` gives); on phones a row card whose photo column is 38%
 * of the card's inner width.
 */
const SOCIETY_SIZES = "(min-width: 1280px) 287px, (min-width: 1024px) calc((100vw - 132px) / 4), (min-width: 640px) calc((100vw - 72px) / 2), calc((100vw - 34px) * 0.38)";

/** The society card opens the listing filtered to that society, not a details page. */
const viewProperties: LocalizedString = { en: "View properties", ur: "پراپرٹیز دیکھیں" };

/**
 * Green header. The unlayered `.t-btn*` rules in globals.css beat plain utilities, so the
 * amber CTA colours and the mobile `hidden` need `!`. The active nav link would otherwise be
 * `text-t-primary` on the primary-green bar (invisible), so it gets a darker pill instead (a white/15
 * pill lowered white-text contrast to 3.8:1; black/20 keeps it above 6:1).
 * The closed off-canvas drawer keeps its shadow-2xl, which bled in as a grey band on the
 * right edge of phones and tablets, so the shadow is only shown while the drawer is open.
 */
const HEADER_CLASS = cn(
  "bg-t-primary text-t-primary-fg",
  "[&_.t-btn-primary]:bg-t-accent! [&_.t-btn-primary]:text-t-accent-fg! [&>div>div>.t-btn]:whitespace-nowrap max-md:[&>div>div>.t-btn]:hidden!",
  "[&>div>nav_a[aria-current=page]]:bg-black/20 [&>div>nav_a[aria-current=page]]:text-t-primary-fg",
  "[&_#mobile-nav[aria-hidden=true]>div:last-child]:shadow-none",
);

/* ---------- Layout: green header + WhatsApp button ---------- */
function Layout({ ctx, children }: TemplateLayoutProps) {
  return (
    <div className="flex min-h-screen flex-col">
      <AnnouncementBar ctx={ctx} variant="accent" />
      <SiteHeader ctx={ctx} variant="dark" cta={{ label: ui.whatsapp, href: "whatsapp" }} className={HEADER_CLASS} />
      <main id="main" className="flex-1">{children}</main>
      <SiteFooter ctx={ctx} variant="dark" />
      <WhatsAppFloat ctx={ctx} />
    </div>
  );
}

/* ---------- Hero: map grid, investment headline, society chips ---------- */
function Hero({ ctx }: TemplatePageProps) {
  const h = section(ctx, heroSection);
  if (!h) return null;
  const lang = ctx.lang;
  const areas = sectionData<AreasData>(ctx, areasSection);
  return (
    <section className={cn("relative overflow-hidden bg-t-bg", GRID_BG)}>
      <div className="absolute inset-0 bg-gradient-to-b from-t-bg/40 via-transparent to-t-bg" aria-hidden="true" />
      <Container className="relative grid items-center gap-12 py-16 lg:grid-cols-[1.1fr_0.9fr] lg:py-24">
        <div className="t-fade-up">
          {t(h.eyebrow, lang) ? (
            <span className="inline-flex items-center gap-2 border border-t-primary/30 bg-t-bg px-3 py-1 text-xs font-bold uppercase tracking-[0.2em] text-t-primary rtl:tracking-normal">
              <MapPinned className="size-4" aria-hidden="true" /> {t(h.eyebrow, lang)}
            </span>
          ) : null}
          {/* Nastaliq runs much taller and wider than Sora: one step smaller in Urdu so the swashes stay inside the gutter
              (5xl only from xl: in the half-width column at 1024 it broke into four very tall lines).
              Balanced lines: the Urdu title left "کریں" alone on a third line at 390. */}
          <h1 className="font-heading mt-6 text-balance text-4xl font-bold leading-[1.08] tracking-tight text-t-fg sm:text-5xl lg:text-6xl rtl:mt-8 rtl:text-3xl rtl:leading-[1.7] rtl:sm:text-4xl rtl:xl:text-5xl">{t(h.title, lang)}</h1>
          {/* balanced too: the Urdu subtitle ended on a one-word line ("پراپرٹیز۔") at 1440, and text-pretty only
              moved a second word down (529px line + 96px line) */}
          <p className="mt-5 max-w-xl text-balance text-lg leading-8 text-t-muted-fg">{t(h.subtitle, lang)}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            {/* the two CTAs do not fit one row on phones; full width keeps the stacked pair the same size */}
            <CtaButton value={h.primaryCta} ctx={ctx} className="t-btn t-btn-primary max-sm:w-full" icon={<ArrowRight aria-hidden="true" className="size-4 rtl:rotate-180" />} />
            <CtaButton value={h.secondaryCta} ctx={ctx} className="t-btn t-btn-outline text-t-fg max-sm:w-full" />
          </div>
          {areas?.items?.length ? (
            <div className="mt-10">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-t-muted-fg rtl:tracking-normal">{t(chipsLabel, lang)}</p>
              <ul className="mt-3 flex flex-wrap gap-2">
                {areas.items.map((a, i) => (
                  <li key={i}>
                    <SmartLink href={a.href || "/properties"} ctx={ctx} className="inline-flex items-center gap-1.5 rounded-[var(--t-radius)] border border-t-border bg-t-card px-3 py-1.5 text-sm font-medium text-t-fg transition hover:border-t-primary hover:text-t-primary">
                      <LandPlot className="size-3.5 text-t-primary" aria-hidden="true" /> {t(a.name, lang)}
                    </SmartLink>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
        {/* The survey-frame line sits inside the column (padding) rather than at a negative inset, which pushed it past
            the container gutter at 320-1024. Below lg the photo is wider (16:10) so it does not fill a whole tablet screen. */}
        <div className="relative p-2.5 sm:p-3">
          <div className="absolute inset-0 border border-t-primary/20" aria-hidden="true" />
          {/* Responsive candidates: every phone and desktop loaded the 1600×2000 original (10x the 502×376 box at 1440).
              crop 4:3 = the lg box; below lg the 16:10 box trims the same centred band a little more (object-cover). */}
          <Img src={h.image} priority sizes={HERO_SIZES} crop={4 / 3} alt="" className="relative aspect-[16/10] w-full object-cover lg:aspect-[4/3]" fallback={<MapPinned aria-hidden="true" className="size-16 opacity-30" />} />
          {h.badges?.length ? (
            <ul className="relative -mt-6 ms-2 me-2 grid grid-cols-2 gap-2 sm:ms-4 sm:me-4">
              {h.badges.map((b, i) => (
                // an odd last badge spans both columns (three badges would otherwise leave an empty slot)
                <li key={i} className="flex items-center gap-2 bg-t-dark px-2.5 py-2.5 text-xs rtl:py-2 rtl:leading-[1.9] sm:px-3 font-semibold text-t-dark-fg shadow-lg last:odd:col-span-2">
                  <span className="text-[color-mix(in_srgb,var(--t-accent)_75%,white)] [&_svg]:size-4">
                    <Icon name={b.icon} />
                  </span>
                  {badgeLabel(b.text, lang)}
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      </Container>
    </section>
  );
}

/* ---------- Signature: societies as cards with "from Rs" notes ---------- */
function SocietyCards({ ctx }: TemplatePageProps) {
  const d = sectionData<AreasData>(ctx, areasSection);
  if (!d || !d.items?.length) return null;
  return (
    <section id="areas" className="py-16 sm:py-20">
      <Container>
        <SectionHeading eyebrow={d.eyebrow} title={d.title} subtitle={d.subtitle} align="left" lang={ctx.lang} />
        {/* Phones: row cards (photo column beside the name, note and action). Four full-width 3:2 tiles made this one
            section ~1,650px tall at 390 for four links. */}
        <ul className="grid gap-3 sm:grid-cols-2 sm:gap-5 lg:grid-cols-4">
          {d.items.map((a, i) => (
            <li key={i}>
              <SmartLink href={a.href || "/properties"} ctx={ctx} className="t-card group flex h-full overflow-hidden transition hover:-translate-y-0.5 hover:shadow-lg sm:flex-col">
                <div className={cn("relative w-[38%] shrink-0 sm:w-auto", !a.image && GRID_BG)}>
                  {/* width/height: the 3:2 intrinsic ratio before the file arrives (the phone box has no aspect class) */}
                  <Img src={a.image} alt="" sizes={SOCIETY_SIZES} crop={3 / 2} width={480} height={320} className="h-full min-h-32 w-full object-cover sm:aspect-[3/2] sm:h-auto sm:min-h-0" fallback={<LandPlot aria-hidden="true" className="size-10 text-t-primary/40" />} />
                  <span aria-hidden="true" className="absolute start-3 top-3 flex size-8 items-center justify-center bg-t-dark text-xs font-bold text-t-dark-fg">{String(i + 1).padStart(2, "0")}</span>
                </div>
                <div className="flex min-w-0 flex-1 flex-col p-4 sm:p-5">
                  <h3 className="font-heading text-lg font-bold text-t-fg group-hover:text-t-primary">{t(a.name, ctx.lang)}</h3>
                  {t(a.note, ctx.lang) ? (
                    // balanced: in the narrow phone row card the Urdu note left "سے" alone on a second line at 320
                    <p className="mt-2 inline-flex w-fit items-center gap-1.5 text-balance bg-t-accent/15 px-2 py-1 text-xs font-bold text-[color-mix(in_srgb,var(--t-accent)_65%,black)]">
                      <TrendingUp className="size-3.5" aria-hidden="true" /> {t(a.note, ctx.lang)}
                    </p>
                  ) : null}
                  <span className="mt-auto flex items-center gap-1 pt-3 text-sm font-semibold text-t-primary sm:pt-4">
                    {t(viewProperties, ctx.lang)} <ArrowRight aria-hidden="true" className="size-4 transition group-hover:translate-x-1 rtl:rotate-180 rtl:group-hover:-translate-x-1" />
                  </span>
                </div>
              </SmartLink>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}

/* ---------- Signature: emphasised stats on dark green with grid motif ---------- */
function BigStats({ ctx }: TemplatePageProps) {
  const d = sectionData<StatsData>(ctx, statsSection);
  if (!d || !d.items?.length) return null;
  return (
    <section id="stats" className="relative overflow-hidden bg-t-dark py-16 text-t-dark-fg sm:py-20">
      <div className="absolute inset-0 opacity-15 [background-image:linear-gradient(to_right,var(--t-dark-fg)_1px,transparent_1px),linear-gradient(to_bottom,var(--t-dark-fg)_1px,transparent_1px)] [background-size:2.5rem_2.5rem]" aria-hidden="true" />
      <Container className="relative">
        <dl className={cn("grid gap-px bg-t-dark-fg/10", d.items.length >= 4 ? "grid-cols-2 lg:grid-cols-4" : "grid-cols-2 sm:grid-cols-3")}>
          {d.items.map((it, i) => (
            // dt must precede dd inside a dl group; flex-col-reverse keeps the number on top.
            // justify-end = top in a reversed column, so numbers line up even when a label wraps to two lines.
            // An odd last tile spans the row so the grid never ends with a half-empty row.
            <div key={i} className={cn("flex flex-col-reverse justify-end bg-t-dark p-6 sm:p-8", d.items.length >= 4 ? "max-lg:last:odd:col-span-2" : "max-sm:last:odd:col-span-2")}>
              <dt className="mt-2 text-sm font-medium uppercase tracking-wider text-t-dark-fg/70 rtl:tracking-normal">{t(it.label, ctx.lang)}</dt>
              {/* amber lifted 25% toward white: plain accent on the dark green was 2.8:1 (large text needs 3:1) */}
              <dd className="font-heading text-4xl font-bold tracking-tight text-[color-mix(in_srgb,var(--t-accent)_75%,white)] sm:text-5xl">
                {/* "1,500+" / "20 yrs" would flip to "+1,500" / "yrs 20" in RTL */}
                <StatValue value={it.value} lang={ctx.lang} className="inline-block" />
              </dd>
            </div>
          ))}
        </dl>
      </Container>
    </section>
  );
}

/* ---------- Agents: three agents stay on one row from sm up (no 2 + orphan on tablets) ---------- */
async function Agents({ ctx }: TemplatePageProps) {
  const found = (await getTeam(ctx.tenant.id, 8)).length;
  // whole rows only: 5 → 4 across, 7 → 6 in rows of 3 (the full list stays on /team)
  const n = found === 5 ? 4 : found === 7 ? 6 : found;
  const columns = n <= 2 ? 2 : n % 4 === 0 ? 4 : 3;
  // photo `sizes` for the grid actually drawn (gap-6, bordered cards): three agents sit in one row from sm
  const g = { base: 1, gap: 24, gapSm: 24, inset: 2 };
  const cardSizes =
    n === 3 ? gridSizes({ ...g, sm: 3 }) : columns === 2 ? gridSizes({ ...g, sm: 2 }) : gridSizes({ ...g, sm: 2, lg: columns });
  return <TeamBlock ctx={ctx} variant="card" columns={columns} take={n} showSpecialties cardSizes={cardSizes} className={cn(n === 3 && "sm:[&_.grid]:grid-cols-3")} />;
}

/* ---------- Services: whole rows only (4 services in a 3-column grid left a lone card) ---------- */
async function Services({ ctx, heading }: TemplatePageProps & { heading: ServicesHeading }) {
  const n = (await getServices(ctx.tenant.id, { take: heading.count ?? 6 })).length;
  if (!n) return null;
  // 4 or 8 → 4 across (2 x 2 on tablets), 2 → two wide cards, otherwise rows of 3; a remainder of 1 or 2 is
  // left off the home page (the full list stays on /services)
  const columns = n % 4 === 0 ? 4 : n === 2 ? 2 : 3;
  const take = columns === 3 && n > 3 ? n - (n % 3) : n;
  return <ServicesBlock ctx={ctx} variant="icon" columns={columns} take={take} heading={heading} className="bg-t-muted" />;
}

/* ---------- Reviews: pick a count that fills every row (5 in a 3-column grid left an empty slot) ---------- */
async function Reviews({ ctx }: TemplatePageProps) {
  const n = (await getTestimonials(ctx.tenant.id, 12)).length;
  if (n >= 6) return <TestimonialsBlock ctx={ctx} variant="grid" columns={3} take={n - (n % 6)} className="bg-t-muted" />;
  if (n === 3) return <TestimonialsBlock ctx={ctx} variant="grid" columns={3} take={3} className="bg-t-muted sm:[&_.grid]:grid-cols-3" />;
  // 1, 2, 4 or 5 reviews: a 2-column grid of up to four cards
  return <TestimonialsBlock ctx={ctx} variant="grid" columns={2} take={Math.min(n, 4)} className="bg-t-muted" />;
}

/* ---------- Home ---------- */
const contactSubjects: LocalizedString[] = [
  { en: "Plot", ur: "پلاٹ" },
  { en: "File", ur: "فائل" },
  { en: "Investment advice", ur: "سرمایہ کاری کا مشورہ" },
  { en: "Sell my plot", ur: "اپنا پلاٹ بیچیں" },
  { en: "Other", ur: "دیگر" },
];

function Home({ ctx }: TemplatePageProps) {
  const featured = sectionData<FeaturedData>(ctx, featuredPropertiesSection);
  const services = sectionData<ServicesHeading>(ctx, servicesSection);
  return (
    <>
      <Hero ctx={ctx} />
      {renderOrdered(ctx, {
        featuredProperties: () => (featured ? <FeaturedProperties ctx={ctx} take={featured.count ?? 6} eyebrow={t(featured.eyebrow, ctx.lang)} title={featured.title} subtitle={featured.subtitle} className="bg-t-muted" /> : null),
        areas: () => <SocietyCards ctx={ctx} />,
        services: () => (services ? <Services ctx={ctx} heading={services} /> : null),
        // a checklist rather than cards: four short reasons in a 2-column card grid left each ~600px card mostly empty
        // at 1440, and a second row of icon cards right after the services cards read as the same section twice
        features: () => <FeaturesBlock ctx={ctx} variant="list" />,
        stats: () => <BigStats ctx={ctx} />,
        process: () => <ProcessBlock ctx={ctx} variant="timeline" />,
        about: () => <AboutBlock ctx={ctx} variant="split" className="bg-t-muted" />,
        team: () => <Agents ctx={ctx} />,
        testimonials: () => <Reviews ctx={ctx} />,
        faq: () => <FaqBlock ctx={ctx} variant="two-column" />,
        cta: () => <CtaBlock ctx={ctx} variant="split" />,
        contact: () => <ContactBlock ctx={ctx} layout="split" formKey="contact" subjectOptions={contactSubjects.map((o) => t(o, ctx.lang))} className="bg-t-muted" />,
      })}
    </>
  );
}

export const components: TemplateComponents = { Layout, Home };
