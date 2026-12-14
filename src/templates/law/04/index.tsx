/**
 * law-04 "Corporate Counsel" (#1304)
 * Slate & teal, data-forward layout for corporate, tax and compliance advisory. Slate header
 * with "Book advisory call", split hero with abstract office photo and a stats row, practice
 * areas as table-like cards, process as numbered compliance steps, features rendered as a
 * clients/credentials strip. Formal grid.
 */
import * as React from "react";
import Link from "next/link";
import { ArrowRight, CheckSquare, Building2 } from "lucide-react";
import type { TemplateComponents, TemplateLayoutProps, TemplatePageProps } from "@/templates/types";
import { section } from "@/templates/types";
import { featuresSection, heroSection, processSection, statsSection } from "@/templates/shared/sections";
import { practiceAreasSection } from "@/templates/shared/packs";
import { renderOrdered } from "@/templates/shared/render";
import { Container, CtaButton, Icon, Img, SectionHeading, WhatsAppFloat, badgeLabel } from "@/templates/ui";
import { t, ui, type Lang, type LocalizedString } from "@/lib/i18n";
import { StatValue } from "@/modules/shared/ui/section-blocks";
import { cn } from "@/lib/utils";
import { getServices, getTeam, getTestimonials } from "@/modules/shared/queries";
import {
  AboutBlock,
  AnnouncementBar,
  ContactBlock,
  CtaBlock,
  FaqBlock,
  SiteFooter,
  SiteHeader,
  TeamBlock,
  TestimonialsBlock,
  sectionData,
} from "@/modules/shared/ui";
import type { FeaturesData, HeadingData, ProcessData, StatsData } from "@/modules/shared/ui/section-types";

/** Contact-form subject choices per language (the chosen label is what the firm receives). */
const PRACTICE_SUBJECTS: Record<Lang, string[]> = {
  en: ["Corporate", "Tax", "Compliance", "Contracts", "Employment", "Other"],
  ur: ["کارپوریٹ", "ٹیکس", "کمپلائنس", "معاہدات", "ملازمت", "دیگر"],
};

/*
 * The table-like grids draw their hairlines with `gap-px` over a border-coloured background, so an incomplete last row
 * showed empty grey cells. The last item is stretched over the free columns instead, per breakpoint.
 * (Literal class names so Tailwind can see them.)
 */
const SPAN: Record<"base" | "sm" | "lg", Record<number, string>> = {
  base: { 1: "col-span-1", 2: "col-span-2", 3: "col-span-3", 4: "col-span-4" },
  sm: { 1: "sm:col-span-1", 2: "sm:col-span-2", 3: "sm:col-span-3", 4: "sm:col-span-4" },
  lg: { 1: "lg:col-span-1", 2: "lg:col-span-2", 3: "lg:col-span-3", 4: "lg:col-span-4" },
};
function lastRowSpan(count: number, index: number, cols: Partial<Record<"base" | "sm" | "lg", number>>) {
  if (index !== count - 1) return "";
  const out: string[] = [];
  for (const bp of ["base", "sm", "lg"] as const) {
    const n = cols[bp];
    if (!n || n < 2) continue;
    const rest = count % n;
    // full last row: reset any span set at a smaller breakpoint
    out.push(SPAN[bp][rest === 0 ? 1 : n - rest + 1]);
  }
  return out.join(" ");
}

/*
 * Header tweaks on top of the shared dark SiteHeader:
 * - wordmark in the accent colour (the teal primary is too dark on slate).
 * - the active desktop nav link uses text-t-primary (teal), which is nearly invisible on the slate header; use the
 *   accent. Scoped to the desktop nav (`>div>nav`); the light drawer keeps the primary colour.
 * - focus rings in the bar (not the light drawer) use the accent so they stay visible on slate. The `:focus-visible`
 *   outline rule is unlayered, so this one still needs `!`.
 * (The earlier phone-CTA re-hide and closed-drawer shadow workarounds are gone: `.t-btn` is layered now and the
 * drawer only gets its shadow while open.)
 */
