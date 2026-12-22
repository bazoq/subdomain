/**
 * gym-04 "CrossBox" (#1104)
 * Industrial CrossFit box: concrete-grid surfaces, safety-yellow hazard stripes, square corners,
 * stencil Bebas headings, oversized stat numbers and membership plans drawn as torn ticket cards.
 */
import { ArrowRight, Dumbbell, Phone } from "lucide-react";
import type { TemplateComponents, TemplateLayoutProps, TemplatePageProps } from "@/templates/types";
import { section } from "@/templates/types";
import { heroSection, hoursSection, statsSection } from "@/templates/shared/sections";
import { classesSection, plansSection, transformationsSection } from "@/templates/shared/packs";
import { renderOrdered } from "@/templates/shared/render";
import { badgeLabel, Container, CtaButton, Icon, Img, WhatsAppFloat } from "@/templates/ui";
import { ls, t } from "@/lib/i18n";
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
  GalleryBlock,
  HoursTable,
  SiteFooter,
  SiteHeader,
  StatsBlock,
  TeamBlock,
  TestimonialsBlock,
  sectionData,
} from "@/modules/shared/ui";
import { formatPhone, sitePlace } from "@/modules/shared/ui/contact-info";
import type { HeadingData } from "@/modules/shared/ui/section-types";
import { teamGridSizes } from "@/modules/shared/ui/team-block";
import { PlansGrid } from "@/modules/gym/ui/plans-grid";
import { ClassTimetable } from "@/modules/gym/ui/class-timetable";
import { BmiCalculator } from "@/modules/gym/ui/islands";

/* Stencil section titles. Letter-spacing breaks joined Urdu script, so the tracking is LTR-only. */
const STENCIL = "[&_h2]:uppercase ltr:[&_h2]:tracking-[0.06em]";

/* Safety yellow (#facc15) used as text on the light concrete/white surfaces is ~1.5:1: eyebrows, plan
 * prices, trainer roles, icon glyphs, outline plan buttons and the "today" hours row were barely readable.
 * Inside <main> every shared `text-t-primary` is inked black (yellow stays as fills and chips) and the
 * eyebrows become the template's black stencil tag with yellow type, like the hero tag. The template's own
 * yellow-on-black elements use `text-t-primary!` to keep their colour.
 * Inner-page heroes (gradient variant) faded from yellow into a muddy black corner and had white
 * breadcrumbs on yellow (~1.3:1): they become a flat safety-yellow panel with black breadcrumbs.
 * The dark bands (stats, timetable) keep the yellow: inking them black made the stat numbers black on
 * black (the higher-specificity `.bg-t-dark .text-t-primary` rule restores the brand colour there). */
