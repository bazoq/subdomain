/**
 * law-02 "Advocate Modern" (#1302)
 * Contemporary minimal black & white with one blue accent for boutique corporate practices.
 * Minimal header with wordmark and black CTA, typographic hero with a huge headline and a
 * blue accent line, practice areas as a numbered list, attorneys as wide cards.
 * Generous whitespace, small corners.
 */
import * as React from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import type { TemplateComponents, TemplateLayoutProps, TemplatePageProps } from "@/templates/types";
import { section } from "@/templates/types";
import { heroSection } from "@/templates/shared/sections";
import { practiceAreasSection } from "@/templates/shared/packs";
import { renderOrdered } from "@/templates/shared/render";
import { Container, CtaButton, Icon, Img, SectionHeading, WhatsAppFloat, badgeLabel } from "@/templates/ui";
import { t, type LocalizedString } from "@/lib/i18n";
import { getServices } from "@/modules/shared/queries";
import {
  AboutBlock,
  AnnouncementBar,
  ContactBlock,
  CtaBlock,
  FaqBlock,
  FeaturesBlock,
  ProcessBlock,
  SiteFooter,
  SiteHeader,
  StatsBlock,
  TeamBlock,
  TestimonialsBlock,
  sectionData,
} from "@/modules/shared/ui";
import type { HeadingData } from "@/modules/shared/ui/section-types";

/**
 * Fallback contact-form subjects per language, for a firm that has no practice areas yet (the chosen label is what
 * the firm receives). Normally the home form lists the firm's own practice areas plus "Other".
 */
const PRACTICE_SUBJECTS: Record<"en" | "ur", string[]> = {
  en: ["Civil", "Criminal", "Family", "Property", "Corporate", "Other"],
  ur: ["دیوانی", "فوجداری", "خاندانی", "جائیداد", "کارپوریٹ", "دیگر"],
};
const OTHER_SUBJECT: Record<"en" | "ur", string> = { en: "Other", ur: "دیگر" };

/** One shared options object: React `cache` keys on argument identity, so the practice list and the form share one read. */
const PRACTICE_QUERY = { take: 10 };

/*
 * Header tweaks on top of the shared SiteHeader:
 * - wordmark: uppercase + wide tracking (narrower on phones);
 *   desktop nav links in small caps (lg only, so the mobile drawer keeps its large tap targets). Letter-spacing breaks Urdu's joined script, so RTL resets the tracking.
 */
const HEADER_CLASS = [
  "border-b-0",
  "[&>div>a>span]:text-sm [&>div>a>span]:uppercase [&>div>a>span]:tracking-[0.08em] sm:[&>div>a>span]:text-lg sm:[&>div>a>span]:tracking-[0.2em]",
  // Syne caps are very wide: once the phone language switch and (at lg) the full nav share the bar, the one-line
  // wordmark was cut to "ADVOCATE MODE…" (320-390px and 1024px). Let it break onto two tight lines instead of an
  // ellipsis, and use a calmer size between lg and xl where the nav takes most of the bar.
  "[&>div>a>span]:whitespace-normal [&>div>a>span]:line-clamp-2 [&>div>a>span]:leading-tight",
  "lg:[&>div>a>span]:text-base lg:[&>div>a>span]:tracking-[0.12em] xl:[&>div>a>span]:text-lg xl:[&>div>a>span]:tracking-[0.2em]",
  "lg:[&_nav_a]:text-xs lg:[&_nav_a]:uppercase lg:[&_nav_a]:tracking-wider",
  // at 1024px "PRACTICE AREAS" and the "Book a consultation" CTA broke onto two lines: keep them on one line and
  // tighten the nav padding until xl
  "lg:[&_nav_a]:whitespace-nowrap lg:max-xl:[&_nav_a]:px-2 [&>div>div>.t-btn]:whitespace-nowrap",
  "rtl:[&>div>a>span]:tracking-normal! lg:rtl:[&_nav_a]:text-sm lg:rtl:[&_nav_a]:tracking-normal",
].join(" ");

/* ---------- Layout: minimal wordmark header, black CTA ---------- */
function Layout({ ctx, children }: TemplateLayoutProps) {
  return (
    // overflow-x-clip: safety net against anything translated off-canvas (e.g. the closed drawer) widening the page
    // on phones; `clip` (not `hidden`) keeps the sticky header working.
    <div className="flex min-h-screen flex-col overflow-x-clip">
      <AnnouncementBar ctx={ctx} variant="dark" />
      <SiteHeader ctx={ctx} variant="light" className={HEADER_CLASS} />
      {/* black/white/blue system: every photo is monochrome (hero, About, attorney portraits, testimonial avatars,
          CTA band), on every page; colour portraits and the sepia CTA photo broke it next to the grayscale hero */}
      <main id="main" className="flex-1 [&_img]:grayscale">{children}</main>
      <SiteFooter ctx={ctx} variant="dark" showHours={false} />
      <WhatsAppFloat ctx={ctx} />
    </div>
  );
}

