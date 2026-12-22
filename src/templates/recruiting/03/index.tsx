/**
 * recruiting-03 "HireHub" (#703)
 * Modern startup, violet gradient: floating glass header, gradient hero with search bar and
 * floating job-card previews, rounded job cards with company avatars, gradient stat tiles.
 */
import * as React from "react";
import Link from "next/link";
import { ArrowRight, Banknote, MapPin, Sparkles } from "lucide-react";
import type { TemplateComponents, TemplateLayoutProps, TemplatePageProps } from "@/templates/types";
import { section } from "@/templates/types";
import { heroSection, statsSection } from "@/templates/shared/sections";
import { employersCtaSection, featuredJobsSection, industriesSection } from "@/templates/shared/packs";
import { renderOrdered } from "@/templates/shared/render";
import { Container, CtaButton, Icon, Img, SectionHeading, SmartLink, WhatsAppFloat } from "@/templates/ui";
import { t, ui, type Lang, type LocalizedString } from "@/lib/i18n";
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
  TeamBlock,
  TestimonialsBlock,
} from "@/modules/shared/ui";
import { JobSearchBar, isNewJob, jobExperience, jobSalary, recruitingStrings as rs } from "@/modules/recruiting/ui";
// the city in the page language ("کراچی"), as on /jobs: the raw jobPlace() left "Karachi" in English on Urdu cards
import { jobPlaceLabel } from "@/modules/recruiting/ui/job-card";
import { getFeaturedJobs } from "@/modules/recruiting/queries";
import { jobTypeLabel, keepNumbersWithUnits } from "@/modules/recruiting/helpers";
// Latin company names are marked English on Urdu pages (as the shared job cards do since d604da7)
import { latinValueLang } from "@/modules/ecommerce/ui/spec-labels";
import { getTeam, getTestimonials } from "@/modules/shared/queries";
import { GlassHeader } from "./islands";
import { headerCtx } from "@/templates/client-ctx";

type JobRow = Awaited<ReturnType<typeof getFeaturedJobs>>[number];

const CV_CTA: LocalizedString = { en: "Submit your CV", ur: "اپنا سی وی جمع کریں" };

/**
 * Glue each amount to its currency ("Rs 60,000", "60,000 روپے") and the range dash to the first amount, so a narrow
 * card can only break after the dash: Urdu used to leave "روپے" alone on the second line.
 */
const NBSP = String.fromCharCode(0xa0);
const keepAmounts = (s: string) =>
  s
    .replace(/(\d) (?=\S)/g, `$1${NBSP}`)
    .replace(/([^\s–]) (?=\d)/g, `$1${NBSP}`)
    .replace(/ –/g, `${NBSP}–`);

/** Company (or the city when a job has none), isolated for bidi; a Latin name gets lang="en" on Urdu pages. */
const CompanyName = ({ job, lang }: { job: JobRow; lang: Lang }) =>
  job.company ? <bdi lang={latinValueLang(job.company, lang)}>{job.company}</bdi> : <bdi>{jobPlaceLabel(job, lang)}</bdi>;

const Avatar = ({ name, className }: { name: string; className?: string }) => (
  <span className={cn("flex size-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-t-primary to-t-accent font-heading text-lg font-bold text-t-primary-fg", className)} aria-hidden="true">
    {(name || "?").charAt(0).toUpperCase()}
  </span>
);

/* ---------- Layout ---------- */
function Layout({ ctx, children }: TemplateLayoutProps) {
  return (
    // overflow-x-clip: guards against off-canvas decoration (hero blur blobs, drawer) widening the page; clip keeps sticky working
    <div className="flex min-h-screen flex-col overflow-x-clip">
      <AnnouncementBar ctx={ctx} variant="primary" />
      <GlassHeader ctx={headerCtx(ctx)} cta={{ label: t(CV_CTA, ctx.lang), href: "/jobs" }} />
      <main id="main" className="flex-1 pt-24">{children}</main>
      <SiteFooter ctx={ctx} variant="dark" className="rounded-t-[2.5rem]" />
      <WhatsAppFloat ctx={ctx} />
    </div>
  );
}

