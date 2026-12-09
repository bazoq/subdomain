/**
 * gym-05 "Ladies Fit" (#1105)
 * Women-only fitness centre: plum on blush, soft pill shapes, an arched hero portrait, a
 * women-only privacy pill, ladies-only plan framing and a free-trial form under the CTA.
 */
import { ArrowRight, HeartPulse, ShieldCheck, Sparkles } from "lucide-react";
import type { TemplateComponents, TemplateLayoutProps, TemplatePageProps } from "@/templates/types";
import { section } from "@/templates/types";
import { contactSection, heroSection, hoursSection, statsSection } from "@/templates/shared/sections";
import { classesSection, plansSection, transformationsSection } from "@/templates/shared/packs";
import { renderOrdered } from "@/templates/shared/render";
import { badgeLabel, Container, CtaButton, Icon, Img, WhatsAppFloat } from "@/templates/ui";
import { t, type LocalizedString } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { getFaqs, getGallery, getTeam, getTestimonials } from "@/modules/shared/queries";
import { getClasses, getPlans } from "@/modules/gym/queries";
import {
  AboutBlock,
  AnnouncementBar,
  ContactBlock,
  CtaBlock,
  FaqBlock,
  FeaturesBlock,
  HoursTable,
  SiteFooter,
  SiteHeader,
  StatsBlock,
  TeamBlock,
  TestimonialsBlock,
  sectionData,
} from "@/modules/shared/ui";
import type { ContactData, HeadingData } from "@/modules/shared/ui/section-types";
import { PlansGrid } from "@/modules/gym/ui/plans-grid";
import { ClassTimetable } from "@/modules/gym/ui/class-timetable";
import { TransformationsGallery } from "@/modules/gym/ui/transformations-gallery";
import { BmiCalculator } from "@/modules/gym/ui/bmi-calculator";
import { TrialForm } from "@/modules/gym/ui/trial-form";

/** Fixed template badge for the women-only positioning. */
const WOMEN_ONLY: LocalizedString = { en: "Women only · privacy guaranteed", ur: "صرف خواتین · مکمل پرائیویسی" };
const PLANS_SR_TITLE: LocalizedString = { en: "Plans and fees", ur: "پلانز اور فیس" };
const TRIAL_TITLE: LocalizedString = { en: "Claim your free session", ur: "اپنا مفت سیشن بک کریں" };
const TRIAL_TEXT: LocalizedString = {
  en: "Leave your details and our team will confirm your visit on WhatsApp.",
  ur: "اپنی تفصیلات دیں، ہماری ٹیم واٹس ایپ پر آپ کی آمد کنفرم کرے گی۔",
};

/* Header: opaque blush. The unlayered .t-btn beats the shared `hidden md:inline-flex`, so the CTA leaked onto
 * phones next to the brand; it is hidden below md (the drawer has its own full-width CTA). */
const HEADER_CLS = cn(
  "border-b-0 bg-t-muted",
  "max-md:[&>div>div>.t-btn]:hidden! [&>div>div>.t-btn]:shrink-0 [&>div>div>.t-btn]:whitespace-nowrap",
  "[&_.t-btn-primary]:rounded-full [&_a>span.font-heading]:text-t-primary [&_nav_a]:rounded-full [&_nav_a]:font-medium",
);

/* Three plans on the two-column grid (sm to lg) left the third card alone at the start edge of an empty row, on
 * home and on /plans. The odd last card spans the row and is centred at one column's width (gap-6 = 1.5rem).
 * Written out in full so Tailwind can see the classes.
 * (The old `[&_.text-red-600]:text-red-700` is gone: the shared hours pill is red-800 now and form errors use
 * their own colour-mixed red, so nothing on the site matched it any more.) */
const MAIN_CLS = cn(
  "flex-1",
  "sm:max-lg:[&_#plans_.grid>article:last-child:nth-child(odd)]:col-span-2",
  "sm:max-lg:[&_#plans_.grid>article:last-child:nth-child(odd)]:mx-auto",
  "sm:max-lg:[&_#plans_.grid>article:last-child:nth-child(odd)]:w-[calc(50%-0.75rem)]",
);

/* Phones: the footer stacked every link column into one long single-column list (brand, two short link lists,
 * then contact + hours). The link columns now sit side by side; brand and contact keep the full row, and an odd
 * last link column spans the row so it never leaves an empty half. */
const FOOTER_CLS = cn(
  "max-sm:[&>div:first-child]:grid-cols-2 max-sm:[&>div:first-child]:gap-x-6",
  "max-sm:[&>div:first-child>div]:col-span-2",
  "max-sm:[&>div:first-child>nav:last-of-type:nth-of-type(odd)]:col-span-2",
);

