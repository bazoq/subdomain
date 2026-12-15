/**
 * recruiting-08 "Crew Connect" (#708)
 * Hospitality & cruise staffing, coral: white header with rounded nav and an "Apply" pill,
 * photo-collage hero with search bar, industries as photo tiles, coral stat tiles.
 * Rounded, lively, photo-rich.
 */
import * as React from "react";
import { ArrowRight, Ship, Sparkles } from "lucide-react";
import type { TemplateComponents, TemplateLayoutProps, TemplatePageProps } from "@/templates/types";
import { section } from "@/templates/types";
import { heroSection, statsSection } from "@/templates/shared/sections";
import { employersCtaSection, featuredJobsSection, industriesSection } from "@/templates/shared/packs";
import { renderOrdered } from "@/templates/shared/render";
import { badgeLabel, Container, CtaButton, Icon, Img, SectionHeading, SmartLink, WhatsAppFloat } from "@/templates/ui";
import { t } from "@/lib/i18n";
import { StatValue, sectionData } from "@/modules/shared/ui/section-blocks";
import type { StatsData } from "@/modules/shared/ui/section-types";
import { cn } from "@/lib/utils";
import {
  AboutBlock,
  AnnouncementBar,
  ContactBlock,
  CtaBlock,
  FaqBlock,
  ProcessBlock,
  ServicesBlock,
  SiteFooter,
  SiteHeader,
  TeamBlock,
  TestimonialsBlock,
} from "@/modules/shared/ui";
import { FeaturedJobs, JobSearchBar } from "@/modules/recruiting/ui";

const round = "[&_.t-card]:rounded-3xl [&_.t-btn]:rounded-full [&_img]:rounded-3xl";

/* Header: opaque. The desktop "Apply" pill leaked onto phones (the unlayered .t-btn
   beats `hidden md:inline-flex`); the drawer keeps its own full-width CTA. Nav links and the pill never wrap. */
const HEADER_CLS =
  "bg-t-bg [&_nav_a]:rounded-full [&_nav_a]:whitespace-nowrap [&_.t-btn]:rounded-full [&_.t-btn]:shrink-0 [&_.t-btn]:whitespace-nowrap max-md:[&_.t-btn.hidden]:hidden! [&_.font-heading]:text-t-primary";
/* A Latin brand name keeps the Outfit heading font in Urdu mode: the RTL rule switches .font-heading to
   Nastaliq, which has no Latin glyphs, so "Crew Connect" fell back to a generic serif (header, drawer, footer). */
const LATIN_BRAND_CLS = "rtl:[&_.font-heading]:[font-family:var(--t-font-heading)]!";
const LATIN_FOOTER_BRAND_CLS = "rtl:[&_a>span.font-heading]:[font-family:var(--t-font-heading)]!";

/* Small coral text (active nav link, job-card "Apply now", service prices and "View details", team roles, process
   step labels) comes from shared modules as raw `text-t-primary`: it uses the AA ink instead, which turns back into
   the raw coral on dark and brand bands. The coral (#d73753) is AA on white, but on the blush muted surface it is
   4.2:1 (hero eyebrow, section eyebrows, job-card links, outline buttons): muted surfaces get an 8% deeper ink
   (about 4.8:1), for text and for outline buttons ("Browse all jobs"). */
const INK_CLS =
  "[&_.text-t-primary]:text-t-primary-ink [&_.bg-t-muted]:[--t-ink:color-mix(in_srgb,var(--t-primary-ink),#000_8%)] [&_.bg-t-muted]:[--t-outline:color-mix(in_srgb,var(--t-primary-ink),#000_8%)]";

/* Team (circle portraits): 3 members in the 4-column grid left an empty column on desktop and an orphan on
   phones. Members now wrap in centred rows (4 per row on desktop, 2 on phones). */
const TEAM_CLS =
  "[&>div>.grid]:flex [&>div>.grid]:flex-wrap [&>div>.grid]:justify-center [&>div>.grid>*]:w-[calc(50%-0.75rem)] md:[&>div>.grid>*]:w-[calc((100%-3rem)/3)] lg:[&>div>.grid>*]:w-[calc((100%-4.5rem)/4)]";

/* Services (image cards): 3 services in the 2-column tablet grid left a lone card pushed to the start.
   Cards now wrap in centred rows (1 / 2 / 3 per row), so any service count ends in a centred last row.
   The card clips its own photo (overflow-hidden), so the section-wide `[&_img]:rounded-3xl` is undone there:
   it rounded the photo's bottom corners above the card text, unlike the same cards on /services. */
