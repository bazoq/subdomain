/**
 * recruiting-09 "TechTalent" (#709)
 * IT recruiting, dark-blue & electric green with monospace accents: terminal-style header,
 * code-window hero with CSS typed headline and search bar, jobs as cards with mono chips,
 * process as a pipeline. Dark tech, green accents, mono labels.
 */
import * as React from "react";
import Link from "next/link";
import { ArrowRight, ChevronRight, Terminal } from "lucide-react";
import type { TemplateComponents, TemplateLayoutProps, TemplatePageProps } from "@/templates/types";
import { section } from "@/templates/types";
import { ctaSection, heroSection, processSection, statsSection } from "@/templates/shared/sections";
import { employersCtaSection, featuredJobsSection, industriesSection } from "@/templates/shared/packs";
import { renderOrdered } from "@/templates/shared/render";
import { badgeLabel, Container, CtaButton, Icon, Img, SmartLink, WhatsAppFloat } from "@/templates/ui";
import { t, ui, type LocalizedString } from "@/lib/i18n";
import { StatValue, sectionData } from "@/modules/shared/ui/section-blocks";
import type { StatsData } from "@/modules/shared/ui/section-types";
import { cn } from "@/lib/utils";
import { AboutBlock, AnnouncementBar, ContactBlock, FaqBlock, ServicesBlock, SiteFooter, TeamBlock, TestimonialsBlock } from "@/modules/shared/ui";
import { JobSearchBar, isNewJob, jobExperience, jobSalary, recruitingStrings as rs } from "@/modules/recruiting/ui";
import { jobPlaceLabel } from "@/modules/recruiting/ui/job-card";
import { getFeaturedJobs } from "@/modules/recruiting/queries";
import { jobTypeLabel } from "@/modules/recruiting/helpers";
import { TerminalHeader } from "./islands";
import { headerCtx } from "@/templates/client-ctx";

type JobRow = Awaited<ReturnType<typeof getFeaturedJobs>>[number];

/*
 * Template-wide CSS (scoped to .tt-root):
 * - typed headline: revealed with clip-path so long titles wrap instead of being cut off, cursor after the last word
 * - mono labels: Courier New draws Urdu as disjointed Naskh, so the stack skips it and Urdu falls back to Nastaliq
 *   while Latin stays mono; Urdu-only buttons and eyebrows put Nastaliq first (normal word spacing)
 * - shared blocks: eyebrows become "// label" mono comments and buttons use mono, matching the template's own sections
 * - typed headline insets are negative on the block axis: inset(0) clipped the Nastaliq ascenders (آپ read "اپ",
 *   کی read "لی") and Latin descenders that reach outside the leading-tight line box
 * - status colours: shared forms and the hours badge use red-600 / emerald-600, made for light cards (3.5–3.7:1 on
 *   this dark theme); every surface here is dark, so the -400 shades are used (the light alert boxes use -700)
 */
const TT_CSS = `
.tt-type{padding-inline-end:.08em;border-inline-end:.12em solid var(--t-primary);animation:tt-typing 2.4s steps(36,end) both,tt-blink .8s step-end infinite}
[dir=rtl] .tt-type{animation-name:tt-typing-rtl,tt-blink}
@keyframes tt-typing{from{clip-path:inset(-.6em 100% -.6em -.2em)}to{clip-path:inset(-.6em -.4em -.6em -.2em)}}
@keyframes tt-typing-rtl{from{clip-path:inset(-.6em -.2em -.6em 100%)}to{clip-path:inset(-.6em -.2em -.6em -.4em)}}
@keyframes tt-blink{50%{border-color:transparent}}
@media (max-width:767px),(prefers-reduced-motion:reduce){.tt-type{animation:none;border-inline-end:0;padding:0}}
.tt-root .font-mono,.tt-root .t-btn,.tt-root .t-eyebrow,.tt-root .tt-search .t-input{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,"Liberation Mono",var(--t-font-urdu),monospace}
[dir=rtl] .tt-root .t-btn,[dir=rtl] .tt-root .t-eyebrow,[dir=rtl] .tt-root .tt-search .t-input{font-family:var(--t-font-urdu),ui-monospace,SFMono-Regular,Menlo,Consolas,monospace}
.tt-root .t-eyebrow{font-size:.875rem;font-weight:400;letter-spacing:0;text-transform:lowercase}
.tt-root .t-eyebrow::before{content:"// "}
.tt-root .text-red-600{color:var(--color-red-400)}
.tt-root .text-emerald-600{color:var(--color-emerald-400)}
`;