/* ---------- Hero: gradient + search + floating job cards ---------- */
async function Hero({ ctx }: TemplatePageProps) {
  const h = section(ctx, heroSection);
  if (!h) return null;
  const lang = ctx.lang;
  const preview = await getFeaturedJobs(ctx.tenant.id, 3);
  return (
    <section className="relative -mt-24 overflow-hidden bg-gradient-to-br from-t-secondary via-t-primary to-t-secondary pt-24 text-t-primary-fg">
      <div className="pointer-events-none absolute -top-24 -start-24 size-96 rounded-full bg-t-accent/30 blur-3xl" aria-hidden="true" />
      <div className="pointer-events-none absolute -bottom-32 end-0 size-[28rem] rounded-full bg-t-primary/60 blur-3xl" aria-hidden="true" />
      <Container className="relative grid items-center gap-14 py-20 lg:grid-cols-[1.1fr_0.9fr] lg:py-28">
        <div className="t-fade-up">
          {t(h.eyebrow, lang) ? (
            <span className="inline-flex items-center gap-2 rounded-full border border-t-primary-fg/20 bg-t-primary-fg/10 px-4 py-1.5 text-xs font-semibold backdrop-blur">
              <Sparkles className="size-3.5 text-t-accent" aria-hidden="true" /> {t(h.eyebrow, lang)}
            </span>
          ) : null}
          {/* Nastaliq needs taller lines: at 1.05 the Urdu headline's descenders touched the next line */}
          <h1 className="font-heading mt-6 text-4xl font-extrabold leading-[1.05] tracking-tight rtl:leading-[1.5] sm:text-5xl lg:text-6xl">{t(h.title, lang)}</h1>
          <p className="mt-5 max-w-xl text-lg leading-8 text-t-primary-fg/80">{t(h.subtitle, lang)}</p>
          {/* narrower location field: the keyword placeholder was cut to "Job title, company or k" at 1440 */}
          <JobSearchBar ctx={ctx} className="mt-8 rounded-3xl text-t-fg [&_.t-btn]:rounded-2xl [&_.t-input]:rounded-2xl sm:[&>label:nth-of-type(2)]:max-w-44" />
          {/* At most two buttons: the search's "Find jobs" already lists every job, so the primary "Browse jobs" CTA is
              a quiet text link beside the one pill (the WhatsApp CV route). Before, three filled/outlined buttons competed
              and stacked into a tall column on phones. Without a second CTA the primary keeps the pill. */}
          <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3 sm:gap-x-6">
            {t(h.secondaryCta?.label, lang) ? <CtaButton value={h.secondaryCta} ctx={ctx} className="t-btn t-btn-accent rounded-full" /> : null}
            <CtaButton
              value={h.primaryCta}
              ctx={ctx}
              className={t(h.secondaryCta?.label, lang) ? "inline-flex items-center gap-2 rounded-full py-2 font-semibold text-t-primary-fg underline-offset-4 hover:underline" : "t-btn t-btn-accent rounded-full"}
              icon={<ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />}
            />
          </div>
        </div>
        <div className="relative hidden min-h-[26rem] lg:block">
          {preview.length ? (
            preview.map((job, i) => (
              <Link
                key={job.id}
                href={`/jobs/${job.slug}`}
                className={cn(
                  "t-fade-up absolute w-80 rounded-3xl bg-t-card p-5 text-t-fg shadow-2xl ring-1 ring-t-fg/5 transition hover:-translate-y-1 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-t-accent",
                  i === 0 && "top-0 end-8 rotate-2",
                  i === 1 && "top-36 start-0 -rotate-2",
                  i === 2 && "bottom-0 end-0 rotate-1",
                )}
                style={{ animationDelay: `${i * 120}ms` }}
              >
                <div className="flex items-center gap-3">
                  <Avatar name={job.company || t(job.title as LocalizedString, lang)} />
                  <div className="min-w-0">
                    <p className="line-clamp-2 font-semibold leading-snug">{t(job.title as LocalizedString, lang)}</p>
                    <p className="truncate text-xs text-t-muted-fg">
                      <CompanyName job={job} lang={lang} />
                    </p>
                  </div>
                </div>
                <div className="mt-3 flex flex-wrap gap-1.5 text-[11px] font-medium rtl:text-xs">
                  <span className="rounded-full bg-t-muted px-2 py-0.5 text-t-fg/75">{jobTypeLabel(job.type, lang)}</span>
                  <bdi className="rounded-full bg-t-muted px-2 py-0.5 text-t-fg/75">{jobPlaceLabel(job, lang)}</bdi>
                </div>
              </Link>
            ))
          ) : (
            // no open jobs yet: the hero photo fills the 0.9fr column (522px in the 1280 container), shown from lg only
            <Img src={h.image} loading="eager" fetchPriority="high" alt="" sizes="(min-width: 1280px) 522px, 45vw" crop={4 / 3} className="aspect-[4/3] w-full rounded-[2rem] object-cover shadow-2xl" />
          )}
        </div>
      </Container>
    </section>
  );
}

