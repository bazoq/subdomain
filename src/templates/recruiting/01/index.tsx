/**
 * recruiting-01 "TalentBridge" (#701)
 * Corporate navy, job-search first: navy top strip with licence + phone, navy gradient hero
 * with JobSearchBar card, stats row beneath, industries icon-tile grid, employers split banner.
 */
import * as React from "react";
import { ArrowRight, Briefcase, Building2, Mail, Phone } from "lucide-react";
import type { TemplateComponents, TemplateLayoutProps, TemplatePageProps } from "@/templates/types";
import { section } from "@/templates/types";
import { heroSection } from "@/templates/shared/sections";
import { employersCtaSection, featuredJobsSection, industriesSection } from "@/templates/shared/packs";
import { renderOrdered } from "@/templates/shared/render";
import { badgeLabel, Container, CtaButton, Icon, Img, SectionHeading, SmartLink, WhatsAppFloat, whatsappNumber } from "@/templates/ui";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { getTeam, getTestimonials } from "@/modules/shared/queries";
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
  StatsBlock,
  TeamBlock,
  TestimonialsBlock,
} from "@/modules/shared/ui";
import { FeaturedJobs, JobSearchBar } from "@/modules/recruiting/ui";
import { formatPhone } from "@/modules/shared/ui/contact-info";

/* ---------- Layout: navy top strip + white header ---------- */
function Layout({ ctx, children }: TemplateLayoutProps) {
  const h = section(ctx, heroSection);
  const c = ctx.settings.contact;
  // skip badges emptied in the editor ({ en: "" } is truthy) so no lone icon renders
  const badges = (h?.badges ?? []).filter((b) => badgeLabel(b.text, ctx.lang));
  // "Submit your CV" used to open /jobs, the same target as the hero's "Browse jobs" and search bar. Pakistani
  // agencies take CVs on WhatsApp (the CTA band says so too), so send it there; fall back to the job list.
  const cta = whatsappNumber(ctx)
    ? { label: { en: "WhatsApp your CV", ur: "سی وی واٹس ایپ کریں" }, href: "whatsapp" }
    : { label: { en: "Browse jobs", ur: "نوکریاں دیکھیں" }, href: "/jobs" };
  return (
    // overflow-x-clip: the closed mobile drawer sits translated off-canvas inside the header, which otherwise
    // widens the page so phones (Urdu/RTL especially) can scroll sideways. `clip` keeps sticky working.
    // Hours "Open now / Closed" pill (home contact block, /contact): HoursTable's light-panel -600 text on its /15
    // tint is 3.3:1 (emerald) and 4.0:1 (red) for 12px text; the -700 tones give 4.8:1 and 5.3:1.
    <div className="flex min-h-screen flex-col overflow-x-clip [&_main_span.rounded-full.text-emerald-600]:text-emerald-700 [&_main_span.rounded-full.text-red-600]:text-red-700">
      <AnnouncementBar ctx={ctx} variant="accent" />
      <div className="bg-t-secondary text-t-secondary-fg">
        <Container className="flex h-9 items-center justify-between gap-4 text-xs">
          <ul className="flex items-center gap-4 overflow-hidden whitespace-nowrap">
            {badges.slice(0, 2).map((b, i) => (
              // only the first badge fits beside the phone number on phones; <bdi> keeps "10,000+ placed" in order in Urdu
              <li key={i} className={`items-center gap-1.5 opacity-90 [&_svg]:size-3.5 ${i === 0 ? "flex" : "hidden sm:flex"}`}>
                <Icon name={b.icon} /> <bdi>{badgeLabel(b.text, ctx.lang)}</bdi>
              </li>
            ))}
          </ul>
          <div className="flex items-center gap-4">
            {c.phone ? (
              <a href={`tel:${c.phone}`} className="flex items-center gap-1.5 font-semibold hover:text-t-accent">
                <Phone className="size-3.5" aria-hidden="true" /> <span dir="ltr">{formatPhone(c.phone)}</span>
              </a>
            ) : null}
            {c.email ? (
              <a href={`mailto:${c.email}`} className="hidden items-center gap-1.5 hover:text-t-accent sm:flex">
                <Mail className="size-3.5" aria-hidden="true" /> <span dir="ltr">{c.email}</span>
              </a>
            ) : null}
          </div>
        </Container>
      </div>
      <SiteHeader ctx={ctx} variant="light" cta={cta} />
      <main id="main" className="flex-1">{children}</main>
      <SiteFooter ctx={ctx} variant="dark" />
      <WhatsAppFloat ctx={ctx} />
    </div>
  );
}