const MAIN_CLS = cn(
  "flex-1 [&_.text-t-primary]:text-t-fg [&_.bg-t-dark_.text-t-primary]:text-t-primary",
  // The tag sat flush on the title; in Urdu the tall Nastaliq ascenders of the h2 ran into it.
  "[&_.t-eyebrow]:inline-block [&_.t-eyebrow]:bg-t-secondary [&_.t-eyebrow]:px-3 [&_.t-eyebrow]:py-1 [&_.t-eyebrow]:mb-1 rtl:[&_.t-eyebrow]:mb-4",
  // On the dark bands the black tag (and the shared black `text-t-accent` eyebrow) vanished into the band:
  // invert it to a yellow tag with black type.
  "[&_.bg-t-dark_.t-eyebrow]:bg-t-primary [&_.bg-t-dark_.t-eyebrow]:text-t-primary-fg",
  // The crumb links already sit at opacity-80 (inherit tone); a /70 nav colour on top left them at ~4.4:1.
  "[&_section.bg-gradient-to-br]:to-t-primary [&_section.bg-gradient-to-br_nav]:text-t-primary-fg",
  "[&_section.bg-gradient-to-br_nav_[aria-current]]:text-t-primary-fg [&_section.bg-gradient-to-br_nav_a:hover]:text-t-primary-fg",
  // Nastaliq in the 20px-line tag touched its top/bottom edges: give Urdu tags a taller line.
  "rtl:[&_.t-eyebrow]:leading-[1.9] rtl:[&_.t-eyebrow]:py-0.5",
  /* Round 2: the stencil frames and caps buttons were only set on the home blocks, so /plans, /classes,
   * /team, /join, /contact and trainer pages fell back to 1px grey cards, a yellow-framed popular plan and
   * title-case buttons. They are now template-wide. `!`: the .t-card border otherwise wins. Dark bands keep
   * their translucent card (higher specificity). Plan cards keep the dashed "ticket" edge everywhere. */
  "[&_.t-card]:border-2! [&_.t-card]:border-t-secondary!",
  "[&_.bg-t-dark_.t-card]:border-white/15! [&_.bg-t-dark_.t-card]:bg-white/5!",
  "[&_#plans_.t-card]:border-dashed!",
  "[&_.t-btn]:uppercase ltr:[&_.t-btn]:tracking-wider",
  // Bebas card titles (plans, trainers, facilities, classes, BMI) read cramped at 16–20px without tracking.
  "ltr:[&_h3.font-heading]:tracking-[0.04em] [&_#classes_.t-card_h3]:text-lg",
  // Trainer names hovered to safety yellow on white (~1.5:1): keep the ink and underline instead.
  "[&_.t-card_h3_a:hover]:text-t-fg [&_.t-card_h3_a:hover]:underline",
  /* Round 3: the stencil titles were only set on the home blocks, so the page-hero h1 and the section h2 on
   * /plans, /classes, /join, /contact and trainer pages read as cramped Bebas. They are now template-wide. */
  STENCIL,
  // The shared page-hero h1 does not add `uppercase`: inner pages like /contact ("Contact us") and
  // /join ("Book a free trial") displayed mixed case while /plans and /classes were uppercase from data.
  "[&_h1]:uppercase ltr:[&_h1]:tracking-[0.03em]",
  // Timetable day tabs: stencil caps on every page (/classes had title case). The 12px Urdu class count and
  // its gap now come from the shared timetable (rtl:text-xs rtl:mt-0.5).
  "[&_[role=tab]]:uppercase ltr:[&_[role=tab]]:tracking-wider",
  // /join: the form card stretched to the height of the BMI + contact column, leaving a tall empty box.
  "lg:[&_.t-card:has(>form)]:self-start",
  // The map kept the 1px grey card edge next to the 2px black stencil frames.
  "[&_div:has(>div>iframe)]:border-2! [&_div:has(>div>iframe)]:border-t-secondary!",
  // The CTA banner's default wash mixes in the primary: with safety yellow it turned into a muddy olive band
  // on every page. A near-black wash keeps the industrial black/yellow look (white text stays above 7:1).
  "[&_#cta>div.absolute]:bg-t-dark/85!",
  /* Round 4: the shared `.t-eyebrow` now reads `--t-primary-ink` (a darkened yellow, #7d660b) on light
   * sections, which on the template's black tag measured 3.4:1. The tag is black, so the type is the raw
   * safety yellow (~12:1); the dark-band rule above (yellow tag, black type) still wins on specificity. */
  "[&_.t-eyebrow]:text-t-primary",
  /* Round 4: square corners everywhere (brief: "square corners", theme radius none). The shared modules draw
   * pills and icon discs with `rounded-full` regardless of the theme: the "Most popular" badge, plan check
   * discs, trainer specialty chips, the hours "Open now"/"Today" pills, contact/about icon discs, social
   * buttons and the /classes trainer portraits. Decorative glows (pointer-events-none) keep their shape. */
  "[&_.rounded-full:not(.pointer-events-none)]:rounded-none",
  /* Round 4: phones stacked the 4:5 trainer cards one per row (4 trainers ≈ 2,300px of scrolling on home and
   * /team). An even count of cards goes two per row with a compact body; an odd count stays stacked so no
   * half-width orphan is left. Matches team cards only (article.t-card > a > img). */
  "max-sm:[&_.grid:has(>article.t-card>a>img):not(:has(>:last-child:nth-child(odd)))]:grid-cols-2 max-sm:[&_.grid:has(>article.t-card>a>img)]:gap-3",
  "max-sm:[&_.grid>article.t-card:has(>a>img)>div]:p-3 max-sm:[&_.grid>article.t-card:has(>a>img)_h3]:text-base",
  // /classes trainer portraits (now square): the faint 10% yellow ring becomes the 2px black stencil frame.
  "[&_img.ring-4]:ring-2 [&_img.ring-4]:ring-t-secondary",
  // The Urdu CTA title left a one-word last line ("سے") at phone width.
  "[&_#cta_h2]:text-balance",
);

