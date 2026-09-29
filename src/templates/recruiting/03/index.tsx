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
import { t, ui, type LocalizedString } from "@/lib/i18n";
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
import { JobSearchBar, isNewJob, jobPlace, jobSalary, recruitingStrings as rs } from "@/modules/recruiting/ui";
import { getFeaturedJobs } from "@/modules/recruiting/queries";
import { getTeam, getTestimonials } from "@/modules/shared/queries";
import { GlassHeader } from "./header";

type JobRow = Awaited<ReturnType<typeof getFeaturedJobs>>[number];

/** Job types are stored as English keys (JOB_TYPES); show them in Urdu too. */
const JOB_TYPE_UR: Record<string, string> = {
  "Full-time": "کل وقتی",
  "Part-time": "جز وقتی",
  Contract: "کنٹریکٹ",
  Remote: "ریموٹ",
  Overseas: "بیرونِ ملک",
};
const jobType = (type: string, lang: TemplatePageProps["ctx"]["lang"]) => (lang === "ur" ? (JOB_TYPE_UR[type] ?? type) : type);

const CV_CTA: LocalizedString = { en: "Submit your CV", ur: "اپنا سی وی جمع کریں" };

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
      <GlassHeader ctx={ctx} cta={{ label: t(CV_CTA, ctx.lang), href: "/jobs" }} />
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
          {/* ps-9!: the unlayered `.t-input` padding beats the bar's `pl-9`, so the search/pin icons overlapped the placeholder */}
          <JobSearchBar ctx={ctx} className="mt-8 rounded-3xl text-t-fg [&_.t-btn]:rounded-2xl [&_.t-input]:rounded-2xl [&_input]:ps-9!" />
          <div className="mt-6 flex flex-wrap gap-3">
            <CtaButton value={h.primaryCta} ctx={ctx} className="t-btn t-btn-accent rounded-full" icon={<ArrowRight className="size-4 rtl:rotate-180" />} />
            <CtaButton value={h.secondaryCta} ctx={ctx} className="t-btn t-btn-outline rounded-full text-t-primary-fg" />
          </div>
        </div>
        <div className="relative hidden min-h-[26rem] lg:block">
          {preview.length ? (
            preview.map((job, i) => (
              <Link
                key={job.id}
                href={`/jobs/${job.slug}`}
                className={cn(
                  "t-fade-up absolute w-80 rounded-3xl bg-t-card p-5 text-t-fg shadow-2xl ring-1 ring-t-fg/5 transition hover:-translate-y-1",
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
                      <bdi>{job.company || jobPlace(job)}</bdi>
                    </p>
                  </div>
                </div>
                <div className="mt-3 flex flex-wrap gap-1.5 text-[11px] font-medium">
                  <span className="rounded-full bg-t-muted px-2 py-0.5 text-t-muted-fg">{jobType(job.type, lang)}</span>
                  <bdi className="rounded-full bg-t-muted px-2 py-0.5 text-t-muted-fg">{jobPlace(job)}</bdi>
                </div>
              </Link>
            ))
          ) : (
            <Img src={h.image} loading="eager" fetchPriority="high" alt="" className="aspect-[4/3] w-full rounded-[2rem] object-cover shadow-2xl" />
          )}
        </div>
      </Container>
    </section>
  );
}