/* ---------- Signature: rounded job cards with avatars ---------- */
// rtl:text-xs: 11px Nastaliq was hard to read ("نمایاں"); the RTL --text-xs is 13px, as on the shared chips
const BADGE = "shrink-0 rounded-full px-2 py-0.5 text-[11px] font-bold rtl:text-xs max-sm:absolute max-sm:-top-2.5 max-sm:end-5 max-sm:shadow-sm";

function JobTile({ job, ctx }: { job: JobRow; ctx: TemplatePageProps["ctx"] }) {
  const lang = ctx.lang;
  const title = t(job.title as LocalizedString, lang);
  const experience = jobExperience(job, lang);
  return (
    // min-w-0 + break-words: at 320px a long word ("Representative") beside avatar and badge widened the grid
    // track, so cards spilled past the screen edge and the badge / "Apply Now" were cut off
    // @container: the salary/pill row below switches layout by card width, so cards in one row look alike
    // has-[a:focus-visible]: the stretched title link covers the whole card, so its keyboard focus shows on the card
    <article className="group @container relative flex min-w-0 flex-col gap-4 rounded-3xl border border-t-border bg-t-card p-5 transition hover:-translate-y-1 hover:shadow-xl hover:shadow-t-primary/10 has-[a:focus-visible]:ring-2 has-[a:focus-visible]:ring-t-primary has-[a:focus-visible]:ring-offset-2 sm:p-6">
      <div className="flex items-start gap-3 sm:gap-4">
        <Avatar name={job.company || title} className="size-10 rounded-xl text-base sm:size-12 sm:rounded-2xl sm:text-lg" />
        <div className="min-w-0 flex-1">
          <h3 className="font-heading text-lg font-bold leading-snug break-words">
            <Link href={`/jobs/${job.slug}`} className="after:absolute after:inset-0 group-hover:text-t-primary focus-visible:outline-none">
              {title}
            </Link>
          </h3>
          {/* clamp instead of truncate: in Urdu the ellipsis cut the start of the name ("…di Binladin Group") */}
          <p className="mt-0.5 line-clamp-2 text-sm text-t-muted-fg">
            <CompanyName job={job} lang={lang} />
          </p>
        </div>
        {/* below sm the badge sits on the card's top edge so the title gets the full row */}
        {job.isFeatured ? <span className={cn(BADGE, "bg-t-accent text-t-accent-fg")}>{t(ui.featured, lang)}</span> : isNewJob(job.createdAt) ? <span className={cn(BADGE, "bg-t-primary text-t-primary-fg")}>{t(ui.new, lang)}</span> : null}
      </div>
      <ul className="flex flex-wrap gap-2 text-xs font-medium">
        <li className="inline-flex items-center gap-1 rounded-full bg-t-muted px-3 py-1 text-t-fg/75">
          <MapPin className="size-3.5" aria-hidden="true" /> <bdi>{jobPlaceLabel(job, lang)}</bdi>
        </li>
        <li className="rounded-full bg-t-muted px-3 py-1 text-t-fg/75">{jobTypeLabel(job.type, lang)}</li>
        {/* <bdi>: "3+ years" rendered as "years +3" in Urdu; keepNumbersWithUnits keeps "12 سال" on one line */}
        {experience ? (
          <li className="rounded-full bg-t-muted px-3 py-1 text-t-fg/75">
            <bdi>{keepNumbersWithUnits(experience)}</bdi>
          </li>
        ) : null}
      </ul>
      {/* Narrow cards (content box < 20rem) always put the pill on its own row: with plain wrapping, cards in one row of the 768px
          grid mixed both layouts depending on the salary length. The salary itself only breaks after the dash. */}
      <div className="mt-auto flex flex-wrap items-center justify-between gap-x-3 gap-y-2 pt-2">
        <span className="inline-flex min-w-0 items-start gap-1.5 text-sm font-semibold text-t-primary @max-[20rem]:basis-full">
          <Banknote className="mt-0.5 size-4 shrink-0" aria-hidden="true" /> <bdi>{keepAmounts(jobSalary(job, lang) ?? t(rs.salaryNegotiable, lang))}</bdi>
        </span>
        {/* data-fab-avoid: a span inside the card link, so the WhatsApp float fades out over it like over a button */}
        <span data-fab-avoid className="ms-auto shrink-0 whitespace-nowrap rounded-full bg-t-primary/10 px-3 py-1 text-xs font-bold text-t-primary transition group-hover:bg-t-primary group-hover:text-t-primary-fg">{t(rs.applyNow, lang)}</span>
      </div>
    </article>
  );
}