/* ---------- Layout ---------- */
function Layout({ ctx, children }: TemplateLayoutProps) {
  return (
    <div className="flex min-h-screen flex-col bg-t-bg text-t-fg">
      <AnnouncementBar ctx={ctx} variant="accent" />
      <SiteHeader ctx={ctx} variant="light" cta={{ label: { en: "Join today", ur: "آج شامل ہوں" }, href: "/join" }} className={HEADER_CLS} />
      <main id="main" className={MAIN_CLS}>
        {children}
      </main>
      <SiteFooter ctx={ctx} variant="dark" className={FOOTER_CLS} />
      <WhatsAppFloat ctx={ctx} />
    </div>
  );
}

/* ---------- Hero: arched portrait + privacy pill ---------- */
function Hero({ ctx }: TemplatePageProps) {
  const h = section(ctx, heroSection);
  if (!h) return null;
  const lang = ctx.lang;
  // Skip badges whose text is empty in this language (an emptied {en:""} object is truthy).
  const badges = (h.badges ?? []).filter((b) => badgeLabel(b.text, lang));
  return (
    <section className="relative overflow-hidden bg-t-bg">
      <div className="pointer-events-none absolute -start-32 top-0 size-96 rounded-full bg-t-accent/40 blur-3xl" aria-hidden="true" />
      <Container className="relative grid items-center gap-12 py-16 lg:grid-cols-[1.05fr_1fr] lg:py-24">
        <div className="t-fade-up">
          {t(h.eyebrow, lang) ? (
            // Letter-spacing pulls joined Urdu script apart, so the tracking is LTR-only.
            <span className="inline-flex items-center gap-2 rounded-full bg-t-accent px-4 py-1.5 text-xs font-bold uppercase tracking-[0.2em] text-t-accent-fg rtl:tracking-normal">
              <Sparkles className="size-3.5" aria-hidden="true" /> {t(h.eyebrow, lang)}
            </span>
          ) : null}
          {/* Balanced lines: "Your space. Your / strength." (and the Urdu "آپ کی جگہ۔ آپ کی / طاقت۔") split the
              second phrase at every width; balanced, each short sentence gets its own line. */}
          <h1 className="font-heading mt-6 text-4xl font-bold leading-[1.1] tracking-tight text-balance rtl:leading-[1.5] rtl:tracking-normal sm:text-5xl lg:text-6xl">{t(h.title, lang)}</h1>
          <p className="mt-5 max-w-xl text-lg leading-8 text-pretty text-t-muted-fg">{t(h.subtitle, lang)}</p>
          {/* Smaller on the narrowest phones so the pill stays on one line at 320px. */}
          <p className="mt-7 inline-flex items-center gap-2 rounded-full border border-t-primary/30 bg-t-muted px-4 py-2 text-sm font-semibold text-t-primary max-[359px]:px-3 max-[359px]:text-xs">
            <ShieldCheck className="size-4 shrink-0" aria-hidden="true" /> {t(WOMEN_ONLY, lang)}
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <CtaButton value={h.primaryCta} ctx={ctx} className="t-btn t-btn-primary rounded-full px-7 py-3" icon={<ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />} />
            <CtaButton value={h.secondaryCta} ctx={ctx} className="t-btn rounded-full border border-t-primary bg-transparent px-7 py-3 text-t-primary hover:bg-t-primary hover:text-t-primary-fg" />
          </div>
          {badges.length ? (
            <ul className="mt-8 flex flex-wrap gap-2">
              {badges.map((b, i) => (
                <li key={i} className="inline-flex items-center gap-2 rounded-full bg-t-muted px-4 py-2 text-sm font-medium">
                  <span className="text-t-primary [&_svg]:size-4" aria-hidden="true">
                    <Icon name={b.icon} />
                  </span>
                  {badgeLabel(b.text, lang)}
                </li>
              ))}
            </ul>
          ) : null}
        </div>
        <div className="relative mx-auto w-full max-w-sm">
          <span className="absolute inset-0 -rotate-3 rounded-[14rem_14rem_2.5rem_2.5rem] bg-t-accent/60 rtl:rotate-3" aria-hidden="true" />
          <Img
            src={h.image}
            loading="eager"
            fetchPriority="high"
            alt=""
            className="relative aspect-[4/5] w-full rounded-[14rem_14rem_2.5rem_2.5rem] object-cover shadow-lg"
            fallback={<HeartPulse className="size-14 text-t-primary/40" aria-hidden="true" />}
          />
        </div>
      </Container>
    </section>
  );
}