/* ---------- signature: hazard tape + concrete grid ---------- */
function Hazard({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn("h-3 w-full", className)}
      style={{ backgroundImage: "repeating-linear-gradient(45deg, var(--t-primary) 0 12px, var(--t-secondary) 12px 24px)" }}
    />
  );
}

function Concrete({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn("pointer-events-none absolute inset-0 opacity-50", className)}
      style={{
        backgroundImage:
          "repeating-linear-gradient(0deg, var(--t-border) 0 1px, transparent 1px 7px), repeating-linear-gradient(90deg, var(--t-border) 0 1px, transparent 1px 7px)",
      }}
    />
  );
}

/* ---------- Layout ---------- */
function Layout({ ctx, children }: TemplateLayoutProps) {
  return (
    /* Bebas Neue ships a single 400 weight: without font-synthesis:none every font-bold heading, stat and
     * price gets a smeared faux-bold. Barlow (body) has real weights, so only the headings change. */
    <div className="flex min-h-screen flex-col bg-t-bg text-t-fg [font-synthesis:none]">
      <AnnouncementBar ctx={ctx} variant="dark" />
      <SiteHeader
        ctx={ctx}
        variant="dark"
        cta={{ label: { en: "Join now", ur: "ابھی شامل ہوں" }, href: "/join" }}
        // The unlayered .t-btn beats the shared `hidden md:inline-flex`, so the CTA leaked onto phones next to
        // the brand (the drawer has its own full-width CTA). Tracking is LTR-only: it breaks joined Urdu.
        // Drawer (light panel): the active link was safety yellow on off-white (~1.5:1); it becomes a yellow
        // stencil block with black type, and the drawer CTA gets the same caps as every other button.
        className="max-md:[&>div>div>.t-btn]:hidden! [&>div>div>.t-btn]:whitespace-nowrap [&>div>div>.t-btn]:uppercase ltr:[&>div>div>.t-btn]:tracking-wider [&_[role=dialog]_a.text-t-primary]:bg-t-primary [&_[role=dialog]_a.text-t-primary]:text-t-primary-fg [&_[role=dialog]_.t-btn]:uppercase ltr:[&_[role=dialog]_.t-btn]:tracking-wider [&_a>span.font-heading]:text-2xl sm:[&_a>span.font-heading]:text-3xl [&_a>span.font-heading]:uppercase ltr:[&_a>span.font-heading]:tracking-[0.08em] [&_a>span.font-heading]:text-t-primary [&_nav_a]:text-sm [&_nav_a]:font-semibold [&_nav_a]:uppercase ltr:[&_nav_a]:tracking-[0.12em]"
      />
      <Hazard />
      <main id="main" className={MAIN_CLS}>
        {children}
      </main>
      <Hazard />
      {/* Square social buttons, like every other control in the template (the status dot stays round). */}
      <SiteFooter ctx={ctx} variant="dark" className="[&_h3]:text-t-primary [&_a.rounded-full]:rounded-none" />
      <WhatsAppFloat ctx={ctx} />
    </div>
  );
}