const SERVICES_CLS =
  "[&>div>.grid]:flex [&>div>.grid]:flex-wrap [&>div>.grid]:justify-center [&>div>.grid>*]:w-full sm:[&>div>.grid>*]:w-[calc((100%-1.5rem)/2)] lg:[&>div>.grid>*]:w-[calc((100%-3rem)/3)] [&_.t-card_img]:rounded-none";

/* Inner pages (jobs, job detail, services, employers, contact) render shared cards at the default t-card radius,
   while the home page uses rounded-3xl: every page now gets the same soft "rounded, lively" card shape.
   Section headings wrap in balanced lines: the Urdu job page's "اس نوکری کے لیے درخواست دیں" left "دیں" alone on
   line 2 of the apply card at 390. */
const MAIN_CLS = "[&_.t-card]:rounded-3xl [&_h2]:text-balance";

/** All hero photos (main image + slides) — reused as tile backgrounds for a photo-rich feel. */
function heroPhotos(ctx: TemplatePageProps["ctx"]): string[] {
  const h = section(ctx, heroSection);
  return [h?.image, ...(h?.slides ?? [])].filter((s): s is string => Boolean(s));
}

/* ---------- Layout ---------- */
function Layout({ ctx, children }: TemplateLayoutProps) {
  const latinBrand = !/[؀-ۿ]/.test(ctx.tenant.name);
  return (
    <div className={cn("flex min-h-screen flex-col overflow-x-clip", INK_CLS)}>
      <AnnouncementBar ctx={ctx} variant="primary" />
      <SiteHeader ctx={ctx} variant="light" className={cn(HEADER_CLS, latinBrand && LATIN_BRAND_CLS)} cta={{ label: { en: "Apply", ur: "درخواست دیں" }, href: "/jobs" }} />
      <main id="main" className={cn("flex-1", MAIN_CLS)}>{children}</main>
      <SiteFooter ctx={ctx} variant="dark" className={cn("rounded-t-[3rem]", latinBrand && LATIN_FOOTER_BRAND_CLS)} />
      <WhatsAppFloat ctx={ctx} />
    </div>
  );
}