/* ---------- Plans with ladies-only framing ---------- */
function Plans({ ctx, heading, bg, srTitle }: TemplatePageProps & { heading?: HeadingData; bg: string; srTitle?: LocalizedString }) {
  return (
    <div className={bg}>
      <Container className="pt-16 text-center sm:pt-20">
        {/* /plans has no visible section title (the page hero h1 already names it), so the plan names (h3) jumped
            straight from the h1: a visually hidden h2 keeps the outline h1 > h2 > h3. */}
        {srTitle ? <h2 className="sr-only">{t(srTitle, ctx.lang)}</h2> : null}
        {/* Less tracking on phones: at 320px the widely spaced caps broke into two ragged lines. */}
        <span className="inline-flex items-center gap-2 rounded-full bg-t-primary px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.1em] text-t-primary-fg max-[359px]:tracking-normal sm:px-4 sm:text-xs rtl:tracking-normal ltr:sm:tracking-[0.2em]">
          <ShieldCheck className="size-3.5 shrink-0" aria-hidden="true" /> {t(WOMEN_ONLY, ctx.lang)}
        </span>
      </Container>
      {/* The pill replaces the grid's top padding: a full py-20 left ~100px of blank space under it. */}
      <PlansGrid ctx={ctx} heading={heading} className={cn(bg, "pt-8 sm:pt-10 [&_.t-btn]:rounded-full [&_.t-card]:rounded-[2rem]")} />
    </div>
  );
}

/* ---------- About + body check ---------- */
function AboutAndBmi({ ctx, bg }: TemplatePageProps & { bg: string }) {
  return (
    <div className={bg}>
      <AboutBlock ctx={ctx} variant="split" className="[&_img]:rounded-[2rem]" />
      <Container className="pb-16 sm:pb-20">
        <BmiCalculator lang={ctx.lang} ctaHref="/join" className="mx-auto max-w-2xl rounded-[2rem] [&_.t-btn]:rounded-full" />
      </Container>
    </div>
  );
}

/* ---------- Hours ---------- */
function Hours({ ctx, bg }: TemplatePageProps & { bg: string }) {
  const d = section(ctx, hoursSection);
  if (!d || !ctx.settings.hours.length) return null;
  return (
    <section id="hours" className={cn("py-16 sm:py-20", bg)}>
      <Container>
        <div className="mx-auto max-w-xl rounded-[2.5rem] bg-t-card p-6 shadow-sm sm:p-9">
          <HoursTable ctx={ctx} headingLevel="h2" title={t(d.title, ctx.lang)} className="[&_h2]:text-t-primary" />
        </div>
      </Container>
    </section>
  );
}

/* ---------- CTA + free-trial form ---------- */
function CtaAndTrial({ ctx, bg }: TemplatePageProps & { bg: string }) {
  return (
    <div className={bg}>
      <CtaBlock ctx={ctx} variant="card" className="[&_.t-btn]:rounded-full [&>div>div]:rounded-[2.5rem]" />
      <Container className="pb-16 sm:pb-20">
        {/* The bare form floated on the page with no surface or label; it now sits on a titled card like /join. */}
        <div className="mx-auto max-w-3xl rounded-[2rem] border border-t-border bg-t-card p-6 shadow-sm sm:p-9">
          <h3 className="font-heading text-xl font-bold text-t-primary">{t(TRIAL_TITLE, ctx.lang)}</h3>
          <p className="mt-1 mb-6 text-sm text-t-muted-fg">{t(TRIAL_TEXT, ctx.lang)}</p>
          <TrialForm ctx={ctx} className="[&_.t-btn]:rounded-full" />
        </div>
      </Container>
    </div>
  );
}

/* ---------- Section tones ----------
 * Light home sections alternate blush-white / blush. The order is tenant-controlled and several blocks render
 * nothing when their data is empty (no transformations album here), and the hard-coded tones put facilities
 * and plans on the same blush with a doubled gap. Tones are assigned from the sections that actually render. */
const toneBg = { base: "bg-t-bg", alt: "bg-t-muted" } as const;
type Tone = keyof typeof toneBg;
/* Stat cards sit on the opposite surface so they stay visible on either tone; `!` because the unlayered
 * .t-card background otherwise wins. */
const statCardOn = { base: "[&_.t-card]:bg-t-muted!", alt: "[&_.t-card]:bg-t-card!" } as const;

/* ---------- Reviews: home and /join (the `Testimonials` slot), so both show the same rounded carousel ----------
 * /join puts it on blush under its blush-white form section, like the stock block it replaces. */
function Testimonials({ ctx, bg = toneBg.alt }: TemplatePageProps & { bg?: string }) {
  return <TestimonialsBlock ctx={ctx} variant="carousel" className={cn(bg, "[&_figure]:rounded-[2rem]")} />;
}

