/**
 * recruiting-05 "MedStaff" (#705)
 * Healthcare recruitment, clean teal: white header with teal cross logo mark and
 * "Register as nurse" CTA, split hero with staff photo and licence badges, specialities
 * chips instead of an industries grid, licensing steps as a horizontal stepper.
 */
import * as React from "react";
import { ArrowRight, HeartPulse, ShieldCheck, Stethoscope } from "lucide-react";
import type { TemplateComponents, TemplateLayoutProps, TemplatePageProps } from "@/templates/types";
import { section } from "@/templates/types";
import { heroSection, processSection } from "@/templates/shared/sections";
import { employersCtaSection, featuredJobsSection, industriesSection } from "@/templates/shared/packs";
import { renderOrdered } from "@/templates/shared/render";
import { badgeLabel, Container, CtaButton, Icon, Img, SectionHeading, SmartLink, WhatsAppFloat } from "@/templates/ui";
import { t } from "@/lib/i18n";
import { gridSizes } from "@/lib/responsive-image";
import { cn } from "@/lib/utils";
import {
  AboutBlock,
  AnnouncementBar,
  ContactBlock,
  CtaBlock,
  FaqBlock,
  ServicesBlock,
  SiteFooter,
  StatsBlock,
  TeamBlock,
  TestimonialsBlock,
} from "@/modules/shared/ui";
import { FeaturedJobs } from "@/modules/recruiting/ui";
import { ClinicHeader } from "./islands";
import { headerCtx } from "@/templates/client-ctx";

/* ---------- Layout ---------- */
function Layout({ ctx, children }: TemplateLayoutProps) {
  return (
    <div className="flex min-h-screen flex-col">
      <AnnouncementBar ctx={ctx} variant="primary" />
      <ClinicHeader ctx={headerCtx(ctx)} cta={{ label: ctx.lang === "ur" ? "نرس کے طور پر رجسٹر کریں" : "Register as nurse", href: "/jobs?q=nurse" }} />
      <main id="main" className="flex-1">{children}</main>
      <SiteFooter ctx={ctx} variant="light" />
      <WhatsAppFloat ctx={ctx} />
    </div>
  );
}

/* Rendered image widths, so phones and the half-width desktop hero load a matching file from the srcset (both photos
   were 1600px files: 20x the pixels of the 358px band on a phone). Hero: one column, two from lg with gap-12.
   Employers band: the full container width. */
const HERO_SIZES = gridSizes({ base: 1, lg: 2, gapSm: 48 });
const BAND_SIZES = gridSizes({ base: 1 });