/* ---------- Signature: rounded job cards with avatars ---------- */
function JobTile({ job, ctx }: { job: JobRow; ctx: TemplatePageProps["ctx"] }) {
  const lang = ctx.lang;
  const title = t(job.title as LocalizedString, lang);
  return (
    <article className="group relative flex flex-col gap-4 rounded-3xl border border-t-border bg-t-card p-6 transition hover:-translate-y-1 hover:shadow-xl hover:shadow-t-primary/10">
      <div className="flex items-start gap-4">
        <Avatar name={job.company || title} />
        <div className="min-w-0 flex-1">
          <h3 className="font-heading text-lg font-bold leading-snug">
            <Link href={`/jobs/${job.slug}`} className="after:absolute after:inset-0 group-hover:text-t-primary">
              {title}
            </Link>
          </h3>
          <p className="mt-0.5 truncate text-sm text-t-muted-fg">
            <bdi>{job.company || jobPlace(job)}</bdi>
          </p>
        </div>
        {job.isFeatured ? <span className="shrink-0 rounded-full bg-t-accent px-2 py-0.5 text-[11px] font-bold text-t-accent-fg">{t(ui.featured, lang)}</span> : isNewJob(job.createdAt) ? <span className="shrink-0 rounded-full bg-t-primary px-2 py-0.5 text-[11px] font-bold text-t-primary-fg">{t(ui.new, lang)}</span> : null}
      </div>
      <ul className="flex flex-wrap gap-2 text-xs font-medium">
        <li className="inline-flex items-center gap-1 rounded-full bg-t-muted px-3 py-1 text-t-muted-fg">
          <MapPin className="size-3.5" aria-hidden="true" /> <bdi>{jobPlace(job)}</bdi>
        </li>
        <li className="rounded-full bg-t-muted px-3 py-1 text-t-muted-fg">{jobType(job.type, lang)}</li>
        {/* <bdi>: "3+ years" rendered as "years +3" in Urdu */}
        {job.experience ? (
          <li className="rounded-full bg-t-muted px-3 py-1 text-t-muted-fg">
            <bdi>{job.experience}</bdi>
          </li>
        ) : null}
      </ul>
      {/* "Apply Now" wrapped onto 2 lines next to the long salary; the pill no longer shrinks */}
      <div className="mt-auto flex items-center justify-between gap-3 pt-2">
        <span className="inline-flex min-w-0 items-start gap-1.5 text-sm font-semibold text-t-primary">
          <Banknote className="mt-0.5 size-4 shrink-0" aria-hidden="true" /> <bdi>{jobSalary(job) ?? t(rs.salaryNegotiable, lang)}</bdi>
        </span>
        <span className="shrink-0 whitespace-nowrap rounded-full bg-t-primary/10 px-3 py-1 text-xs font-bold text-t-primary transition group-hover:bg-t-primary group-hover:text-t-primary-fg">{t(rs.applyNow, lang)}</span>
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
  const d = section(ctx, statsSection);
  if (!d || !d.items.length) return null;
  return (
    <section id="stats" className="t-fade-up py-12 sm:py-16">
      <Container>
        <dl className={cn("grid gap-4", d.items.length >= 4 ? "grid-cols-2 lg:grid-cols-4" : "grid-cols-2 sm:grid-cols-3")}>
          {d.items.map((it, i) => (
            <div key={i} className={cn("rounded-3xl p-6 text-t-primary-fg shadow-lg sm:p-8", i % 2 ? "bg-gradient-to-br from-t-secondary to-t-primary" : "bg-gradient-to-br from-t-primary to-t-accent")}>
              {/* <bdi>: Urdu showed "yrs 15" and "+250" */}
              <dd className="font-heading text-3xl font-extrabold tracking-tight sm:text-4xl">
                <bdi>{it.value}</bdi>
              </dd>
              <dt className="mt-1 text-sm opacity-85">{t(it.label, ctx.lang)}</dt>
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
  return (
    <section id="industries" className="t-fade-up bg-t-muted py-16 sm:py-20">
      <Container>
        <SectionHeading eyebrow={d.eyebrow} title={d.title} lang={ctx.lang} />
        <ul className="flex flex-wrap justify-center gap-3">
          {d.items.map((it, i) => (
            <li key={i}>
              <SmartLink href={it.href || "/jobs"} ctx={ctx} className="inline-flex items-center gap-2.5 rounded-full border border-t-border bg-t-card px-5 py-3 text-sm font-semibold shadow-sm transition hover:border-t-primary hover:bg-t-primary hover:text-t-primary-fg [&_svg]:size-5 [&_svg]:text-t-primary hover:[&_svg]:text-t-primary-fg">
                <Icon name={it.icon} /> {t(it.title, ctx.lang)}
              </SmartLink>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}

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
          {d.image ? <Img src={d.image} alt="" className="h-full min-h-56 w-full object-cover" /> : <div className="hidden bg-t-primary-fg/5 lg:block" />}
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
        services: () => <ServicesBlock ctx={ctx} variant="icon" columns={3} className="t-fade-up [&_.t-card]:rounded-3xl" />,
        process: () => <ProcessBlock ctx={ctx} variant="steps" className="t-fade-up bg-t-muted" />,
        employersCta: () => <EmployersCta ctx={ctx} />,
        about: () => <AboutBlock ctx={ctx} variant="split" className="t-fade-up" />,
        team: () => <TeamBlock ctx={ctx} variant="circle" columns={teamCols} className="t-fade-up bg-t-muted" />,
        testimonials: () => <TestimonialsBlock ctx={ctx} variant="masonry" columns={reviewCols} take={reviewTake} className="t-fade-up [&_.t-card]:rounded-3xl" />,
        faq: () => <FaqBlock ctx={ctx} variant="accordion" className="t-fade-up bg-t-muted" />,
        cta: () => <CtaBlock ctx={ctx} variant="card" className="t-fade-up [&>div>div]:rounded-[2.5rem]" />,
        // The split map is `lg:h-full` below the form, so it grew to the whole column height and spilled over the
        // footer. Give it a fixed 16:9 box instead.
        contact: () => <ContactBlock ctx={ctx} layout="split" formKey="contact" className="t-fade-up lg:[&_div:has(>iframe)]:h-auto! lg:[&_div:has(>iframe)]:aspect-video!" />,
      })}
    </>
  );
}

export const components: TemplateComponents = { Layout, Home };