/* ---------- Home ---------- */
async function Home({ ctx }: TemplatePageProps) {
  const plans = sectionData<HeadingData>(ctx, plansSection);
  const classes = sectionData<HeadingData>(ctx, classesSection);
  const trans = sectionData<HeadingData>(ctx, transformationsSection);
  const hoursShown = Boolean(section(ctx, hoursSection) && ctx.settings.hours.length);
  const trialShown = ctx.orderedSections.some((s) => s.key === "cta");

  // Same (cached) queries the blocks use, so we know which sections render.
  const id = ctx.tenant.id;
  const [planRows, classRows, teamRows, transRows, reviewRows, faqRows] = await Promise.all([
    getPlans(id),
    getClasses(id),
    getTeam(id, 8),
    getGallery(id, "transformations", 12),
    getTestimonials(id, 12),
    getFaqs(id),
  ]);
  const renders: Record<string, boolean> = {
    stats: Boolean(sectionData<{ items: unknown[] }>(ctx, statsSection)?.items?.length),
    features: true,
    plans: planRows.length > 0,
    classes: classRows.length > 0,
    team: teamRows.length > 0,
    transformations: transRows.length > 0,
    about: true,
    hours: hoursShown,
    testimonials: reviewRows.length > 0,
    faq: faqRows.length > 0,
    cta: true,
    contact: true,
  };
  // The hero is blush-white, so the first section after it is blush.
  const tones: Record<string, Tone> = {};
  let prev: Tone = "base";
  for (const s of ctx.orderedSections) {
    if (!renders[s.key]) continue;
    prev = prev === "base" ? "alt" : "base";
    tones[s.key] = prev;
  }
  const tone = (key: string): Tone => tones[key] ?? "base";
  const bg = (key: string) => toneBg[tone(key)];

  return (
    <>
      <Hero ctx={ctx} />
      {renderOrdered(ctx, {
        stats: () => (
          <StatsBlock
            ctx={ctx}
            variant="cards"
            // Values are LTR-isolated (in Urdu "12,000 sq ft" read "sq ft 12,000" and "40+" read "+40") and kept on
            // one line: on phones "12,000 sq ft" broke inside the unit, so the value is smaller with less padding.
            className={cn(
              bg("stats"),
              "[&_.t-card]:rounded-[2rem] [&_.t-card]:border-0!",
              statCardOn[tone("stats")],
              "[&_dd]:[direction:ltr] [&_dd]:[unicode-bidi:isolate] [&_dd]:whitespace-nowrap [&_dd]:text-xl max-sm:[&_.t-card]:px-2 sm:[&_dd]:text-4xl",
            )}
          />
        ),
        features: () => <FeaturesBlock ctx={ctx} variant="grid" columns={4} className={cn(bg("features"), "[&_.t-card]:rounded-[2rem] [&_span]:rounded-full")} />,
        plans: () => <Plans ctx={ctx} heading={plans ?? undefined} bg={bg("plans")} />,
        classes: () => <ClassTimetable ctx={ctx} heading={classes ?? undefined} className={cn(bg("classes"), "[&_button]:rounded-full")} />,
        team: () => <TeamBlock ctx={ctx} variant="circle" columns={4} className={bg("team")} />,
        transformations: () => <TransformationsGallery ctx={ctx} variant="grid" columns={3} heading={trans ?? undefined} className={cn(bg("transformations"), "[&_button]:rounded-[2rem]")} />,
        about: () => <AboutAndBmi ctx={ctx} bg={bg("about")} />,
        hours: () => <Hours ctx={ctx} bg={bg("hours")} />,
        testimonials: () => <Testimonials ctx={ctx} bg={bg("testimonials")} />,
        faq: () => <FaqBlock ctx={ctx} variant="accordion" className={bg("faq")} />,
        cta: () => <CtaAndTrial ctx={ctx} bg={bg("cta")} />,
        // The hours card already shows the table on home (and the footer repeats it): no third copy.
        // When the CTA renders, the free-trial form sits right above: a second (contact) form straight after it
        // made home read as two forms in a row. Home then shows the details + map; /contact keeps the form.
        contact: () => (
          <ContactBlock
            ctx={ctx}
            layout="split"
            heading={trialShown ? { ...(sectionData<ContactData>(ctx, contactSection) ?? {}), showForm: false } : undefined}
            showHours={!hoursShown}
            // Form subjects (when the form shows) come from the contact section (catalog `contact.subjects`), the
            // same list /contact uses.
            className={cn(bg("contact"), "[&_.t-card]:rounded-[2rem] [&_.t-btn]:rounded-full")}
          />
        ),
      })}
    </>
  );
}

/* ---------- Inner pages (/plans, /classes, /team …): the women-only pill over the plans and the rounded CTA card ---------- */
function PlansPage({ ctx }: TemplatePageProps) {
  return <Plans ctx={ctx} heading={{}} bg="" srTitle={PLANS_SR_TITLE} />;
}
function PageCta({ ctx }: TemplatePageProps) {
  return <CtaBlock ctx={ctx} variant="card" className="[&_.t-btn]:rounded-full [&>div>div]:rounded-[2.5rem]" />;
}

export const components: TemplateComponents = { Layout, Home, Plans: PlansPage, Cta: PageCta, Testimonials };