/** "Packages Ltd." -> "packages-ltd", "Overseas & Local" -> "overseas-local" (code-style slugs). */
const slug = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "");

/** Latin-only slug for decorative code tokens (file names, "./paths"); empty when nothing Latin is left. */
const codeSlug = (s: string) =>
  slug(s)
    .replace(/[^a-z0-9-]/g, "")
    .replace(/-{2,}/g, "-")
    .replace(/^-+|-+$/g, "");

/** Mono label like "// heading" used above every section. */
function MonoHeading({ eyebrow, title, subtitle, lang, className }: { eyebrow?: LocalizedString | string; title?: LocalizedString | string; subtitle?: LocalizedString | string; lang: "en" | "ur"; className?: string }) {
  const ttl = t(title, lang);
  const eb = t(eyebrow, lang);
  if (!ttl && !eb) return null;
  return (
    <div className={cn("mb-10 max-w-2xl", className)}>
      {eb ? <p className="font-mono text-sm text-t-primary">{`// ${eb.toLowerCase()}`}</p> : null}
      {/* rtl:mt-6: the tall Nastaliq kaf of the 4xl heading ("کیسے") reached the "// eyebrow" line at mt-4 */}
      {ttl ? <h2 className="font-heading mt-2 text-3xl font-bold tracking-tight rtl:mt-6 sm:text-4xl">{ttl}</h2> : null}
      {t(subtitle, lang) ? <p className="mt-3 text-t-muted-fg">{t(subtitle, lang)}</p> : null}
    </div>
  );
}

// bdi keeps English chip values ("2+ years") in order inside Urdu pages; Urdu chips get 13px (Nastaliq at 11px was hard to read)
const Chip = ({ children }: { children: React.ReactNode }) => (
  <bdi className="block rounded-[var(--t-radius)] border border-t-border bg-t-muted px-2 py-0.5 font-mono text-[11px] text-t-primary rtl:text-[13px]">{children}</bdi>
);

/* ---------- Layout ---------- */
function Layout({ ctx, children }: TemplateLayoutProps) {
  return (
    // data-page-hero="muted": a bright green gradient band was heavy on this dark template
    <div data-page-hero="muted" className="tt-root flex min-h-screen flex-col bg-t-bg text-t-fg">
      <style>{TT_CSS}</style>
      <AnnouncementBar ctx={ctx} variant="primary" className="font-mono text-sm" />
      <TerminalHeader ctx={headerCtx(ctx)} cta={{ label: ctx.lang === "ur" ? "سی وی جمع کریں" : "submit_cv()", href: "/jobs" }} />
      {/* form grid cells may shrink: at 320 the shared apply form's experience <select> kept its long Urdu option's
          width and pushed every field 11px past the screen edge */}
      <main id="main" className="flex-1 [&_form_.grid>*]:min-w-0">{children}</main>
      <SiteFooter ctx={ctx} variant="dark" className="border-t border-t-border" />
      <WhatsAppFloat ctx={ctx} />
    </div>
  );
}