/* ---------- Hero: typographic, blue accent line ---------- */
function Hero({ ctx }: TemplatePageProps) {
  const h = section(ctx, heroSection);
  if (!h) return null;
  const lang = ctx.lang;
  const ur = lang === "ur";
  // hero trust badges: tenant Urdu first, stock English badges translated; emptied badges are dropped
  const badges = (h.badges ?? []).map((b) => ({ icon: b.icon, label: badgeLabel(b.text, lang) })).filter((b) => b.label);
  return (
    <section className="bg-t-bg">
      <Container className="pb-16 pt-14 sm:pt-20 lg:pb-24 lg:pt-28">
        <div className="t-fade-up max-w-6xl">
          <span className="block h-1 w-16 bg-t-accent" aria-hidden="true" />
          {t(h.eyebrow, lang) ? <span className="mt-6 block text-xs font-semibold uppercase tracking-[0.3em] text-t-muted-fg rtl:text-sm rtl:tracking-normal">{t(h.eyebrow, lang)}</span> : null}
          {/* Syne is very wide (~0.83em per letter): a fixed text-5xl pushed "representation." past the screen on phones and 8xl
              overflowed around 1024px. Size fluidly with the viewport and let long words hyphenate. Urdu Nastaliq
              renders at line-height 2 (globals), so it gets a calmer scale and more room under the eyebrow (its tall
              ascenders touched it). The wrapper is max-w-6xl: at the 6rem cap "representation." is ~1110px wide and broke
              as "representatio / n." inside max-w-5xl. */}
          <h1
            className={
              ur
                ? "font-heading mt-6 text-balance text-4xl font-extrabold text-t-fg sm:text-5xl lg:mt-8 lg:text-7xl"
                : "font-heading mt-4 text-balance text-[clamp(1.5rem,7vw,6rem)] font-extrabold leading-[0.98] tracking-tight text-t-fg hyphens-auto [overflow-wrap:anywhere]"
            }
          >
            {t(h.title, lang)}
          </h1>
        </div>
        <div className="mt-10 grid gap-8 lg:grid-cols-[1fr_auto] lg:items-end">
          <p className="max-w-xl text-pretty text-lg leading-8 text-t-muted-fg">{t(h.subtitle, lang)}</p>
          {/* phones: the two CTAs stack at one full width instead of two ragged widths */}
          <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <CtaButton value={h.primaryCta} ctx={ctx} className="t-btn t-btn-primary" icon={<ArrowUpRight className="size-4 rtl:-scale-x-100" aria-hidden="true" />} />
            <CtaButton value={h.secondaryCta} ctx={ctx} className="t-btn t-btn-outline text-t-fg" />
          </div>
        </div>
        {badges.length ? (
          <ul className="mt-10 flex flex-wrap gap-x-8 gap-y-3 border-t border-t-border pt-6">
            {badges.map((b, i) => (
              <li key={i} className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-t-fg rtl:text-sm rtl:tracking-normal">
                <span className="text-t-accent [&_svg]:size-4" aria-hidden="true">
                  <Icon name={b.icon} />
                </span>
                <bdi>{b.label}</bdi>
              </li>
            ))}
          </ul>
        ) : null}
        {h.image ? <Img src={h.image} loading="eager" fetchPriority="high" alt="" className="mt-12 aspect-video w-full sm:aspect-[21/9] rounded-[var(--t-radius)] object-cover" /> : null}
      </Container>
    </section>
  );
}