async function JobsGrid({ ctx }: TemplatePageProps) {
  const d = section(ctx, featuredJobsSection);
  if (!d) return null;
  const jobs = await getFeaturedJobs(ctx.tenant.id, d.count || 6);
  if (!jobs.length) return null;
  return (
    <section id="jobs" className="t-fade-up py-16 sm:py-20">
      <Container>
        <SectionHeading eyebrow={d.eyebrow} title={d.title} lang={ctx.lang} />
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {jobs.map((job) => (
            <JobTile key={job.id} job={job} ctx={ctx} />
          ))}
        </div>
        <div className="mt-10 text-center">
          <CtaButton value={d.cta} ctx={ctx} className="t-btn t-btn-primary rounded-full" icon={<ArrowRight className="size-4 rtl:rotate-180" />} />
        </div>
      </Container>
    </section>
  );
}

/* ---------- Signature: gradient stat tiles ---------- */
function GradientStats({ ctx }: TemplatePageProps) {
  const d = sectionData<StatsData>(ctx, statsSection);
  if (!d || !d.items.length) return null;
  return (
    <section id="stats" className="t-fade-up py-12 sm:py-16">
      <Container>
        {/* Light cyan corner sits at the bottom-end (mirrored in RTL), away from the start-aligned text: white labels
            on the cyan end were ~2-3:1 (Urdu labels sat right on it) */}
        <dl className={cn("grid gap-4", d.items.length >= 4 ? "grid-cols-2 lg:grid-cols-4" : "grid-cols-2 sm:grid-cols-3")}>
          {d.items.map((it, i) => (
            <div key={i} className={cn("flex flex-col-reverse rounded-3xl p-5 text-t-primary-fg shadow-lg sm:p-8", i % 2 ? "bg-gradient-to-br from-t-secondary to-t-primary rtl:bg-gradient-to-bl" : "bg-gradient-to-br from-t-primary from-45% to-t-accent rtl:bg-gradient-to-bl")}>
              {/* dt must precede dd inside a dl group; flex-col-reverse keeps the big value on top visually */}
              <dt className="mt-1 text-sm font-medium">{t(it.label, ctx.lang)}</dt>
              {/* <bdi>: Urdu showed "yrs 15" and "+250" */}
              {/* fluid size: "10,000+" overflowed its half-width tile at 320px */}
              <dd className="font-heading text-[clamp(1.25rem,6.5vw,1.875rem)] font-extrabold tracking-tight sm:text-4xl">
                <StatValue value={it.value} lang={ctx.lang} />
              </dd>
            </div>
          ))}
        </dl>
      </Container>
    </section>
  );
}