/* ---------- Hero: concrete wall, stencil headline, yellow tape ---------- */
function Hero({ ctx }: TemplatePageProps) {
  const h = section(ctx, heroSection);
  if (!h) return null;
  const lang = ctx.lang;
  // Skip badges whose text is empty in this language (an emptied {en:""} object is truthy).
  const badges = (h.badges ?? []).filter((b) => badgeLabel(b.text, lang));
  return (
    <section className="relative overflow-hidden bg-t-muted">
      <Concrete />
      <Container className="relative grid items-center gap-12 py-16 lg:grid-cols-[1.15fr_1fr] lg:py-24">
        <div className="t-fade-up">
          {t(h.eyebrow, lang) ? (
            <span className="inline-block bg-t-secondary px-3 py-1 text-xs font-bold uppercase tracking-[0.3em] text-t-primary! rtl:text-sm rtl:leading-[1.9] rtl:tracking-normal">{t(h.eyebrow, lang)}</span>
          ) : null}
          <h1 className="font-heading mt-6 text-5xl uppercase leading-[0.95] tracking-[0.02em] rtl:leading-[1.5] rtl:tracking-normal sm:text-6xl lg:text-7xl">{t(h.title, lang)}</h1>
          <div className="mt-6 max-w-lg -rotate-1 bg-t-primary px-4 py-2 text-sm font-bold uppercase tracking-wider text-t-primary-fg rtl:rotate-1">
            {sitePlace(ctx).city || ctx.tenant.name}
          </div>
          <p className="mt-6 max-w-xl text-lg leading-8 text-t-muted-fg">{t(h.subtitle, lang)}</p>
          {/* Phones: equal full-width buttons (they stacked at two different widths). */}
          <div className="mt-8 flex flex-wrap gap-3 max-sm:[&>a]:w-full max-sm:[&>a]:justify-center">
            <CtaButton value={h.primaryCta} ctx={ctx} className="t-btn t-btn-primary px-7 py-3.5 text-base font-bold uppercase tracking-widest rtl:tracking-normal" icon={<ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />} />
            <CtaButton value={h.secondaryCta} ctx={ctx} className="t-btn border-2 border-t-secondary px-7 py-3.5 text-base font-bold uppercase tracking-widest text-t-fg hover:bg-t-secondary hover:text-t-secondary-fg rtl:tracking-normal" />
          </div>
          {badges.length ? (
            <ul className="mt-9 flex flex-wrap gap-2">
              {badges.map((b, i) => (
                <li key={i} className="inline-flex items-center gap-2 border-2 border-t-secondary bg-t-card px-3 py-1.5 text-xs font-bold uppercase tracking-wider">
                  <span className="text-t-fg [&_svg]:size-4" aria-hidden="true">
                    <Icon name={b.icon} />
                  </span>
                  {badgeLabel(b.text, lang)}
                </li>
              ))}
            </ul>
          ) : null}
        </div>
        <div className="relative">
          <div className="absolute inset-0 translate-x-3 translate-y-3 border-4 border-t-primary rtl:-translate-x-3" aria-hidden="true" />
          <Img src={h.image} loading="eager" fetchPriority="high" alt="" sizes="(min-width: 1024px) 540px, (min-width: 640px) calc(100vw - 3rem), calc(100vw - 2rem)" crop={4 / 5} className="relative aspect-[4/5] w-full border-4 border-t-secondary object-cover" fallback={<Dumbbell className="size-14 text-t-fg/30" aria-hidden="true" />} />
        </div>
      </Container>
      <Hazard />
    </section>
  );
}

/* ---------- Hours: hazard-framed board ---------- */
function Hours({ ctx, bg }: TemplatePageProps & { bg: string }) {
  const d = section(ctx, hoursSection);
  if (!d || !ctx.settings.hours.length) return null;
  const phone = ctx.settings.contact.phone || ctx.settings.contact.whatsapp;
  return (
    <section id="hours" className={cn("relative overflow-hidden py-16 sm:py-20", bg)}>
      <Concrete />
      <Container className="relative">
        <div className="mx-auto max-w-2xl border-4 border-t-secondary bg-t-card">
          <Hazard />
          <div className="p-6 sm:p-9">
            <HoursTable ctx={ctx} headingLevel="h2" title={t(d.title, ctx.lang)} className="[&_h2]:text-2xl [&_h2]:uppercase ltr:[&_h2]:tracking-[0.08em]" />
            {phone ? (
              <a href={`tel:${phone}`} className="mt-6 inline-flex items-center gap-2 bg-t-secondary px-3 py-1.5 text-xs font-bold uppercase tracking-widest text-t-primary! hover:brightness-125">
                <Phone className="size-3.5" aria-hidden="true" /> <span dir="ltr">{formatPhone(phone)}</span>
              </a>
            ) : null}
          </div>
        </div>
      </Container>
    </section>
  );
}