/* ---------- Hero: code window with typed headline ---------- */
function Hero({ ctx }: TemplatePageProps) {
  const h = section(ctx, heroSection);
  if (!h) return null;
  const lang = ctx.lang;
  // skip badges emptied in the editor ({ en: "" } is truthy) so no lone icon renders
  const badges = (h.badges ?? []).filter((b) => badgeLabel(b.text, lang));
  return (
    <section className="relative overflow-hidden bg-t-bg">
      <div className="pointer-events-none absolute inset-0 opacity-[0.07] [background-image:linear-gradient(var(--t-primary)_1px,transparent_1px),linear-gradient(90deg,var(--t-primary)_1px,transparent_1px)] [background-size:40px_40px]" aria-hidden="true" />
      <Container className="relative py-16 lg:py-24">
        <div className="mx-auto max-w-4xl overflow-hidden rounded-[var(--t-radius)] border border-t-border bg-t-card shadow-2xl shadow-t-primary/10">
          <div className="flex items-center gap-2 border-b border-t-border bg-t-muted px-4 py-3">
            <span className="size-3 rounded-full bg-t-primary/60" aria-hidden="true" />
            <span className="size-3 rounded-full bg-t-accent/60" aria-hidden="true" />
            <span className="size-3 rounded-full bg-t-muted-fg/40" aria-hidden="true" />
            {/* decorative file name: always a Latin kebab-case slug (an Urdu slug read "tsx.…" right-to-left) */}
            <bdi dir="ltr" className="ms-3 min-w-0 truncate font-mono text-xs text-t-muted-fg" aria-hidden="true">
              {codeSlug(t(h.eyebrow, "en")) || "hero"}.tsx
            </bdi>
          </div>
          <div className="p-6 sm:p-10">
            {/* code decoration stays left-to-right in Urdu ("const nextRole = {" not "} = const nextRole") */}
            <p className="font-mono text-sm text-t-muted-fg" aria-hidden="true">
              <bdi dir="ltr">
                <span className="text-t-accent">const</span> <span className="text-t-primary">nextRole</span> = {"{"}
              </bdi>
            </p>
            <h1 className="font-heading my-4 text-3xl font-bold leading-tight tracking-tight sm:text-4xl lg:text-5xl">
              <span className="tt-type">{t(h.title, lang)}</span>
            </h1>
            <p className="max-w-2xl text-lg leading-8 text-t-muted-fg">{t(h.subtitle, lang)}</p>
            <p className="mt-4 font-mono text-sm text-t-muted-fg" aria-hidden="true">
              <bdi dir="ltr">{"};"}</bdi>
            </p>
            <div className="mt-8 flex items-center gap-3">
              <span className="hidden font-mono text-t-primary sm:block" aria-hidden="true">$</span>
              <JobSearchBar ctx={ctx} variant="plain" className="tt-search min-w-0 max-w-none flex-1 [&_.t-input]:text-sm" />
            </div>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              {/* phones stack the search's full-width "Find jobs" right above; a second green "Browse jobs" bar to the
                  same /jobs only repeated it, so it is hidden there and the search stays the one primary action */}
              <CtaButton value={h.primaryCta} ctx={ctx} className={cn("t-btn t-btn-primary font-mono max-sm:w-full", h.primaryCta?.href === "/jobs" && "max-sm:hidden")} icon={<ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />} />
              <CtaButton value={h.secondaryCta} ctx={ctx} className="t-btn t-btn-outline font-mono text-t-accent max-sm:w-full" />
              {badges.length ? (
                <ul className="flex flex-wrap gap-2 sm:ms-auto">
                  {badges.map((b, i) => (
                    <li key={i} className="flex items-center gap-1.5 font-mono text-xs text-t-muted-fg [&_svg]:size-3.5 [&_svg]:text-t-primary">
                      <span aria-hidden="true">
                        <Icon name={b.icon} />
                      </span>
                      <bdi>{badgeLabel(b.text, lang)}</bdi>
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
          </div>
        </div>
        {h.image ? <Img src={h.image} loading="eager" fetchPriority="high" alt="" className="mx-auto mt-10 aspect-[4/3] w-full max-w-4xl rounded-[var(--t-radius)] border border-t-border object-cover sm:aspect-[21/9]" /> : null}
      </Container>
    </section>
  );
}

/* ---------- Signature: job cards with mono chips ---------- */
function JobCardMono({ job, ctx }: { job: JobRow; ctx: TemplatePageProps["ctx"] }) {
  const lang = ctx.lang;
  const title = t(job.title as LocalizedString, lang);
  const handle = job.company ? slug(job.company) : "";
  // city/country in the page language ("Remote, Germany" -> "ریموٹ، جرمنی"), like the shared /jobs card
  const place = jobPlaceLabel(job, lang);
  return (
    <article className="group relative flex flex-col gap-3 rounded-[var(--t-radius)] border border-t-border bg-t-card p-5 transition hover:border-t-primary hover:shadow-lg hover:shadow-t-primary/10">
      <div className="flex items-center justify-between gap-3 font-mono text-xs text-t-muted-fg">
        <bdi className="min-w-0 truncate" dir={handle ? "ltr" : undefined}>{handle ? `@${handle}` : place}</bdi>
        {job.isFeatured ? <span className="shrink-0 text-t-accent">★ {t(ui.featured, lang).toLowerCase()}</span> : isNewJob(job.createdAt) ? <span className="shrink-0 text-t-primary">+ {t(ui.new, lang).toLowerCase()}</span> : null}
      </div>
      <h3 className="font-heading text-lg font-bold leading-snug">
        <Link href={`/jobs/${job.slug}`} className="after:absolute after:inset-0 group-hover:text-t-primary">
          {title}
        </Link>
      </h3>
      <ul className="flex flex-wrap gap-1.5">
        {job.department ? <li><Chip>{job.department}</Chip></li> : null}
        <li><Chip>{jobTypeLabel(job.type, lang)}</Chip></li>
        {jobExperience(job, lang) ? <li><Chip>{jobExperience(job, lang)}</Chip></li> : null}
        <li><Chip>{place}</Chip></li>
      </ul>
      {/* salary and "apply now" wrap as whole units instead of breaking into two ragged columns */}
      <div className="mt-auto flex flex-wrap items-end justify-between gap-x-4 gap-y-1 pt-2 font-mono text-sm">
        <bdi className="text-t-primary">{jobSalary(job, lang) ?? t(rs.salaryNegotiable, lang)}</bdi>
        <span className="ms-auto whitespace-nowrap text-t-muted-fg transition group-hover:text-t-fg">
          {t(rs.applyNow, lang).toLowerCase()} <span aria-hidden="true">{lang === "ur" ? "←" : "→"}</span>
        </span>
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
    <section id="jobs" className="py-16 sm:py-20">
      <Container>
        <MonoHeading eyebrow={d.eyebrow} title={d.title} lang={ctx.lang} />
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {jobs.map((job) => (
            <JobCardMono key={job.id} job={job} ctx={ctx} />
          ))}
        </div>
        <div className="mt-8">
          <CtaButton value={d.cta} ctx={ctx} className="t-btn t-btn-outline font-mono text-t-primary" icon={<ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />} />
        </div>
      </Container>
    </section>
  );
}

/* ---------- Signature: process as pipeline ---------- */
function Pipeline({ ctx }: TemplatePageProps) {
  const d = section(ctx, processSection);
  if (!d || !d.steps.length) return null;
  return (
    <section id="process" className="border-y border-t-border bg-t-muted py-16 sm:py-20">
      <Container>
        <MonoHeading eyebrow={d.eyebrow} title={d.title} lang={ctx.lang} />
        <ol className="flex flex-col gap-4 sm:grid sm:grid-cols-2 lg:flex lg:flex-row lg:items-stretch lg:gap-0">
          {d.steps.map((s, i) => (
            <li key={i} className="flex flex-1 flex-col items-stretch lg:flex-row">
              <div className="flex-1 rounded-[var(--t-radius)] border border-t-border bg-t-card p-6">
                <p className="font-mono text-xs text-t-primary">
                  <bdi dir="ltr">[{i + 1}/{d.steps.length}]</bdi> <span className="text-t-muted-fg">{ctx.lang === "ur" ? "مرحلہ" : "stage"}</span>
                </p>
                <span className="mt-4 flex size-11 items-center justify-center rounded-[var(--t-radius)] bg-t-primary/10 text-t-primary [&_svg]:size-5" aria-hidden="true">
                  <Icon name={s.icon} />
                </span>
                <h3 className="font-heading mt-4 text-lg font-bold">{t(s.title, ctx.lang)}</h3>
                <p className="mt-1.5 text-sm leading-6 text-t-muted-fg">{t(s.text, ctx.lang)}</p>
              </div>
              {i < d.steps.length - 1 ? (
                <span className="flex items-center justify-center self-center pt-2 text-t-primary sm:hidden lg:flex lg:px-2 lg:pt-0" aria-hidden="true">
                  <ChevronRight className="size-6 rotate-90 lg:rotate-0 rtl:lg:rotate-180" />
                </span>
              ) : null}
            </li>
          ))}
        </ol>
      </Container>
    </section>
  );
}

function MonoStats({ ctx }: TemplatePageProps) {
  const d = sectionData<StatsData>(ctx, statsSection);
  if (!d || !d.items.length) return null;
  return (
    <section id="stats" className="border-y border-t-border">
      <Container className="px-0 sm:px-0 lg:px-0">
        {/* 2x2 on phones when there are 4 items; borders per item (divide-x misplaces lines on wrapped rows and in RTL) */}
        <dl className={cn("grid", d.items.length === 4 ? "grid-cols-2 sm:grid-cols-4" : "sm:grid-cols-3")}>
          {d.items.map((it, i) => (
            <div
              key={i}
              className={cn(
                "flex flex-col-reverse border-t-border px-6 py-8",
                d.items.length === 4 ? cn(i % 2 === 1 && "border-s", i >= 2 && "border-t sm:border-t-0", i === 2 && "sm:border-s") : cn(i > 0 && "border-t sm:border-s sm:border-t-0"),
              )}
            >
              <dt className="mt-1 font-mono text-xs uppercase tracking-wider text-t-muted-fg rtl:text-sm rtl:tracking-normal">{t(it.label, ctx.lang)}</dt>
              <dd className="font-mono text-3xl font-bold text-t-primary sm:text-4xl">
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
  return (
    <section id="industries" className="py-16 sm:py-20">
      <Container>
        <MonoHeading eyebrow={d.eyebrow} title={d.title} lang={ctx.lang} />
        <ul className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
          {d.items.map((it, i) => (
            <li key={i}>
              <SmartLink href={it.href || "/jobs"} ctx={ctx} className="group flex h-full flex-col gap-3 rounded-[var(--t-radius)] border border-t-border bg-t-card p-4 transition hover:border-t-primary">
                <span className="text-t-primary [&_svg]:size-6" aria-hidden="true">
                  <Icon name={it.icon} />
                </span>
                {/* self-start: a stretched LTR bdi sat on the left edge of Urdu tiles, away from the icon and title */}
                <bdi dir="ltr" className="max-w-full self-start font-mono text-xs text-t-muted-fg group-hover:text-t-primary" aria-hidden="true">
                  ./{codeSlug(t(it.title, "en")) || i + 1}
                </bdi>
                <span className="font-heading text-sm font-bold rtl:leading-loose">{t(it.title, ctx.lang)}</span>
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
    <section id="employers" className="py-12 sm:py-16">
      <Container>
        <div className="grid overflow-hidden rounded-[var(--t-radius)] border border-t-primary/40 bg-t-card lg:grid-cols-[1.2fr_1fr]">
          <div className="p-8 sm:p-12">
            <p className="flex items-center gap-2 font-mono text-sm text-t-primary">
              <Terminal className="size-4" aria-hidden="true" /> {ctx.lang === "ur" ? "آجروں کے لیے" : "hire --remote --fast"}
            </p>
            <h2 className="font-heading mt-4 text-3xl font-bold sm:text-4xl">{t(d.title, ctx.lang)}</h2>
            <p className="mt-4 max-w-lg leading-7 text-t-muted-fg">{t(d.text, ctx.lang)}</p>
            <div className="mt-8">
              <CtaButton value={d.cta} ctx={ctx} className="t-btn t-btn-primary font-mono" icon={<ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />} />
            </div>
          </div>
          {/* lg:h-full: an <img> grid item aligns to start, so a taller text column left an empty strip under it */}
          {d.image ? <Img src={d.image} alt="" className="min-h-56 w-full object-cover lg:h-full" /> :<div className="hidden border-s border-t-border bg-t-muted lg:block" />}
        </div>
      </Container>
    </section>
  );
}

function CodeCta({ ctx }: TemplatePageProps) {
  const d = section(ctx, ctaSection);
  if (!d) return null;
  const title = t(d.title, ctx.lang);
  if (!title) return null;
  return (
    <section id="cta" className="bg-t-primary py-16 text-t-primary-fg sm:py-20">
      <Container className="text-center">
        <p className="font-mono text-sm opacity-85">{"/* "}{ctx.lang === "ur" ? "ابھی شروع کریں" : "ready when you are"}{" */"}</p>
        <h2 className="font-heading mt-3 text-3xl font-bold sm:text-5xl">{title}</h2>
        {t(d.text, ctx.lang) ? <p className="mx-auto mt-4 max-w-2xl text-lg opacity-85">{t(d.text, ctx.lang)}</p> : null}
        <div className="mt-8">
          <CtaButton value={d.cta} ctx={ctx} className="t-btn bg-t-dark font-mono text-t-dark-fg hover:bg-t-secondary hover:text-t-secondary-fg" />
        </div>
      </Container>
    </section>
  );
}

/**
 * Testimonials grid: 5 reviews in 3 columns left an orphan card with two empty slots.
 * From sm up the cards wrap in centred rows (2 per row on tablets, 3 on desktop).
 */
const TESTIMONIALS_CLS =
  "sm:[&_.grid.gap-5]:flex sm:[&_.grid.gap-5]:flex-wrap sm:[&_.grid.gap-5]:justify-center sm:[&_.grid.gap-5>*]:w-[calc((100%-1.25rem)/2)] lg:[&_.grid.gap-5>*]:w-[calc((100%-2.5rem)/3)]";

/** Services grid: 3 (or 5, 7…) cards in 2 tablet columns left an orphan; rows are centred instead. */
const SERVICES_CLS =
  "sm:[&_.grid.gap-6]:flex sm:[&_.grid.gap-6]:flex-wrap sm:[&_.grid.gap-6]:justify-center sm:[&_.grid.gap-6>*]:w-[calc((100%-1.5rem)/2)] lg:[&_.grid.gap-6>*]:w-[calc((100%-3rem)/3)]";

/* ---------- Home ---------- */
function Home({ ctx }: TemplatePageProps) {
  return (
    <>
      <Hero ctx={ctx} />
      {renderOrdered(ctx, {
        stats: () => <MonoStats ctx={ctx} />,
        featuredJobs: () => <JobsGrid ctx={ctx} />,
        industries: () => <Industries ctx={ctx} />,
        services: () => <ServicesBlock ctx={ctx} variant="icon" columns={3} className={cn("border-y border-t-border bg-t-muted", SERVICES_CLS)} />,
        process: () => <Pipeline ctx={ctx} />,
        employersCta: () => <EmployersCta ctx={ctx} />,
        about: () => <AboutBlock ctx={ctx} variant="split" />,
        team: () => <TeamBlock ctx={ctx} variant="card" columns={3} className="border-y border-t-border bg-t-muted" />,
        testimonials: () => <TestimonialsBlock ctx={ctx} variant="grid" className={TESTIMONIALS_CLS} />,
        faq: () => <FaqBlock ctx={ctx} variant="accordion" className="border-t border-t-border bg-t-muted" />,
        cta: () => <CodeCta ctx={ctx} />,
        contact: () => <ContactBlock ctx={ctx} layout="split" formKey="contact" />,
      })}
    </>
  );
}

export const components: TemplateComponents = { Layout, Home };