/* ---------- Hero: split with staff photo + licence badges ---------- */
function Hero({ ctx }: TemplatePageProps) {
  const h = section(ctx, heroSection);
  if (!h) return null;
  const lang = ctx.lang;
  // skip badges emptied in the editor ({ en: "" } is truthy) so no lone icon renders
  const badges = (h.badges ?? []).filter((b) => badgeLabel(b.text, lang));
  return (
    <section className="relative overflow-hidden bg-t-muted">
      {/* decorative disc: only with the 2-column hero; on phones and tablets it sat behind the headline and cut through the text */}
      <div className="pointer-events-none absolute -end-24 -top-24 hidden size-96 rounded-full bg-t-primary/10 lg:block" aria-hidden="true" />
      <Container className="relative grid items-center gap-12 py-16 lg:grid-cols-2 lg:py-24">
        <div className="t-fade-up">
          {t(h.eyebrow, lang) ? (
            <span className="inline-flex items-center gap-2 rounded-full bg-t-primary/10 px-4 py-1.5 text-xs font-bold uppercase tracking-[0.15em] text-t-primary rtl:text-sm rtl:tracking-normal">
              <HeartPulse className="size-4 shrink-0" aria-hidden="true" /> {t(h.eyebrow, lang)}
            </span>
          ) : null}
          {/* Nastaliq runs much wider and taller: at 1024 the 6xl Urdu headline took 5 lines of a half-width column.
              Its initial swashes overhang the line start by about 0.45em (16px at 36px, 28px at 60px), so the Urdu h1 gets a
              start padding in em (a fixed 12px still let the swash pass the eyebrow/badge edge at every size). */}
          <h1 className={cn("font-heading mt-5 text-4xl font-bold leading-[1.1] tracking-tight text-t-fg sm:text-5xl rtl:ps-[0.5em] rtl:leading-[1.45]", lang === "ur" ? "xl:text-6xl" : "lg:text-6xl")}>{t(h.title, lang)}</h1>
          <p className="mt-5 max-w-xl text-lg leading-8 text-t-muted-fg rtl:leading-[2.1]">{t(h.subtitle, lang)}</p>
          {/* phones: full-width stacked buttons instead of two ragged widths */}
          <div className="mt-8 grid gap-3 sm:flex sm:flex-wrap">
            <CtaButton value={h.primaryCta} ctx={ctx} className="t-btn t-btn-primary" icon={<ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />} />
            <CtaButton value={h.secondaryCta} ctx={ctx} className="t-btn t-btn-outline text-t-primary" />
          </div>
          {badges.length ? (
            <ul className="mt-10 flex flex-wrap gap-3" aria-label={lang === "ur" ? "لائسنس" : "Licences"}>
              {badges.map((b, i) => (
                <li key={i} className="flex items-center gap-2 rounded-[var(--t-radius)] border border-t-border bg-t-card px-4 py-2.5 text-sm font-semibold shadow-sm">
                  <span className="text-t-primary [&_svg]:size-5" aria-hidden="true">
                    <Icon name={b.icon || "ShieldCheck"} />
                  </span>
                  <bdi>{badgeLabel(b.text, lang)}</bdi>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
        <div className="relative">
          {/* Tablet (stacked hero): a wider 16:9 photo instead of a 540px-tall 4:3 block, and the cross tile overhangs
              less so it keeps clear of the 24px page gutter. */}
          {/* sizes: full container width when stacked, half of it (gap-12) from lg; phones loaded the 1600px file */}
          <Img src={h.image} priority sizes={HERO_SIZES} alt="" className="aspect-[4/3] w-full sm:max-lg:aspect-video rounded-[var(--t-radius)] object-cover shadow-xl" fallback={<Stethoscope className="size-16 opacity-30" aria-hidden="true" />} />
          <div className="absolute -bottom-5 -start-2 hidden lg:-start-5 size-24 items-center justify-center rounded-[var(--t-radius)] bg-t-primary text-t-primary-fg shadow-lg sm:flex" aria-hidden="true">
            <span className="relative block size-12">
              <span className="absolute inset-x-0 top-1/2 h-3 -translate-y-1/2 rounded-sm bg-t-primary-fg" />
              <span className="absolute inset-y-0 left-1/2 w-3 -translate-x-1/2 rounded-sm bg-t-primary-fg" />
            </span>
          </div>
        </div>
      </Container>
    </section>
  );
}

/* ---------- Signature: specialities chips ---------- */
function Specialities({ ctx }: TemplatePageProps) {
  const d = section(ctx, industriesSection);
  if (!d || !d.items.length) return null;
  return (
    <section id="specialities" className="bg-t-muted py-16 sm:py-20">
      <Container>
        <SectionHeading eyebrow={d.eyebrow} title={d.title} lang={ctx.lang} />
        <ul className="mx-auto flex max-w-4xl flex-wrap justify-center gap-3">
          {d.items.map((it, i) => (
            <li key={i}>
              <SmartLink href={it.href || "/jobs"} ctx={ctx} className="inline-flex items-center gap-2.5 rounded-full border-2 border-t-primary/20 bg-t-card px-5 py-3 text-base font-semibold text-t-fg transition hover:border-t-primary hover:bg-t-primary hover:text-t-primary-fg [&_svg]:size-5 [&_svg]:text-t-primary hover:[&_svg]:text-t-primary-fg">
                <span aria-hidden="true">
                  <Icon name={it.icon} />
                </span>
                {t(it.title, ctx.lang)}
              </SmartLink>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}

/* ---------- Signature: licensing stepper ---------- */
function LicensingSteps({ ctx }: TemplatePageProps) {
  const d = section(ctx, processSection);
  if (!d || !d.steps.length) return null;
  // One row of 2-4 steps gets the connector line; 5+ steps wrap into rows of 3 without it.
  // 4 steps sit 2 x 2 on tablets (768-1023) without the line: four 156px columns wrapped most titles onto
  // 2 lines and the descriptions onto 6.
  const n = d.steps.length;
  const grid = n === 4 ? "md:grid-cols-2 lg:grid-cols-4" : n === 3 || n > 4 ? "md:grid-cols-3" : n === 2 ? "md:grid-cols-2" : "";
  const line = n === 4 ? "lg:block lg:inset-x-[12.5%]" : n === 3 ? "md:block md:inset-x-[16.667%]" : n === 2 ? "md:block md:inset-x-1/4" : "";
  return (
    <section id="process" className="bg-t-muted py-16 sm:py-20">
      <Container>
        <SectionHeading eyebrow={d.eyebrow} title={d.title} lang={ctx.lang} />
        {/* The connector line sits outside the <ol> (a <div> is not a valid list child) and spans
            centre-of-first to centre-of-last column: half a column in from each edge. */}
        <div className="relative">
          <div className={cn("absolute top-6 hidden h-0.5 bg-t-primary/25", line)} aria-hidden="true" />
          <ol className={cn("relative grid gap-8", grid)}>
            {d.steps.map((s, i) => (
              <li key={i} className="relative flex flex-col items-center text-center">
                <span className="relative z-10 flex size-12 items-center justify-center rounded-full bg-t-primary font-heading text-lg font-bold text-t-primary-fg ring-8 ring-t-muted rtl:[font-family:var(--t-font-heading)]!">{i + 1}</span>
                <span className="mt-5 flex size-14 items-center justify-center rounded-[var(--t-radius)] bg-t-card text-t-primary shadow-sm [&_svg]:size-7" aria-hidden="true">
                  <Icon name={s.icon} />
                </span>
                <h3 className="font-heading mt-4 text-lg font-bold">{t(s.title, ctx.lang)}</h3>
                <p className="mt-1.5 max-w-64 text-sm leading-6 text-t-muted-fg rtl:leading-7">{t(s.text, ctx.lang)}</p>
              </li>
            ))}
          </ol>
        </div>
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
        <div className="grid items-center gap-8 rounded-[var(--t-radius)] bg-t-primary p-8 text-t-primary-fg sm:p-12 lg:grid-cols-[1fr_auto]">
          <div className="flex items-start gap-5">
            <span className="hidden size-14 shrink-0 items-center justify-center rounded-[var(--t-radius)] bg-t-primary-fg/15 sm:flex" aria-hidden="true">
              <ShieldCheck className="size-7" />
            </span>
            <div>
              <h2 className="font-heading text-3xl font-bold">{t(d.title, ctx.lang)}</h2>
              {/* 90% white on the teal band: 85% measured 4.43:1, under AA for 16px text */}
              <p className="mt-3 max-w-2xl leading-7 opacity-90 rtl:mt-5 rtl:leading-9">{t(d.text, ctx.lang)}</p>
            </div>
          </div>
          <CtaButton value={d.cta} ctx={ctx} className="t-btn t-btn-accent shrink-0 whitespace-nowrap" icon={<ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />} />
        </div>
        {/* Staff photos here are usually portraits: crop from the upper part so faces stay in the banner
            (a centred 21:9 crop of a portrait showed only the torso; at 10% the catalog's theatre photo showed
            only the lamps and caps). Taller 16:9 on phones. */}
        {d.image ? <Img src={d.image} alt="" sizes={BAND_SIZES} className="mt-6 aspect-video w-full rounded-[var(--t-radius)] object-cover object-[50%_30%] sm:aspect-[21/9]" /> : null}
      </Container>
    </section>
  );
}

/* Stats row: the shared `divide-x` puts dividers in the wrong places once the 2-column phone grid wraps,
   and in RTL it drops the divider between the first two items. Borders are set per item instead.
   Values ("15 yrs", "250+") are Latin data: kept LTR in the Latin heading font in Urdu mode. */
const STATS_CLS =
  "border-b border-t-border bg-t-bg [&_dl>*]:border-0! [&_dl>*]:border-t-border max-lg:[&_dl>*:nth-child(even)]:border-s! lg:[&_dl>*:not(:first-child)]:border-s! [&_dd]:whitespace-nowrap rtl:[&_dd]:[direction:ltr] rtl:[&_dd]:[font-family:var(--t-font-heading)]!";

/* Team and testimonials: centred wrapping rows, so 3 members / 5 reviews do not leave an empty
   column or an orphan gap at the end of the last row. */
const TEAM_CLS =
  "bg-t-muted [&>div>.grid]:flex [&>div>.grid]:flex-wrap [&>div>.grid]:justify-center [&>div>.grid>*]:w-[calc(50%-0.75rem)] lg:[&>div>.grid>*]:w-[calc((100%-4.5rem)/4)]";
const TESTIMONIALS_CLS =
  "[&>div>.grid]:flex [&>div>.grid]:flex-wrap [&>div>.grid]:justify-center [&>div>.grid>*]:w-full sm:[&>div>.grid>*]:w-[calc(50%-0.625rem)] lg:[&>div>.grid>*]:w-[calc((100%-2.5rem)/3)]";

/* ---------- Home ---------- */
function Home({ ctx }: TemplatePageProps) {
  const jobs = section(ctx, featuredJobsSection);
  return (
    <>
      <Hero ctx={ctx} />
      {renderOrdered(ctx, {
        stats: () => <StatsBlock ctx={ctx} variant="row" className={STATS_CLS} />,
        // teal "Browse all jobs" outline like the hero's secondary CTA (the shared one inherits the near-black text colour)
        featuredJobs: () => (jobs ? <FeaturedJobs ctx={ctx} take={jobs.count || 6} eyebrow={t(jobs.eyebrow, ctx.lang)} title={jobs.title} className="[&_.t-btn-outline]:text-t-primary" /> : null),
        industries: () => <Specialities ctx={ctx} />,
        // white between the tinted specialities and licensing bands: in the default order services and
        // licensing were both tinted and read as one long block with a doubled gap
        services: () => <ServicesBlock ctx={ctx} variant="icon" columns={3} className="bg-t-bg" />,
        process: () => <LicensingSteps ctx={ctx} />,
        employersCta: () => <EmployersCta ctx={ctx} />,
        about: () => <AboutBlock ctx={ctx} variant="split" />,
        team: () => <TeamBlock ctx={ctx} variant="circle" columns={4} className={TEAM_CLS} />,
        testimonials: () => <TestimonialsBlock ctx={ctx} variant="grid" className={TESTIMONIALS_CLS} />,
        faq: () => <FaqBlock ctx={ctx} variant="two-column" className="bg-t-muted" />,
        cta: () => <CtaBlock ctx={ctx} variant="card" />,
        contact: () => <ContactBlock ctx={ctx} layout="split" formKey="contact" />,
      })}
    </>
  );
}

export const components: TemplateComponents = { Layout, Home };