/* ---------- Hero: photo collage + search ---------- */
function Hero({ ctx }: TemplatePageProps) {
  const h = section(ctx, heroSection);
  if (!h) return null;
  const lang = ctx.lang;
  const photos = heroPhotos(ctx);
  // skip badges emptied in the editor ({ en: "" } is truthy) so no lone icon renders
  const badges = (h.badges ?? []).filter((b) => badgeLabel(b.text, lang));
  // The collage is above the fold on desktop: no lazy loading, and the first (largest) photo is the LCP candidate.
  const cell = (i: number, cls: string) => (
    <Img
      key={i}
      src={photos[i] ?? ""}
      alt=""
      priority={i === 0}
      loading="eager"
      className={cn("h-full w-full rounded-3xl object-cover", cls)}
      fallback={<Ship className="size-10 opacity-30" aria-hidden="true" />}
    />
  );
  return (
    <section className="overflow-hidden bg-t-bg">
      <Container className="grid items-center gap-12 py-14 lg:grid-cols-2 lg:py-24">
        <div className="t-fade-up">
          {t(h.eyebrow, lang) ? (
            <span className="inline-flex items-center gap-2 rounded-full bg-t-muted px-4 py-1.5 text-sm font-bold text-t-primary-ink">
              <Sparkles className="size-4" aria-hidden="true" /> {t(h.eyebrow, lang)}
            </span>
          ) : null}
          {/* Nastaliq needs a much taller line box than Outfit: at 1.5 the sloping words of line 1 ran into line 2
              and the tall ascenders touched the eyebrow pill (390 and 1440). Nastaliq also sets far larger than
              Outfit at the same size: at 60px (lg) the tail of "خلیج" reached into line 2, so Urdu stays at 48px.
              Negative tracking squeezes the joined Nastaliq letters, so Urdu uses normal tracking. Balanced lines:
              the EN title left "at sea" alone on line 3 at 1440. */}
          <h1 className="font-heading mt-5 text-balance text-4xl rtl:mt-8 font-bold leading-[1.08] tracking-tight rtl:leading-[1.95] rtl:tracking-normal sm:text-5xl lg:text-6xl rtl:lg:text-5xl">{t(h.title, lang)}</h1>
          <p className="mt-5 max-w-xl text-lg leading-8 text-t-muted-fg rtl:leading-10">{t(h.subtitle, lang)}</p>
          {/* The pill wrapper only suits the one-row bar (sm+): on phones the fields stack, and a rounded-full box
              around three stacked rows bulged into an oval. The location field is narrower on the one-row bar so
              the keyword placeholder is not cut off ("Job title, company or ke"). */}
          <JobSearchBar
            ctx={ctx}
            className="mt-8 rounded-[1.75rem]! sm:rounded-full! sm:[&>label:nth-of-type(2)]:w-40 sm:[&>label:nth-of-type(2)]:flex-none [&_.t-btn]:rounded-full [&_.t-input]:rounded-full"
          />
          {/* Phones: the two pills (158px + 190px) did not fit one 358px row and wrapped at uneven widths;
              they now stack full-width like the "Find Jobs" button above. */}
          <div className="mt-6 flex flex-wrap gap-3 max-sm:[&>*]:w-full max-sm:[&>*]:justify-center">
            <CtaButton value={h.primaryCta} ctx={ctx} className="t-btn t-btn-primary rounded-full" icon={<ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />} />
            <CtaButton value={h.secondaryCta} ctx={ctx} className="t-btn t-btn-outline rounded-full text-t-accent" />
          </div>
          {badges.length ? (
            <ul className="mt-8 flex flex-wrap gap-2">
              {badges.map((b, i) => (
                <li key={i} className="flex items-center gap-2 rounded-full border border-t-border px-3 py-1.5 text-sm font-medium [&_svg]:size-4 [&_svg]:text-t-primary">
                  {/* <bdi>: "10,000+ placed" read "placed +10,000" inside the Urdu (RTL) line */}
                  <Icon name={b.icon} /> <bdi>{badgeLabel(b.text, lang)}</bdi>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
        <div className="grid h-[28rem] grid-cols-2 grid-rows-3 gap-3 lg:h-[34rem]">
          {cell(0, "row-span-2 rotate-[-1.5deg]")}
          {cell(1, "rotate-[1.5deg]")}
          {cell(2, "row-span-2 rotate-[1deg]")}
          {cell(3, "rotate-[-1deg]")}
        </div>
      </Container>
    </section>
  );
}

/* ---------- Signature: industries as photo tiles ---------- */
function PhotoTiles({ ctx }: TemplatePageProps) {
  const d = section(ctx, industriesSection);
  if (!d || !d.items.length) return null;
  const photos = heroPhotos(ctx);
  return (
    <section id="industries" className="py-16 sm:py-20">
      <Container>
        <SectionHeading eyebrow={d.eyebrow} title={d.title} lang={ctx.lang} />
        {/* Centred wrapping rows: 6 sectors in a 4-column grid left an orphan row of 2 pushed to one side.
            Tablets (2 per row) use a landscape crop: portrait 4:5 tiles were ~440px tall each at 768px.
            Small phones: at 320px a tile is 136px wide, and "Restaurants" (112px at text-xl) overflowed the 96px
            text box, so phones use text-lg and p-4. */}
        <ul className="flex flex-wrap justify-center gap-4">
          {d.items.map((it, i) => {
            const photo = photos.length ? photos[i % photos.length] : "";
            return (
              <li key={i} className="w-[calc(50%-0.5rem)] lg:w-[calc((100%-3rem)/4)]">
                <SmartLink href={it.href || "/jobs"} ctx={ctx} className={cn("group relative flex aspect-[4/5] items-end sm:aspect-[4/3] lg:aspect-[4/5] overflow-hidden rounded-3xl p-4 text-t-dark-fg sm:p-5", i % 2 ? "bg-gradient-to-br from-t-accent to-t-secondary" : "bg-gradient-to-br from-t-primary to-t-secondary")}>
                  {photo ? (
                    <Img src={photo} alt="" className="absolute inset-0 h-full w-full object-cover transition duration-500 group-hover:scale-105" loading="lazy" />
                  ) : null}
                  <div className="absolute inset-0 bg-gradient-to-t from-t-dark/85 via-t-dark/30 to-transparent" aria-hidden="true" />
                  <Icon name={it.icon} className="absolute end-4 top-4 size-8 opacity-90 sm:end-5 sm:top-5 sm:size-9" />
                  <span className="font-heading relative text-lg font-bold sm:text-xl">{t(it.title, ctx.lang)}</span>
                </SmartLink>
              </li>
            );
          })}
        </ul>
      </Container>
    </section>
  );
}

/* ---------- Signature: coral stat tiles ---------- */
function CoralStats({ ctx }: TemplatePageProps) {
  const d = sectionData<StatsData>(ctx, statsSection);
  if (!d || !d.items.length) return null;
  return (
    <section id="stats" className="py-8 sm:py-12">
      <Container>
        <dl className={cn("grid gap-4", d.items.length >= 4 ? "grid-cols-2 lg:grid-cols-4" : "grid-cols-2 sm:grid-cols-3")}>
          {d.items.map((it, i) => (
            // dt must precede dd in a <dl> group: the label comes first in the markup and is shown below the value.
            // Values ("10,000+", "15 yrs") are Latin data: kept LTR in the Outfit heading font in Urdu, where they
            // read "+10,000" / "yrs 15" in a serif fallback. Labels are full-opacity for contrast on coral.
            // Below 380px a tile is ~136px wide: "10,000+" at text-4xl (132px) ran out of the tile, so small phones
            // get a smaller value and padding.
            <div key={i} className="flex flex-col-reverse rounded-3xl bg-t-primary px-3 py-6 text-center text-t-primary-fg min-[380px]:p-6 sm:p-8">
              <dt className="mt-1 text-sm font-medium rtl:mt-2">{t(it.label, ctx.lang)}</dt>
              <dd className="font-heading whitespace-nowrap text-[1.75rem] font-bold tracking-tight [direction:ltr] min-[380px]:text-4xl rtl:[font-family:var(--t-font-heading)]!">
                <StatValue value={it.value} lang={ctx.lang} />
              </dd>
            </div>
          ))}
        </dl>
      </Container>
    </section>
  );
}

function EmployersCta({ ctx }: TemplatePageProps) {
  const d = section(ctx, employersCtaSection);
  if (!d) return null;
  return (
    <section id="employers" className="py-12 sm:py-16">
      <Container>
        <div className="grid overflow-hidden rounded-[2.5rem] bg-t-accent text-t-accent-fg lg:grid-cols-2">
          <div className="p-8 sm:p-12 lg:p-14">
            <h2 className="font-heading text-3xl font-bold rtl:leading-[1.6] sm:text-4xl">{t(d.title, ctx.lang)}</h2>
            <p className="mt-4 max-w-lg leading-7 rtl:mt-6 rtl:leading-9">{t(d.text, ctx.lang)}</p>
            <div className="mt-8">
              <CtaButton value={d.cta} ctx={ctx} className="t-btn t-btn-primary rounded-full" icon={<ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />} />
            </div>
          </div>
          <Img src={d.image} alt="" className="min-h-56 w-full object-cover" fallback={<Ship className="size-14 opacity-30" aria-hidden="true" />} />
        </div>
      </Container>
    </section>
  );
}

/* ---------- Home ---------- */
function Home({ ctx }: TemplatePageProps) {
  const jobs = section(ctx, featuredJobsSection);
  return (
    <>
      <Hero ctx={ctx} />
      {renderOrdered(ctx, {
        stats: () => <CoralStats ctx={ctx} />,
        featuredJobs: () => (jobs ? <FeaturedJobs ctx={ctx} take={jobs.count || 6} eyebrow={t(jobs.eyebrow, ctx.lang)} title={jobs.title} className={cn("bg-t-muted", round)} /> : null),
        industries: () => <PhotoTiles ctx={ctx} />,
        services: () => <ServicesBlock ctx={ctx} variant="image" columns={3} className={cn("bg-t-muted", round, SERVICES_CLS)} />,
        process: () => <ProcessBlock ctx={ctx} variant="steps" />,
        employersCta: () => <EmployersCta ctx={ctx} />,
        about: () => <AboutBlock ctx={ctx} variant="split" className={cn("bg-t-muted", round)} />,
        team: () => <TeamBlock ctx={ctx} variant="circle" columns={4} className={TEAM_CLS} />,
        testimonials: () => <TestimonialsBlock ctx={ctx} variant="carousel" className={cn("bg-t-muted", round)} />,
        faq: () => <FaqBlock ctx={ctx} variant="accordion" />,
        cta: () => <CtaBlock ctx={ctx} variant="card" className={cn(round, "[&>div>div]:rounded-[2.5rem]")} />,
        contact: () => <ContactBlock ctx={ctx} layout="split" formKey="contact" className={round} />,
      })}
    </>
  );
}

export const components: TemplateComponents = { Layout, Home };