function Industries({ ctx }: TemplatePageProps) {
  const d = section(ctx, industriesSection);
  if (!d || !d.items.length) return null;
  // Equal-width chips in balanced rows: free wrapping left "Gulf placements" alone on a second row at 1440 and a
  // ragged staircase of centred pills on phones. 4 items read best as 2 + 2; a leftover chip stays centred.
  const four = d.items.length === 4;
  return (
    <section id="industries" className="t-fade-up bg-t-muted py-16 sm:py-20">
      <Container>
        <SectionHeading eyebrow={d.eyebrow} title={d.title} lang={ctx.lang} />
        <ul className={cn("mx-auto flex flex-wrap justify-center gap-3", four ? "max-w-2xl" : "max-w-4xl")}>
          {d.items.map((it, i) => (
            <li key={i} className={cn("w-full sm:w-[calc((100%-0.75rem)/2)]", !four && "lg:w-[calc((100%-1.5rem)/3)]")}>
              <SmartLink href={it.href || "/jobs"} ctx={ctx} className="flex h-full items-center justify-center gap-2.5 rounded-full border border-t-border bg-t-card px-5 py-3 text-center text-sm font-semibold shadow-sm transition hover:border-t-primary hover:bg-t-primary hover:text-t-primary-fg [&_svg]:size-5 [&_svg]:shrink-0 [&_svg]:text-t-primary hover:[&_svg]:text-t-primary-fg">
                <Icon name={it.icon} /> {t(it.title, ctx.lang)}
              </SmartLink>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}

const EMPLOYERS_IMG_SIZES = "(min-width: 1280px) 553px, (min-width: 1024px) calc((100vw - 64px) / 2.2), (min-width: 640px) calc(100vw - 48px), calc(100vw - 32px)";

function EmployersCta({ ctx }: TemplatePageProps) {
  const d = section(ctx, employersCtaSection);
  if (!d) return null;
  return (
    <section id="employers" className="t-fade-up py-12 sm:py-16">
      <Container>
        <div className="relative grid overflow-hidden rounded-[2.5rem] bg-gradient-to-r from-t-primary to-t-secondary text-t-primary-fg lg:grid-cols-[1.2fr_1fr]">
          <div className="p-8 sm:p-12 lg:p-14">
            <h2 className="font-heading text-3xl font-extrabold sm:text-4xl">{t(d.title, ctx.lang)}</h2>
            <p className="mt-4 max-w-lg leading-7 text-t-primary-fg/80">{t(d.text, ctx.lang)}</p>
            <div className="mt-8">
              <CtaButton value={d.cta} ctx={ctx} className="t-btn t-btn-accent rounded-full" icon={<ArrowRight className="size-4 rtl:rotate-180" />} />
            </div>
          </div>
          {/* sizes: the photo is the full card width below lg and the 1fr of 2.2fr from lg (553px in the 1280 container);
              it loaded the 1200px file into a 553px box. width/height give the box its ratio before the photo loads. */}
          {d.image ? (
            // sm–lg: a 2:1 band; at the photo's own 3:2 the stacked card's photo was 720×480 at 768, taller than the text
            <Img src={d.image} alt="" width={1200} height={800} sizes={EMPLOYERS_IMG_SIZES} className="h-full min-h-56 w-full object-cover object-[center_35%] sm:max-lg:aspect-[2/1]" />
          ) : (
            <div className="hidden bg-t-primary-fg/5 lg:block" />
          )}
        </div>
      </Container>
    </section>
  );
}

/* ---------- Home ---------- */
async function Home({ ctx }: TemplatePageProps) {
  // Avoid orphan cards: 2 or 4 reviews read best as 2 columns, otherwise whole rows of 3 (5 left a 2-2-1 masonry).
  const reviewCount = (await getTestimonials(ctx.tenant.id, 12)).length;
  const reviewCols: 2 | 3 = reviewCount === 2 || reviewCount === 4 ? 2 : 3;
  const reviewTake = reviewCols === 3 && reviewCount > 3 ? reviewCount - (reviewCount % 3) : 12;
  // 3 team members in 4 columns left an empty slot: 4 or 8 use 4 columns, 2 use 2, otherwise 3
  const teamCount = (await getTeam(ctx.tenant.id, 8)).length;
  const teamCols: 2 | 3 | 4 = teamCount === 4 || teamCount === 8 ? 4 : teamCount === 2 ? 2 : 3;
  return (
    <>
      <Hero ctx={ctx} />
      {renderOrdered(ctx, {
        stats: () => <GradientStats ctx={ctx} />,
        featuredJobs: () => <JobsGrid ctx={ctx} />,
        industries: () => <Industries ctx={ctx} />,
        // the block centres an odd last card at column width on the 2-column tablet step (orphanFreeGrid)
        services: () => <ServicesBlock ctx={ctx} variant="icon" columns={3} className="t-fade-up [&_.t-card]:rounded-3xl" />,
        process: () => <ProcessBlock ctx={ctx} variant="steps" className="t-fade-up bg-t-muted" />,
        employersCta: () => <EmployersCta ctx={ctx} />,
        about: () => <AboutBlock ctx={ctx} variant="split" className="t-fade-up" />,
        team: () => <TeamBlock ctx={ctx} variant="circle" columns={teamCols} className="t-fade-up bg-t-muted" />,
        testimonials: () => <TestimonialsBlock ctx={ctx} variant="masonry" columns={reviewCols} take={reviewTake} className="t-fade-up [&_.t-card]:rounded-3xl" />,
        faq: () => <FaqBlock ctx={ctx} variant="accordion" className="t-fade-up bg-t-muted" />,
        cta: () => <CtaBlock ctx={ctx} variant="card" className="t-fade-up [&>div>div]:rounded-[2.5rem]" />,
        // split layout: the shared map now fills the column's remaining height (flex-1, at least 16rem); the old
        // 16:9 override made it 400px tall and left the info column ~280px short at 1440
        contact: () => <ContactBlock ctx={ctx} layout="split" formKey="contact" className="t-fade-up" />,
      })}
    </>
  );
}

export const components: TemplateComponents = { Layout, Home };