/* ---------- Contact + body-check ticket ---------- */
const contactSubjects = [
  ls("Drop-in", "ڈراپ اِن سیشن"),
  ls("Membership", "ممبرشپ"),
  ls("Personal training", "پرسنل ٹریننگ"),
  ls("Kids class", "بچوں کی کلاس"),
  ls("Other", "دیگر"),
];

function ContactAndBmi({ ctx, bg, hoursShown }: TemplatePageProps & { bg: string; hoursShown: boolean }) {
  return (
    <div className={bg}>
      {/* form.t-card: outranks the template-wide 2px card frame, so the body-check ticket keeps its 4px edge. */}
      <Container className="pt-16 sm:pt-20 [&_form.t-card]:border-4!">
        <BmiCalculator lang={ctx.lang} ctaHref="/join" className="mx-auto max-w-2xl" />
      </Container>
      {/* The hours board already shows the table on home (and the footer repeats it): no third copy. */}
      <ContactBlock
        ctx={ctx}
        layout="split"
        showHours={!hoursShown}
        subjectOptions={contactSubjects.map((s) => t(s, ctx.lang))}
        className={bg}
      />
    </div>
  );
}

/* ---------- Section tones ----------
 * Light home sections alternate off-white / concrete grey. The order is tenant-controlled and several
 * blocks render nothing when their data is empty (no transformations album here), which left team + about
 * and hours + testimonials on the same tone with a doubled gap. Tones are therefore assigned from the
 * sections that actually render; the dark stats/classes bands and the CTA banner keep their own colour. */
const FIXED_BANDS = new Set(["stats", "classes", "cta"]);
const toneBg = { base: "bg-t-bg", alt: "bg-t-muted" } as const;

