/**
 * gym-01 "IronPulse" (#1101)
 * Black-and-red strength gym: full-bleed dark hero photo, giant condensed Anton headline cut by
 * a red diagonal band, dark plan cards, dark timetable and a transformations wall.
 */
import { ArrowRight, Dumbbell, Flame, Phone } from "lucide-react";
import type { TemplateComponents, TemplateLayoutProps, TemplatePageProps } from "@/templates/types";
import { section } from "@/templates/types";
import { heroSection, hoursSection } from "@/templates/shared/sections";
import { classesSection, plansSection, transformationsSection } from "@/templates/shared/packs";
import { renderOrdered } from "@/templates/shared/render";
import { badgeLabel, Container, CtaButton, Icon, Img, SmartLink, WhatsAppFloat } from "@/templates/ui";
import { ls, t, ui } from "@/lib/i18n";
import { cn } from "@/lib/utils";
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
import { formatPhone } from "@/modules/shared/ui/contact-info";
import type { HeadingData } from "@/modules/shared/ui/section-types";
import { PlansGrid } from "@/modules/gym/ui/plans-grid";
import { getPlans } from "@/modules/gym/queries";
import { ClassTimetable } from "@/modules/gym/ui/class-timetable";
import { TransformationsGallery } from "@/modules/gym/ui/transformations-gallery";
import { BmiCalculator } from "@/modules/gym/ui/bmi-calculator";

/* ---------- Layout ---------- */
/* Red on near-black. The #dc2626 primary keeps white labels on red fills at AA (4.8:1), but as small text it is only
 * about 4.1:1 on the page and the #161616 bands. Small red text therefore uses a lighter ink, 80% primary + 20% white
 * (4.8:1 or more on #000 to #161616): eyebrows, the shared modules' raw `text-t-primary` (card roles, "View on Google
 * Maps", the hours "today" day name, BMI link) and the hover colours below. Red fills and borders are unchanged. */
const RED_INK = "[--t-primary-ink:color-mix(in_srgb,var(--t-primary)_80%,white)] [&_.text-t-primary]:text-[var(--t-primary-ink)]";

function Layout({ ctx, children }: TemplateLayoutProps) {
  return (
    /* Anton ships a single 400 weight: without font-synthesis:none every font-bold/extrabold heading
     * gets a smeared faux-bold. Inter (body) has real weights, so only the headings change.
     * Page and section headings are uppercase everywhere (home and the shared inner pages alike), so the
     * condensed all-caps voice does not drop to title case on /plans, /classes, /team or /join.
     * Plans grid: with 3 plans the shared grid is 2 columns between sm and lg, which left the third card
     * orphaned at full-row start; it is centred at single-column width instead (home and /plans).
     * The rest of the type keeps the same voice: Anton card titles (h3.font-heading on plans, facilities,
     * trainers, classes and BMI) and every button are uppercase like the hero. Section eyebrows stay brand red
     * and no longer switch to the yellow accent on the dark bands. FAQ questions are Inter h3s and keep
     * their case. */
    <div
      className={cn(
        "flex min-h-screen flex-col bg-t-bg text-t-fg [font-synthesis:none]",
        RED_INK,
        "[&_main_h1]:uppercase [&_main_h2]:uppercase [&_main_h2]:tracking-tight rtl:[&_main_h2]:tracking-normal",
        "[&_main_h3.font-heading]:uppercase [&_main_h3.font-heading]:tracking-wide rtl:[&_main_h3.font-heading]:tracking-normal",
        "[&_.t-btn]:uppercase [&_.t-btn]:tracking-wider rtl:[&_.t-btn]:tracking-normal [&_main_.t-eyebrow]:text-[var(--t-primary-ink)]",
        "sm:max-lg:[&_#plans_.grid>*:last-child:nth-child(odd)]:col-span-2 sm:max-lg:[&_#plans_.grid>*:last-child:nth-child(odd)]:mx-auto sm:max-lg:[&_#plans_.grid>*:last-child:nth-child(odd)]:w-[calc(50%-0.75rem)]",
        // Trainer specialty chips use bg-t-muted, which is almost the card colour (#161616 on #121212) on the
        // dark /team page; the border token gives them a visible pill like the home page's light variant.
        "[&_main_article_li.bg-t-muted]:bg-t-border",
      )}
    >
      <AnnouncementBar ctx={ctx} variant="primary" />
      <SiteHeader
        ctx={ctx}
        variant="dark"
        cta={{ label: { en: "Join now", ur: "ابھی شامل ہوں" }, href: "/join" }}
        className="border-b-2 border-t-primary max-md:[&>div>div>.t-btn]:hidden! [&>div>div>.t-btn]:whitespace-nowrap [&_a>span.font-heading]:uppercase [&_a>span.font-heading]:tracking-wide [&_[role=dialog]_span.font-heading]:uppercase [&_[role=dialog]_span.font-heading]:tracking-wide [&_nav_a]:text-sm [&_nav_a]:font-semibold [&_nav_a]:uppercase [&_nav_a]:tracking-wider rtl:[&_nav_a]:tracking-normal"
     />
      <main id="main" className="flex-1">{children}</main>
      {/* Brand wordmark matches the header: uppercase Anton with open tracking. */}
      <SiteFooter ctx={ctx} variant="dark" className="border-t-2 border-t-primary [&_a>span.font-heading]:uppercase [&_a>span.font-heading]:tracking-wide" />
      <WhatsAppFloat ctx={ctx} />
    </div>
  );
}