const HEADER_CLASS = [
  "[&>div>a>span]:text-t-accent",
  "[&>div>nav_a[aria-current=page]]:text-t-accent",
  // keyboard focus rings on the slate bar were teal (2.6:1) or slate-on-slate (the CTA: invisible); use the accent
  "[&>.t-container_:is(a,button):focus-visible]:outline-t-accent!",
].join(" ");

/* ---------- Layout: slate header, teal-tinted logo, advisory CTA ---------- */
function Layout({ ctx, children }: TemplateLayoutProps) {
  return (
    // overflow-x-clip: the closed mobile drawer sits translated off-canvas; `clip` keeps the sticky header working.
    <div className="flex min-h-screen flex-col overflow-x-clip">
      <AnnouncementBar ctx={ctx} variant="accent" />
      <SiteHeader ctx={ctx} variant="dark" cta={{ label: { en: "Book advisory call", ur: "مشاورتی کال بک کریں" }, href: "/consultation" }} className={HEADER_CLASS} />
      <main id="main" className="flex-1">{children}</main>
      {/* the teal focus ring on the contact links was 2.6:1 on the slate footer; the accent is clearly visible */}
      <SiteFooter ctx={ctx} variant="dark" className="[&_a:focus-visible]:outline-t-accent!" />
      <WhatsAppFloat ctx={ctx} />
    </div>
  );
}

/** Hero stats row columns: as many cells as stats (max 4), so no empty grey cell is left. */
const HERO_STATS_COLS: Record<number, string> = { 1: "grid-cols-1", 2: "grid-cols-2", 3: "grid-cols-3", 4: "grid-cols-2 sm:grid-cols-4" };