/* ---------- Signature: practice areas as a numbered list ---------- */
async function NumberedPracticeAreas({ ctx }: TemplatePageProps) {
  const d = sectionData<HeadingData>(ctx, practiceAreasSection);
  if (!d) return null;
  const rows = await getServices(ctx.tenant.id, PRACTICE_QUERY);
  if (!rows.length) return null;
  const lang = ctx.lang;
  return (
    <section id="practice-areas" className="border-t border-t-border py-16 sm:py-24">
      <Container className="grid gap-10 lg:grid-cols-3">
        <SectionHeading eyebrow={d.eyebrow} title={d.title} subtitle={d.subtitle} align="left" lang={lang} className="mb-0 lg:sticky lg:top-28 lg:self-start" />
        <ol className="lg:col-span-2">
          {rows.map((s, i) => {
            const name = t(s.name as LocalizedString, lang);
            const summary = t(s.summary as LocalizedString, lang);
            return (
              <li key={s.id} className="border-t border-t-border last:border-b">
                <Link href={`/services/${s.slug}`} className="group grid gap-2 py-6 sm:grid-cols-[4rem_1fr_auto] sm:items-baseline sm:gap-6">
                  {/* the <ol> already announces the position: the index number is decoration */}
                  <span className="font-heading text-sm font-bold text-t-accent" aria-hidden="true">{String(i + 1).padStart(2, "0")}</span>
                  <div>
                    {/* h3 under the section's h2, like every other card title on the page (was a bare span) */}
                    <h3 className="font-heading text-2xl font-bold text-t-fg transition group-hover:text-t-accent sm:text-3xl">{name}</h3>
                    {/* Urdu Nastaliq at 14px on 24px lines was cramped: one step larger with 2x line height */}
                    {summary ? <p className="mt-2 max-w-xl text-sm leading-6 text-t-muted-fg rtl:text-base rtl:leading-8">{summary}</p> : null}
                  </div>
                  <ArrowUpRight className="hidden size-6 text-t-muted-fg transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-t-accent sm:block rtl:-scale-x-100 rtl:group-hover:-translate-x-0.5" aria-hidden="true" />
                </Link>
              </li>
            );
          })}
        </ol>
      </Container>
    </section>
  );
}

/* ---------- Home consultation form: subjects are the firm's own practice areas ---------- */
async function ConsultationContact({ ctx }: TemplatePageProps) {
  const lang = ctx.lang === "ur" ? "ur" : "en";
  const rows = await getServices(ctx.tenant.id, PRACTICE_QUERY);
  // the fixed Civil/Criminal/… list had no choice for a tax notice or an overseas matter, and did not match the
  // numbered list above it; the practice-area names do, and follow the firm's edits in admin
  const areas = rows.map((s) => t(s.name as LocalizedString, lang)).filter(Boolean);
  const subjects = areas.length ? [...areas, OTHER_SUBJECT[lang]] : PRACTICE_SUBJECTS[lang];
  return <ContactBlock ctx={ctx} layout="split" formKey="consultation" subjectOptions={subjects} showHours={false} className="border-t border-t-border" />;
}

/* ---------- Home ---------- */
function Home({ ctx }: TemplatePageProps) {
  return (
    <>
      <Hero ctx={ctx} />
      {renderOrdered(ctx, {
        practiceAreas: () => <NumberedPracticeAreas ctx={ctx} />,
        // flat like the hero (the shared shadow-lg read as a floating card in an otherwise flat, hairline-bordered
        // page); the photo is grayscale through <main>, see Layout
        about: () => <AboutBlock ctx={ctx} variant="centered" className="bg-t-muted [&_img]:shadow-none" />,
        // 5xl figures only from lg: on phones "1,200+" ran into the next column of the 2-col grid
        stats: () => <StatsBlock ctx={ctx} variant="row" className="border-y border-t-border bg-t-bg [&_dd]:whitespace-nowrap [&_dd]:font-extrabold [&_dd]:text-t-fg lg:[&_dd]:text-5xl" />,
        // wide cards stack on phones, where a full-width 4:5 portrait made each card ~640px tall (six cards, ~3,900px
        // of scrolling): below sm the photo is a 4:3 head-and-shoulders crop instead
        team: () => <TeamBlock ctx={ctx} variant="wide" showSpecialties className="max-sm:[&_article_img]:aspect-[4/3] max-sm:[&_article_img]:object-[center_20%]" />,
        process: () => <ProcessBlock ctx={ctx} variant="steps" className="bg-t-muted" />,
        // the one-column list used a third of the width at desktop (big empty right side): two columns from md
        features: () => <FeaturesBlock ctx={ctx} variant="list" className="md:[&_ul]:grid md:[&_ul]:max-w-4xl md:[&_ul]:grid-cols-2 md:[&_ul]:gap-x-12 md:[&_ul]:gap-y-8 md:[&_ul>li]:mb-0" />,
        testimonials: () => <TestimonialsBlock ctx={ctx} variant="single" className="border-t border-t-border" />,
        faq: () => <FaqBlock ctx={ctx} variant="accordion" className="bg-t-muted" />,
        cta: () => <CtaBlock ctx={ctx} variant="split" />,
        contact: () => <ConsultationContact ctx={ctx} />,
      })}
    </>
  );
}

export const components: TemplateComponents = { Layout, Home };