/* ---------- Hero: navy gradient + search card ---------- */
function Hero({ ctx }: TemplatePageProps) {
  const h = section(ctx, heroSection);
  if (!h) return null;
  const lang = ctx.lang;
  const badges = (h.badges ?? []).filter((b) => badgeLabel(b.text, lang));
  return (
    // The navy gradient is not one of the solid surfaces globals.css recognises, so focus rings fell back to the
    // primary/fg colours and vanished on it (hero CTAs measured ~1:1). Use the light foreground here; the white
    // search card (`.t-card`) switches back to the page colours for its own fields.
    <section className="relative overflow-hidden bg-gradient-to-br from-t-secondary via-t-primary to-t-secondary text-t-primary-fg [--t-focus-strong:var(--t-primary-fg)] [--t-focus:var(--t-primary-fg)]">
      <div className="pointer-events-none absolute inset-0 opacity-20 [background-image:radial-gradient(circle_at_1px_1px,white_1px,transparent_0)] [background-size:28px_28px]" aria-hidden="true" />
      <Container className="relative grid items-center gap-12 py-20 lg:grid-cols-[1.15fr_1fr] lg:py-28">
        <div className="t-fade-up">
          {t(h.eyebrow, lang) ? <span className="inline-flex items-center rounded-[var(--t-radius)] bg-t-primary-fg/10 px-3 py-1 text-xs font-bold uppercase tracking-[0.2em] text-t-accent rtl:tracking-normal">{t(h.eyebrow, lang)}</span> : null}
          {/* balance: two even lines instead of a lone last word ("…starts / here", "…سے / شروع") */}
          <h1 className="font-heading mt-5 text-balance text-4xl font-extrabold leading-[1.08] tracking-tight sm:text-5xl lg:text-6xl">{t(h.title, lang)}</h1>
          <p className="mt-5 max-w-xl text-pretty text-lg leading-8 text-t-primary-fg/80">{t(h.subtitle, lang)}</p>
          <div className="mt-8">
            {/* The lg hero column is only ~500px wide, which cut the keyword placeholder to "Job title, comp…": between lg
                and xl the keyword field takes its own row; from xl the location field is narrowed so the keyword fits. */}
            <JobSearchBar
              ctx={ctx}
              className="text-t-fg lg:max-xl:flex-wrap lg:max-xl:[&>label:first-of-type]:basis-full lg:max-xl:[&>label:nth-of-type(2)]:max-w-none xl:[&>label:nth-of-type(2)]:max-w-44"
            />
          </div>
          {/* phones: the two CTAs don't fit on one row, so each wraps to its own full-width row (was two ragged widths) */}
          <div className="mt-6 flex flex-wrap gap-3 max-sm:[&>*]:grow">
            <CtaButton value={h.primaryCta} ctx={ctx} className="t-btn t-btn-accent" icon={<ArrowRight className="size-4 rtl:rotate-180" />} />
            <CtaButton value={h.secondaryCta} ctx={ctx} className="t-btn t-btn-outline text-t-primary-fg" />
          </div>
        </div>
        <div className="relative hidden lg:block">
          <Img src={h.image} loading="eager" fetchPriority="high" alt="" className="aspect-[4/3] w-full rounded-[var(--t-radius)] object-cover shadow-2xl ring-1 ring-t-primary-fg/10" fallback={<Briefcase className="size-16 opacity-30" />} />
          {badges.length ? (
            <ul className="absolute -bottom-6 start-6 flex gap-3">
              {badges.slice(0, 2).map((b, i) => (
                // one line per chip; the second chip only fits beside the first from xl (at lg both wrapped onto two lines)
                <li key={i} className={`${i === 0 ? "flex" : "hidden xl:flex"} items-center gap-2 whitespace-nowrap rounded-[var(--t-radius)] bg-t-card px-4 py-3 text-sm font-semibold text-t-fg shadow-xl`}>
                  <span className="flex size-8 items-center justify-center rounded-[var(--t-radius)] bg-t-primary/10 text-t-primary [&_svg]:size-4">
                    <Icon name={b.icon} />
                  </span>
                  <bdi>{badgeLabel(b.text, lang)}</bdi>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      </Container>
    </section>
  );
}

/* ---------- Signature: industries icon tiles ---------- */
function Industries({ ctx }: TemplatePageProps) {
  const d = section(ctx, industriesSection);
  if (!d || !d.items.length) return null;
  return (
    <section id="industries" className="bg-t-bg py-16 sm:py-20">
      <Container>
        <SectionHeading eyebrow={d.eyebrow} title={d.title} lang={ctx.lang} />
        <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
          {d.items.map((it, i) => (
            <li key={i}>
              <SmartLink href={it.href || "/jobs"} ctx={ctx} className="t-card group flex h-full flex-col items-center gap-3 p-6 text-center transition hover:-translate-y-0.5 hover:border-t-primary hover:shadow-lg">
                <span className="flex size-14 items-center justify-center rounded-[var(--t-radius)] bg-t-primary/10 text-t-primary transition group-hover:bg-t-primary group-hover:text-t-primary-fg [&_svg]:size-7">
                  <Icon name={it.icon} />
                </span>
                <span className="font-heading text-sm font-bold leading-snug">{t(it.title, ctx.lang)}</span>
              </SmartLink>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}

/* ---------- Signature: employers split banner ---------- */
function EmployersCta({ ctx }: TemplatePageProps) {
  const d = section(ctx, employersCtaSection);
  if (!d) return null;
  return (
    <section id="employers" className="py-12 sm:py-16">
      <Container>
        <div className="grid overflow-hidden rounded-[var(--t-radius)] bg-t-secondary text-t-secondary-fg shadow-xl lg:grid-cols-2">
          <div className="p-8 sm:p-12">
            <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-t-accent rtl:tracking-normal">
              <Building2 className="size-4" aria-hidden="true" /> {ctx.lang === "ur" ? "آجروں کے لیے" : "For employers"}
            </span>
            <h2 className="font-heading mt-3 text-3xl font-bold sm:text-4xl">{t(d.title, ctx.lang)}</h2>
            <p className="mt-4 max-w-lg text-base leading-7 opacity-80">{t(d.text, ctx.lang)}</p>
            <div className="mt-8">
              <CtaButton value={d.cta} ctx={ctx} className="t-btn t-btn-accent" icon={<ArrowRight className="size-4 rtl:rotate-180" />} />
            </div>
          </div>
          {/* Stacked below lg the photo took its natural 3:2 height (720x481 at 768, growing from 224px as it loaded).
              A fixed 21:9 band (min 224px on phones) keeps the card compact and reserves the space up front;
              center_30% keeps the workers' helmets in frame. */}
          <Img src={d.image} alt="" className="min-h-56 w-full object-cover object-[center_30%] max-lg:aspect-[21/9] lg:h-full" fallback={<Building2 className="size-14 opacity-30" />} />
        </div>
      </Container>
    </section>
  );
}

/* ---------- Home ---------- */
async function Home({ ctx }: TemplatePageProps) {
  const jobs = section(ctx, featuredJobsSection);
  // Avoid orphan cards: 2 or 4 reviews read best as 2 columns, otherwise show whole rows of 3.
  const reviewCount = (await getTestimonials(ctx.tenant.id, 12)).length;
  const reviewCols: 2 | 3 = reviewCount === 2 || reviewCount === 4 ? 2 : 3;
  const reviewTake = reviewCols === 3 && reviewCount > 3 ? reviewCount - (reviewCount % 3) : 12;
  const teamCount = (await getTeam(ctx.tenant.id, 8)).length;
  const teamCols: 2 | 3 | 4 = teamCount === 4 || teamCount === 8 ? 4 : teamCount === 2 ? 2 : 3;
  // The shared 3-col grids drop to 2 columns on tablets, which leaves 3 cards as 2 + 1. Team: keep 3 across from sm
  // (the 4:5 portraits are ~225px wide at 768). Phones: square portraits, so 3 stacked cards aren't ~1,650px tall.
  const teamClass = cn(
    "max-sm:[&_article_img]:aspect-square max-sm:[&_article_img]:object-[center_25%]",
    teamCols === 3 && teamCount % 3 === 0 && "sm:[&_.grid]:grid-cols-3",
  );
  return (
    <>
      <Hero ctx={ctx} />
      {renderOrdered(ctx, {
        stats: () => <StatsBlock ctx={ctx} variant="row" className="border-b border-t-border bg-t-bg" />,
        featuredJobs: () => (jobs ? <FeaturedJobs ctx={ctx} take={jobs.count || 6} eyebrow={t(jobs.eyebrow, ctx.lang)} title={jobs.title} className="bg-t-muted" /> : null),
        industries: () => <Industries ctx={ctx} />,
        services: () => <ServicesBlock ctx={ctx} variant="icon" columns={3} className="bg-t-muted" />,
        process: () => <ProcessBlock ctx={ctx} variant="steps" />,
        employersCta: () => <EmployersCta ctx={ctx} />,
        about: () => <AboutBlock ctx={ctx} variant="image-left" className="bg-t-muted" />,
        team: () => <TeamBlock ctx={ctx} variant="card" columns={teamCols} className={teamClass} />,
        // a lone last review on the 2-column tablet row is centred by the shared grid (orphanFreeGrid)
        testimonials: () => <TestimonialsBlock ctx={ctx} variant="grid" columns={reviewCols} take={reviewTake} className="bg-t-muted" />,
        faq: () => <FaqBlock ctx={ctx} variant="accordion" />,
        cta: () => <CtaBlock ctx={ctx} variant="banner" />,
        contact: () => <ContactBlock ctx={ctx} layout="split" formKey="contact" />,
      })}
    </>
  );
}

export const components: TemplateComponents = { Layout, Home };