/* ---------- Hero: dark photo, giant type, red diagonal ---------- */
function Hero({ ctx }: TemplatePageProps) {
  const h = section(ctx, heroSection);
  if (!h) return null;
  const lang = ctx.lang;
  // Skip badges whose text is empty in this language (an emptied {en:""} object is truthy).
  const badges = (h.badges ?? []).filter((b) => badgeLabel(b.text, lang));
  return (
    <section className="relative overflow-hidden bg-t-dark text-t-dark-fg">
      <Img src={h.image} loading="eager" fetchPriority="high" alt="" className="absolute inset-0 h-full w-full object-cover opacity-45" fallback={<span />} />
      <div className="absolute inset-0 bg-gradient-to-t from-t-dark via-t-dark/80 to-t-dark/40" aria-hidden="true" />
      <div className="absolute inset-x-0 bottom-0 h-20 -skew-y-3 bg-t-primary/90" aria-hidden="true" />
      <Container className="relative py-24 lg:py-36">
        <div className="t-fade-up max-w-3xl">
          {t(h.eyebrow, lang) ? (
            <span className="inline-flex items-center gap-2 bg-t-primary px-3 py-1 text-xs font-bold uppercase tracking-[0.3em] text-t-primary-fg rtl:tracking-normal">
              <Flame className="size-3.5" aria-hidden="true" /> {t(h.eyebrow, lang)}
            </span>
          ) : null}
          <h1 className="font-heading mt-6 text-5xl uppercase leading-[0.9] tracking-tight rtl:leading-[1.4] sm:text-6xl lg:text-8xl">{t(h.title, lang)}</h1>
          <p className="mt-6 max-w-xl text-lg leading-8 text-t-dark-fg/75">{t(h.subtitle, lang)}</p>
          <div className="mt-9 flex flex-wrap gap-3">
            <CtaButton value={h.primaryCta} ctx={ctx} className="t-btn t-btn-primary px-7 py-3.5 text-base font-bold uppercase tracking-wider rtl:tracking-normal" icon={<ArrowRight className="size-4 rtl:rotate-180" />} />
            <CtaButton value={h.secondaryCta} ctx={ctx} className="t-btn border-2 border-t-dark-fg/40 px-7 py-3.5 text-base font-bold uppercase tracking-wider text-t-dark-fg hover:border-t-primary hover:text-[var(--t-primary-ink)] rtl:tracking-normal" />
          </div>
          {badges.length ? (
            <ul className="mt-10 flex flex-wrap gap-3">
              {badges.map((b, i) => (
                <li key={i} className="inline-flex items-center gap-2 border border-t-dark-fg/25 px-3 py-1.5 text-xs font-bold uppercase tracking-wider rtl:tracking-normal">
                  <span className="text-t-primary [&_svg]:size-4" aria-hidden="true">
                    <Icon name={b.icon} />
                  </span>
                  {badgeLabel(b.text, lang)}
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      </Container>
    </section>
  );
}

/* ---------- Stats band + BMI card ---------- */
function StatsAndBmi({ ctx }: TemplatePageProps) {
  return (
    <section id="stats" className="bg-t-dark py-14 text-t-dark-fg sm:py-16">
      <Container className="grid items-center gap-10 lg:grid-cols-[1.35fr_1fr]">
        <StatsBlock
          ctx={ctx}
          variant="row"
          light
          bare
          className="[&_dd]:whitespace-nowrap [&_dd]:[direction:ltr] [&_dd]:text-3xl xl:[&_dd]:text-4xl"
       />
        {/* h2: the band has no section title, so an h3 here followed the hero h1 directly */}
        <BmiCalculator lang={ctx.lang} light ctaHref="/join" headingLevel={2} className="rounded-none border-2 border-t-primary/40!" />
      </Container>
    </section>
  );
}

/* ---------- Hours strip ---------- */
const trainAnytime = ls("Train on your schedule", "اپنے وقت پر ٹریننگ کریں");

function Hours({ ctx }: TemplatePageProps) {
  const d = section(ctx, hoursSection);
  if (!d || !ctx.settings.hours.length) return null;
  const lang = ctx.lang;
  return (
    <section id="hours" className="border-y-2 border-t-primary bg-t-muted py-14 sm:py-16">
      <Container className="grid gap-8 lg:grid-cols-[1fr_0.8fr] lg:items-center">
        <div className="border border-t-border bg-t-card p-6 sm:p-8">
          <HoursTable ctx={ctx} headingLevel="h2" title={t(d.title, lang)} className="[&_h2]:uppercase ltr:[&_h2]:tracking-wide!" />
        </div>
        <div className="flex flex-col gap-4">
          <Dumbbell className="size-9 text-t-primary" aria-hidden="true" />
          <p className="font-heading text-4xl uppercase leading-none tracking-tight sm:text-5xl rtl:leading-tight rtl:tracking-normal">{t(trainAnytime, lang)}</p>
          {ctx.settings.contact.phone ? (
            <a href={`tel:${ctx.settings.contact.phone}`} className="inline-flex items-center gap-2 font-heading text-2xl uppercase tracking-wide hover:text-[var(--t-primary-ink)]">
              <Phone className="size-5 text-t-primary" aria-hidden="true" /> <span dir="ltr">{formatPhone(ctx.settings.contact.phone)}</span>
            </a>
          ) : null}
          <SmartLink href="/join" ctx={ctx} className="t-btn t-btn-primary w-fit px-6 py-3 text-sm font-bold uppercase tracking-wider rtl:tracking-normal">
            {t(ui.bookNow, lang)} <ArrowRight className="size-4 rtl:rotate-180" />
          </SmartLink>
        </div>
      </Container>
    </section>
  );
}

/* ---------- Home ---------- */
/* Phones: the four 4:5 trainer cards stacked one per row took ~2,300px of scroll. Two compact cards per row
 * (smaller padding and type) halve that. Passing a grid class turns off the shared orphan helper, so an odd
 * last card is centred at half width here instead (phone gap 0.75rem, sm–lg gap 1.5rem). */
const TEAM_PHONE_GRID = cn(
  "max-sm:[&_.grid]:grid-cols-2 max-sm:[&_.grid]:gap-3",
  "max-sm:[&_article>div]:p-3 max-sm:[&_article_h3]:text-base max-sm:[&_article_h3]:leading-tight max-sm:[&_article_h3+p]:mt-1 max-sm:[&_article_h3+p]:text-xs",
  "max-sm:[&_article_ul]:mt-2 max-sm:[&_article_ul]:gap-1",
  "max-lg:[&_.grid>*:last-child:nth-child(odd)]:col-span-2 max-lg:[&_.grid>*:last-child:nth-child(odd)]:mx-auto",
  "max-sm:[&_.grid>*:last-child:nth-child(odd)]:w-[calc(50%-0.375rem)] sm:max-lg:[&_.grid>*:last-child:nth-child(odd)]:w-[calc(50%-0.75rem)]",
);

const contactSubjects = [
  ls("Membership", "ممبرشپ"),
  ls("Personal training", "پرسنل ٹریننگ"),
  ls("Group classes", "گروپ کلاسز"),
  ls("Other", "دیگر"),
];

function Home({ ctx }: TemplatePageProps) {
  // The hours strip already shows the full table; do not repeat it inside the contact block.
  const hoursShown = Boolean(section(ctx, hoursSection) && ctx.settings.hours.length);
  const plans = sectionData<HeadingData>(ctx, plansSection);
  const classes = sectionData<HeadingData>(ctx, classesSection);
  const trans = sectionData<HeadingData>(ctx, transformationsSection);
  return (
    <>
      <Hero ctx={ctx} />
      {renderOrdered(ctx, {
        stats: () => <StatsAndBmi ctx={ctx} />,
        features: () => <FeaturesBlock ctx={ctx} variant="grid" columns={4} className="bg-t-bg" />,
        plans: () => <PlansGrid ctx={ctx} heading={plans ?? undefined} light />,
        classes: () => <ClassTimetable ctx={ctx} heading={classes ?? undefined} className="bg-t-muted" />,
        team: () => <TeamBlock ctx={ctx} variant="card" columns={4} showSpecialties light className={TEAM_PHONE_GRID} />,
        transformations: () => <TransformationsGallery ctx={ctx} variant="masonry" columns={3} heading={trans ?? undefined} className="bg-t-bg" />,
        about: () => <AboutBlock ctx={ctx} variant="image-left" className="bg-t-muted [&_img]:rounded-none" />,
        hours: () => <Hours ctx={ctx} />,
        testimonials: () => <Testimonials ctx={ctx} />,
        faq: () => <FaqBlock ctx={ctx} variant="accordion" className="bg-t-bg" />,
        cta: () => <CtaBlock ctx={ctx} variant="banner" />,
        contact: () => <ContactBlock ctx={ctx} layout="split" subjectOptions={contactSubjects.map((o) => t(o, ctx.lang))} showHours={!hoursShown} className="bg-t-muted" />,
      })}
    </>
  );
}

/* ---------- Reviews: the black band with yellow stars (home, and the shared /join page through the slot) ---------- */
function Testimonials({ ctx }: TemplatePageProps) {
  return <TestimonialsBlock ctx={ctx} variant="carousel" light className="bg-t-dark text-t-dark-fg" />;
}

/* ---------- Inner pages: /plans uses the home page's dark band with light plan cards ---------- */
const plansSrTitle = ls("Plans and fees", "پلانز اور فیس");

/* The page hero h1 already names the page, so the band has no visible title; a visually hidden h2 keeps the outline
 * h1 > h2 > h3 (the plan names jumped straight from the h1). No band at all when there are no active plans. */
async function PlansPage({ ctx }: TemplatePageProps) {
  if (!(await getPlans(ctx.tenant.id)).length) return null;
  return (
    <section id="plans" aria-labelledby="plans-sr-title" className="bg-t-dark pb-16 pt-12 text-t-dark-fg sm:pb-20 sm:pt-14">
      <Container>
        <h2 id="plans-sr-title" className="sr-only">{t(plansSrTitle, ctx.lang)}</h2>
        <PlansGrid ctx={ctx} light bare />
      </Container>
    </section>
  );
}

export const components: TemplateComponents = { Layout, Home, Plans: PlansPage, Testimonials };