/* ---------- Home ---------- */
async function Home({ ctx }: TemplatePageProps) {
  const plans = sectionData<HeadingData>(ctx, plansSection);
  const classes = sectionData<HeadingData>(ctx, classesSection);
  const trans = section(ctx, transformationsSection);
  const transAlbum = trans ? trans.album || "transformations" : "";
  const hoursShown = Boolean(section(ctx, hoursSection) && ctx.settings.hours.length);

  // Same (cached) queries and takes the blocks use, so we know what renders and how many cards there are.
  const id = ctx.tenant.id;
  const [planRows, classRows, teamRows, transRows, reviewRows, faqRows] = await Promise.all([
    getPlans(id),
    getClasses(id),
    getTeam(id, 8),
    trans ? getGallery(id, transAlbum, 12) : Promise.resolve([]),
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
  // The hero is concrete grey, so the first light section after it is off-white.
  const tones: Record<string, string> = {};
  let prev: keyof typeof toneBg = "alt";
  for (const s of ctx.orderedSections) {
    if (!renders[s.key] || FIXED_BANDS.has(s.key)) continue;
    prev = prev === "base" ? "alt" : "base";
    tones[s.key] = toneBg[prev];
  }
  const bg = (key: string) => tones[key] ?? toneBg.base;

  // 4 trainers in a 3-column grid left a lone orphan card: pick the column count that fills the rows.
  const teamCount = teamRows.length;
  const teamColumns = teamCount % 3 === 0 ? 3 : teamCount % 4 === 0 || teamCount === 7 ? 4 : teamCount <= 2 ? 2 : 3;
  // 5 reviews in 3 columns left a half-empty last row: show full rows only (2 or 4 use 2 columns).
  const reviewCount = reviewRows.length;
  const reviewColumns = reviewCount === 2 || reviewCount === 4 ? 2 : 3;
  const reviewTake = reviewColumns === 3 && reviewCount > 3 ? reviewCount - (reviewCount % 3) : 12;

  return (
    <>
      <Hero ctx={ctx} />
      {renderOrdered(ctx, {
        stats: () => (
          <StatsBlock
            ctx={ctx}
            variant="row"
            light
            // Values stay on one LTR line in the Bebas face (Urdu showed "SQ 12,000 / FT" in a serif fallback,
            // and "12,000 SQ FT" wrapped on phones). The shared `divide-x rtl:divide-x-reverse` put a stray line
            // at the outer edge in Urdu and at the end of the first mobile row, so the dividers are drawn here:
            // between the two columns on phones, between all four on desktop.
            className="bg-t-dark [&_dl>div]:border-0 [&_dl>div]:border-white/10 [&_dl>div:nth-child(odd):not(:last-child)]:border-e lg:[&_dl>div:not(:last-child)]:border-e [&_dd]:[font-family:var(--t-font-heading)]! [&_dd]:font-normal [&_dd]:whitespace-nowrap [&_dd]:uppercase [&_dd]:text-t-primary [&_dd]:[direction:ltr] [&_dd]:[unicode-bidi:isolate] [&_dd]:text-3xl sm:[&_dd]:text-5xl xl:[&_dd]:text-6xl"
          />
        ),
        // Card frames and caps buttons come from MAIN_CLS (template-wide since round 2).
        features: () => <FeaturesBlock ctx={ctx} variant="grid" columns={4} className={bg("features")} />,
        plans: () => (
          <PlansGrid
            ctx={ctx}
            heading={plans ?? undefined}
            className={cn(bg("plans"), "[&_h3]:uppercase")}
          />
        ),
        classes: () => (
          <ClassTimetable
            ctx={ctx}
            heading={classes ?? undefined}
            light
            // The dark-band card surface (white/5) is forced in MAIN_CLS: the unlayered .t-card rendered them white.
            className="bg-t-dark"
          />
        ),
        team: () => <TeamBlock ctx={ctx} variant="card" columns={teamColumns} showSpecialties cardSizes={teamCount % 2 === 0 ? teamGridSizes({ lg: teamColumns }) : undefined} className={bg("team")} />,
        transformations: () =>
          trans ? (
            <GalleryBlock
              ctx={ctx}
              album={transAlbum}
              variant="grid"
              columns={4}
              id="transformations"
              heading={{ eyebrow: t(trans.eyebrow, ctx.lang), title: trans.title }}
              className={cn(bg("transformations"), "[&_button]:border-2 [&_button]:border-t-secondary")}
            />
          ) : null,
        about: () => <AboutBlock ctx={ctx} variant="image-left" className={cn(bg("about"), "[&_img]:border-4 [&_img]:border-t-secondary")} />,
        hours: () => <Hours ctx={ctx} bg={bg("hours")} />,
        testimonials: () => (
          <TestimonialsBlock
            ctx={ctx}
            variant="grid"
            columns={reviewColumns}
            take={reviewTake}
            className={bg("testimonials")}
          />
        ),
        faq: () => <FaqBlock ctx={ctx} variant="two-column" className={bg("faq")} />,
        // Over the dark photo wash the black accent button would vanish: always the safety-yellow button
        // (stencil caps come from MAIN_CLS, the near-black wash too).
        cta: () => <CtaBlock ctx={ctx} variant="banner" buttonClassName="t-btn t-btn-primary" />,
        contact: () => <ContactAndBmi ctx={ctx} bg={bg("contact")} hoursShown={hoursShown} />,
      })}
    </>
  );
}

/* ---------- Inner pages (/plans, /classes, /team …): stencil plan names and the home CTA's primary button ---------- */
function PlansPage({ ctx }: TemplatePageProps) {
  return (
    <>
      <h2 className="sr-only">{ctx.lang === "ur" ? "ممبرشپ پلانز" : "Membership plans"}</h2>
      <PlansGrid ctx={ctx} heading={{ eyebrow: undefined, title: undefined }} className="pt-10 [&_h3]:uppercase" />
    </>
  );
}
function PageCta({ ctx }: TemplatePageProps) {
  return <CtaBlock ctx={ctx} variant="banner" buttonClassName="t-btn t-btn-primary" />;
}

export const components: TemplateComponents = { Layout, Home, Plans: PlansPage, Cta: PageCta };