/* ---------- Hero: split with photo + stats row ---------- */
function Hero({ ctx }: TemplatePageProps) {
  const h = section(ctx, heroSection);
  if (!h) return null;
  const lang = ctx.lang;
  const stats = sectionData<StatsData>(ctx, statsSection);
  const statItems = stats?.items?.slice(0, 4) ?? [];
  // hero trust badges: tenant Urdu first, stock English badges translated; emptied badges are dropped
  const badges = (h.badges ?? []).map((b) => ({ icon: b.icon, label: badgeLabel(b.text, lang) })).filter((b) => b.label);
  return (
    <section className="border-b border-t-border bg-t-bg">
      <Container className="grid items-stretch gap-0 lg:grid-cols-2">
        <div className="t-fade-up flex flex-col justify-center py-16 lg:pe-16 lg:py-24">
          {t(h.eyebrow, lang) ? <span className="text-xs font-semibold uppercase tracking-[0.25em] text-t-primary rtl:text-sm rtl:tracking-normal">{t(h.eyebrow, lang)}</span> : null}
          {/* Urdu Nastaliq is much taller: one step smaller with open leading, balanced so no lone word wraps.
              The largest step waits for xl: at lg (1024) the text column is only 416px, and the 60px title took four
              lines there (Urdu too), which pushed the hero to about 1,000px. */}
          <h1
            className={cn(
              "font-heading mt-4 font-semibold tracking-tight text-balance text-t-fg",
              lang === "ur" ? "text-3xl leading-[1.6] sm:text-4xl xl:text-5xl" : "text-4xl leading-[1.1] sm:text-5xl xl:text-6xl",
            )}
          >
            {t(h.title, lang)}
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-8 text-t-muted-fg">{t(h.subtitle, lang)}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            {/* full width on phones, where the two buttons stack: two ragged widths looked unfinished */}
            <CtaButton value={h.primaryCta} ctx={ctx} className="t-btn t-btn-primary max-sm:w-full" icon={<ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />} />
            <CtaButton value={h.secondaryCta} ctx={ctx} className="t-btn t-btn-outline text-t-fg max-sm:w-full" />
          </div>
          {statItems.length ? (
            <dl className={cn("mt-12 grid gap-px border border-t-border bg-t-border", HERO_STATS_COLS[statItems.length])}>
              {statItems.map((s, i) => (
                <div key={i} className="flex flex-col-reverse justify-end bg-t-bg p-4">
                  {/* 12px Nastaliq is hard to read: one step up in Urdu */}
                  <dt className="mt-1 text-xs text-t-muted-fg rtl:text-sm rtl:leading-6">{t(s.label, lang)}</dt>
                  {/* StatValue: "1,200+" stays LTR on Urdu pages; a localized value ("25+ years") shows its Urdu side */}
                  <dd className="font-heading text-2xl font-semibold text-t-primary">
                    <StatValue value={s.value} lang={lang} />
                  </dd>
                </div>
              ))}
            </dl>
          ) : null}
        </div>
        <div className="relative min-h-72 lg:min-h-0">
          <Img src={h.image} loading="eager" fetchPriority="high" alt="" className="h-full w-full object-cover lg:absolute lg:inset-0" fallback={<Building2 className="size-16 opacity-30" aria-hidden="true" />} />
          <div className="absolute inset-0 bg-gradient-to-tr from-t-secondary/70 via-t-secondary/10 to-transparent" aria-hidden="true" />
          {badges.length ? (
            <ul className="absolute bottom-6 start-6 end-6 flex flex-wrap gap-2">
              {badges.map((b, i) => (
                <li key={i} className="flex items-center gap-2 bg-t-bg/95 px-3 py-2 text-xs font-semibold text-t-fg backdrop-blur">
                  <span className="text-t-primary [&_svg]:size-4" aria-hidden="true">
                    <Icon name={b.icon} />
                  </span>
                  <bdi>{b.label}</bdi>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      </Container>
    </section>
  );
}

/* ---------- Signature: practice areas as table-like cards ---------- */
async function TablePracticeAreas({ ctx }: TemplatePageProps) {
  const d = sectionData<HeadingData>(ctx, practiceAreasSection);
  if (!d) return null;
  const rows = await getServices(ctx.tenant.id, { take: 9 });
  if (!rows.length) return null;
  const lang = ctx.lang;
  return (
    <section id="practice-areas" className="py-16 sm:py-20">
      <Container>
        <SectionHeading eyebrow={d.eyebrow} title={d.title} subtitle={d.subtitle} align="left" lang={lang} />
        <div className="grid gap-px border border-t-border bg-t-border sm:grid-cols-2 lg:grid-cols-3">
          {rows.map((s, i) => {
            const name = t(s.name as LocalizedString, lang);
            const summary = t(s.summary as LocalizedString, lang);
            return (
              <Link key={s.id} href={`/services/${s.slug}`} className={cn("group flex flex-col bg-t-card p-6 transition hover:bg-t-muted", lastRowSpan(rows.length, i, { sm: 2, lg: 3 }))}>
                <div className="flex items-center justify-between border-b border-t-border pb-3 text-xs font-semibold uppercase tracking-wider text-t-muted-fg">
                  <span>{String(i + 1).padStart(2, "0")}</span>
                  <span className="text-t-primary [&_svg]:size-4" aria-hidden="true">
                    <Icon name={s.icon ?? undefined} />
                  </span>
                </div>
                <h3 className="font-heading mt-4 text-lg font-semibold text-t-fg group-hover:text-t-primary">{name}</h3>
                {summary ? <p className="mt-2 line-clamp-3 text-sm leading-6 text-t-muted-fg">{summary}</p> : null}
                <span className="mt-auto inline-flex items-center gap-1 pt-4 text-sm font-semibold text-t-primary">
                  {t(ui.viewDetails, lang)} <ArrowRight className="size-4 transition group-hover:translate-x-1 rtl:rotate-180 rtl:group-hover:-translate-x-1" aria-hidden="true" />
                </span>
              </Link>
            );
          })}
        </div>
      </Container>
    </section>
  );
}

/* ---------- Signature: process as compliance steps ---------- */
function ComplianceSteps({ ctx }: TemplatePageProps) {
  const d = sectionData<ProcessData>(ctx, processSection);
  if (!d || !d.steps?.length) return null;
  const n = d.steps.length;
  // 4 (or 8) steps: 4 per row; otherwise rows of 3 (2 on tablets when there are more than 3)
  const lg = n % 4 === 0 ? 4 : Math.min(n, 3);
  const sm = n > 3 ? 2 : n;
  const gridCls = cn(sm === 2 && "sm:grid-cols-2", sm === 3 && "sm:grid-cols-3", lg === 3 && "lg:grid-cols-3", lg === 4 && "lg:grid-cols-4");
  return (
    <section id="process" className="bg-t-dark py-16 text-t-dark-fg sm:py-20">
      <Container>
        <SectionHeading eyebrow={d.eyebrow} title={d.title} align="left" lang={ctx.lang} light />
        <ol className={cn("grid gap-px bg-t-dark-fg/10", gridCls)}>
          {d.steps.map((s, i) => (
            <li key={i} className={cn("bg-t-dark p-6", lastRowSpan(n, i, { sm, lg }))}>
              <div className="flex items-center justify-between">
                <span className="font-heading text-3xl font-semibold text-t-accent">{String(i + 1).padStart(2, "0")}</span>
                <CheckSquare className="size-5 text-t-accent/70" aria-hidden="true" />
              </div>
              <h3 className="font-heading mt-4 flex items-center gap-2 text-lg font-semibold">
                <Icon name={s.icon} className="size-5 shrink-0 text-t-accent" /> {t(s.title, ctx.lang)}
              </h3>
              <p className="mt-2 text-sm leading-6 text-t-dark-fg/70">{t(s.text, ctx.lang)}</p>
            </li>
          ))}
        </ol>
      </Container>
    </section>
  );
}

/* ---------- Signature: features as a clients / credentials strip ---------- */
function CredentialsStrip({ ctx }: TemplatePageProps) {
  const d = sectionData<FeaturesData>(ctx, featuresSection);
  if (!d || !d.items?.length) return null;
  const title = t(d.title, ctx.lang);
  const n = d.items.length;
  const lg = n % 3 === 0 && n % 4 !== 0 ? 3 : 4;
  return (
    <section id="features" className="border-y border-t-border bg-t-muted py-10">
      <Container>
        {/* muted-fg on the muted band was 4.4:1 for 12px text; the darker fg/75 passes AA */}
        {title ? <h2 className="mb-6 text-center text-xs font-semibold uppercase tracking-[0.25em] text-t-fg/75 rtl:text-sm rtl:tracking-normal">{title}</h2> : null}
        {/* 1 column on phones (2 squeezed the text); no truncation, so Urdu Nastaliq is not clipped */}
        <ul className={cn("grid gap-px bg-t-border ring-1 ring-t-border sm:grid-cols-2", lg === 3 ? "lg:grid-cols-3" : "lg:grid-cols-4")}>
          {d.items.map((it, i) => (
            <li key={i} className={cn("flex items-center gap-3 bg-t-bg px-5 py-4", lastRowSpan(n, i, { sm: 2, lg }))}>
              <span className="flex size-10 shrink-0 items-center justify-center bg-t-primary/10 text-t-primary [&_svg]:size-5" aria-hidden="true">
                <Icon name={it.icon} />
              </span>
              <span className="min-w-0">
                <span className="font-heading block text-sm font-semibold text-t-fg rtl:leading-7">{t(it.title, ctx.lang)}</span>
                <span className="block text-xs leading-5 text-t-muted-fg rtl:text-sm rtl:leading-6">{t(it.text, ctx.lang)}</span>
              </span>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}

/* ---------- Signature: stats as data cards ---------- */
function DataStats({ ctx }: TemplatePageProps) {
  const d = sectionData<StatsData>(ctx, statsSection);
  if (!d || !d.items?.length) return null;
  // the hero already shows up to 4 stats; do not repeat the same numbers a second time further down
  if (section(ctx, heroSection) && d.items.length <= 4) return null;
  return (
    <section id="stats" className="bg-t-muted py-16 sm:py-20">
      <Container>
        <dl className={cn("grid gap-5", d.items.length >= 4 ? "grid-cols-2 lg:grid-cols-4" : "grid-cols-2 sm:grid-cols-3")}>
          {d.items.map((it, i) => (
            <div key={i} className="flex flex-col-reverse justify-end border-s-4 border-t-primary bg-t-card p-6 shadow-sm">
              <dt className="mt-2 text-sm text-t-muted-fg">{t(it.label, ctx.lang)}</dt>
              <dd className="font-heading text-4xl font-semibold tracking-tight text-t-fg">
                <StatValue value={it.value} lang={ctx.lang} />
              </dd>
            </div>
          ))}
        </dl>
      </Container>
    </section>
  );
}

/* ---------- Testimonials: a count that fills the grid rows ---------- */
async function ClientReviews({ ctx }: TemplatePageProps) {
  const count = (await getTestimonials(ctx.tenant.id)).length;
  if (!count) return null;
  // 5 reviews in 3 columns left 2 cards on a half-empty last row
  const take = count >= 6 ? 6 : count >= 4 ? 4 : count;
  return <TestimonialsBlock ctx={ctx} variant="grid" take={take} columns={take === 3 || take === 6 ? 3 : 2} />;
}

/* ---------- Attorneys: a count that fills the grid rows ---------- */
/** Columns (and how many attorneys to preview) so the last row is never half empty; /team lists everyone. */
function teamGrid(n: number): { take: number; columns: 2 | 3 | 4 } {
  if (n % 4 === 0) return { take: n, columns: 4 };
  if (n % 3 === 0) return { take: n, columns: 3 };
  if (n === 2) return { take: 2, columns: 2 };
  if (n === 1) return { take: 1, columns: 3 };
  // 5 → 4 in one row, 7 → 6 in two rows of 3
  return n === 5 ? { take: 4, columns: 4 } : { take: 6, columns: 3 };
}

async function Attorneys({ ctx }: TemplatePageProps) {
  // 6 attorneys in 4 columns left 2 cards on a half-empty second row
  const n = (await getTeam(ctx.tenant.id, 8)).length;
  if (!n) return null;
  const { take, columns } = teamGrid(n);
  // phones stack one card per row: 4:5 portraits made six attorneys about 3,600px tall, so crop them landscape
  // there (kept high so faces stay in frame); tablets and up keep the portrait grid
  return (
    <TeamBlock
      ctx={ctx}
      variant="card"
      columns={columns}
      take={take}
      showSpecialties
      className="max-sm:[&_article_img]:aspect-[4/3] max-sm:[&_article_img]:object-[center_20%]"
    />
  );
}

/* ---------- Home ---------- */
function Home({ ctx }: TemplatePageProps) {
  return (
    <>
      <Hero ctx={ctx} />
      {renderOrdered(ctx, {
        practiceAreas: () => <TablePracticeAreas ctx={ctx} />,
        about: () => <AboutBlock ctx={ctx} variant="split" />,
        stats: () => <DataStats ctx={ctx} />,
        team: () => <Attorneys ctx={ctx} />,
        process: () => <ComplianceSteps ctx={ctx} />,
        features: () => <CredentialsStrip ctx={ctx} />,
        testimonials: () => <ClientReviews ctx={ctx} />,
        faq: () => <FaqBlock ctx={ctx} variant="accordion" className="bg-t-muted" />,
        cta: () => <CtaBlock ctx={ctx} variant="banner" />,
        contact: () => <ContactBlock ctx={ctx} layout="split" formKey="consultation" subjectOptions={PRACTICE_SUBJECTS[ctx.lang]} />,
      })}
    </>
  );
}

export const components: TemplateComponents = { Layout, Home };
