/**
 * gym-03 "Zen Studio" (#1103)
 * Calm yoga & pilates studio: sage and cream, airy spacing, Cormorant serif headings, a single
 * quiet hero CTA, borderless quote testimonials and a hours-plus-body-check wellness panel.
 */
import { ArrowRight, Flower2, Leaf, MapPin } from "lucide-react";
import type { TemplateComponents, TemplateLayoutProps, TemplatePageProps } from "@/templates/types";
import { section } from "@/templates/types";
import { featuresSection, heroSection, hoursSection, statsSection } from "@/templates/shared/sections";
import { classesSection, plansSection, transformationsSection } from "@/templates/shared/packs";
import { renderOrdered } from "@/templates/shared/render";
import { badgeLabel, Container, CtaButton, Icon, Img, WhatsAppFloat } from "@/templates/ui";
import { ls, t } from "@/lib/i18n";
import { gridSizes } from "@/lib/responsive-image";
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
import { sitePlace } from "@/modules/shared/ui/contact-info";
import type { HeadingData } from "@/modules/shared/ui/section-types";
import { PlansGrid } from "@/modules/gym/ui/plans-grid";
import { ClassTimetable } from "@/modules/gym/ui/class-timetable";
import { BmiCalculator } from "@/modules/gym/ui/islands";

const SERIF = "[&_h2]:font-normal [&_h2]:tracking-normal";
const TODAY_TAB_INK = "[&_[role=tab][aria-selected=true]>span.opacity-80]:opacity-100";

/* ---------- Layout ---------- */
function Layout({ ctx, children }: TemplateLayoutProps) {
  return (
    // Cormorant Garamond defaults to old-style figures ("Rs 7,ooo", "IO+", a "3" dropping below the baseline):
    // lining figures keep prices, stats and times level across the whole site.
    // TODAY_TAB_INK: the selected timetable day (home and /classes) dims its 11px "Today" / class-count line to 80%
    // white on the sage primary (4.27:1); full white is 5.6:1 (WCAG AA).
    <div className={`flex min-h-screen flex-col bg-t-bg text-t-fg lining-nums ${TODAY_TAB_INK}`}>
      <AnnouncementBar ctx={ctx} variant="primary" />
      <SiteHeader
        ctx={ctx}
        variant="light"
        cta={{ label: { en: "Book a class", ur: "کلاس بک کریں" }, href: "/join" }}
        // The header CTA is hidden below md (the drawer has its own); `!` because .t-btn beats `hidden`.
        className="border-b-0 bg-t-bg/95 max-md:[&>div>div>.t-btn]:hidden! [&>div>div>.t-btn]:whitespace-nowrap [&_a>span.font-heading]:font-normal [&_a>span.font-heading]:tracking-[0.15em] rtl:[&_a>span.font-heading]:tracking-normal [&_nav_a]:text-sm [&_nav_a]:font-normal [&_nav_a]:tracking-wide"
      />
      {/* Inner pages render shared blocks (page banner, CTA, team/feature headings) with bold serif headings; the
          studio's type is the light Cormorant used on home, so every h1/h2 is set at the regular weight. */}
      <main id="main" className="flex-1 [&_h1]:font-normal [&_h2]:font-normal">{children}</main>
      <SiteFooter ctx={ctx} variant="light" />
      <WhatsAppFloat ctx={ctx} />
    </div>
  );
}

/* ---------- Hero: centred serif headline, one soft image, one CTA ---------- */
function Hero({ ctx }: TemplatePageProps) {
  const h = section(ctx, heroSection);
  if (!h) return null;
  const lang = ctx.lang;
  // Skip badges whose text is empty in this language (an emptied {en:""} object is truthy).
  const badges = (h.badges ?? []).filter((b) => badgeLabel(b.text, lang));
  return (
    <section className="bg-t-bg">
      <Container className="pt-20 pb-16 text-center sm:pt-28 sm:pb-20">
        <div className="t-fade-up mx-auto max-w-3xl">
          <Leaf className="mx-auto size-7 text-t-primary" aria-hidden="true" />
          {t(h.eyebrow, lang) ? <span className="mt-6 block text-xs font-medium uppercase tracking-[0.4em] text-t-muted-fg rtl:text-sm rtl:tracking-normal">{t(h.eyebrow, lang)}</span> : null}
          <h1 className="font-heading mt-6 text-balance text-4xl font-normal leading-[1.15] sm:text-5xl lg:text-6xl">{t(h.title, lang)}</h1>
          <p className="mx-auto mt-6 max-w-xl text-lg leading-8 text-t-muted-fg">{t(h.subtitle, lang)}</p>
          <div className="mt-9 flex flex-col items-center gap-4">
            <CtaButton value={h.primaryCta} ctx={ctx} className="t-btn t-btn-primary px-8 py-3.5 text-base" icon={<ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />} />
            <CtaButton value={h.secondaryCta} ctx={ctx} className="text-sm font-medium text-t-primary underline-offset-4 hover:underline" />
          </div>
        </div>
        <div className="relative mt-16">
          {/* full container width at every breakpoint; the ratio changes at sm (4:3 → 21:9), so no fixed crop */}
          <Img src={h.image} priority sizes={gridSizes({ base: 1 })} alt="" className="aspect-[4/3] w-full rounded-[var(--t-radius)] object-cover sm:aspect-[21/9]" fallback={<Flower2 className="size-14 text-t-primary/40" />} />
        </div>
        {badges.length ? (
          <ul className="mt-10 flex flex-wrap justify-center gap-x-10 gap-y-3 text-sm text-t-muted-fg">
            {badges.map((b, i) => (
              <li key={i} className="inline-flex items-center gap-2">
                <span className="text-t-primary [&_svg]:size-4" aria-hidden="true">
                  <Icon name={b.icon} />
                </span>
                {badgeLabel(b.text, lang)}
              </li>
            ))}
          </ul>
        ) : null}
      </Container>
    </section>
  );
}

/* ---------- Section tones ----------
 * Home sections alternate cream / stone. The order is tenant-controlled and several blocks render
 * nothing when their data is empty (e.g. no transformations album), so the tone is assigned from the
 * sections that actually render instead of being hard-coded per block (which left two cream sections
 * in a row with a doubled gap). */
type Tone = "base" | "alt";
const toneBg: Record<Tone, string> = { base: "bg-t-bg", alt: "bg-t-muted" };

/* ---------- Hours + body check-in, side by side ---------- */
function HoursAndCheckIn({ ctx, tone }: TemplatePageProps & { tone: Tone }) {
  const d = section(ctx, hoursSection);
  if (!d) return null;
  const lang = ctx.lang;
  const hasHours = ctx.settings.hours.length > 0;
  // Same "address, city" line as the contact block (city appended unless the address already names it), in the page language.
  const address = sitePlace(ctx).full;
  // White cards on the stone band; stone cards on the cream band. The BMI form is a .t-card (unlayered
  // CSS), so its background override needs `!`.
  const card = tone === "alt" ? "bg-t-card" : "bg-t-muted";
  const bmiCard = tone === "alt" ? "bg-t-card!" : "bg-t-muted!";
  // Both cards stretch to the row height on lg: a short BMI form beside the tall hours table left a ragged
  // empty block under it.
  return (
    <section id="hours" className={`${toneBg[tone]} py-16 sm:py-24`}>
      <Container className={hasHours ? "grid gap-10 lg:grid-cols-2" : "max-w-2xl"}>
        {hasHours ? (
          <div className={`rounded-[var(--t-radius)] p-7 sm:p-9 ${card}`}>
            <HoursTable ctx={ctx} headingLevel="h2" title={t(d.title, lang)} className="[&_h2]:font-normal [&_h2]:text-xl" />
            {address ? (
              <p className="mt-6 flex items-start gap-2 text-sm text-t-muted-fg">
                <MapPin className="mt-0.5 size-4 shrink-0 text-t-primary" aria-hidden="true" /> <bdi className="rtl:text-right">{address}</bdi>
              </p>
            ) : null}
          </div>
        ) : null}
        <BmiCalculator lang={lang} ctaHref="/join" className={`border-0! ${bmiCard} [&_h3]:font-normal [&_h3]:text-xl`} />
      </Container>
    </section>
  );
}

/* ---------- Home ---------- */
const contactSubjects = [
  ls("Yoga", "یوگا"),
  ls("Pilates", "پیلاٹیز"),
  ls("Meditation", "مراقبہ"),
  ls("Private session", "پرائیویٹ سیشن"),
  ls("Other", "دیگر"),
];

async function Home({ ctx }: TemplatePageProps) {
  const plans = sectionData<HeadingData>(ctx, plansSection);
  const classes = sectionData<HeadingData>(ctx, classesSection);
  const trans = section(ctx, transformationsSection);
  const transAlbum = trans ? trans.album || "transformations" : "";
  const hoursShown = Boolean(section(ctx, hoursSection) && ctx.settings.hours.length);
  const featureCount = sectionData<{ items: unknown[] }>(ctx, featuresSection)?.items?.length ?? 0;

  // Same (cached) queries the blocks run, so we know which data-driven sections render.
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
    features: featureCount > 0,
    plans: planRows.length > 0,
    classes: classRows.length > 0,
    team: teamRows.length > 0,
    transformations: transRows.length > 0,
    about: true,
    hours: Boolean(section(ctx, hoursSection)),
    testimonials: reviewRows.length > 0,
    faq: faqRows.length > 0,
    cta: true,
    contact: true,
  };
  // The hero is cream, so the first section after it sits on the stone band.
  const tones: Record<string, Tone> = {};
  let n = 0;
  for (const s of ctx.orderedSections) if (renders[s.key]) tones[s.key] = n++ % 2 ? "base" : "alt";
  const bg = (key: string) => toneBg[tones[key] ?? "base"];

  return (
    <>
      <Hero ctx={ctx} />
      {renderOrdered(ctx, {
        stats: () => (
          <StatsBlock
            ctx={ctx}
            variant="row"
            // The shared row dividers (`divide-x rtl:divide-x-reverse`, logical borders) put a stray line at
            // the outer edge in Urdu and at the end of the first mobile row. Draw them here instead: between
            // the two columns on phones, between all four on desktop. Values stay on one LTR line.
            className={`${bg("stats")} [&_dl>div]:border-0 [&_dl>div:nth-child(odd):not(:last-child)]:border-e lg:[&_dl>div:not(:last-child)]:border-e [&_dd]:font-normal [&_dd]:whitespace-nowrap [&_dd]:[direction:ltr] [&_dd]:[unicode-bidi:isolate] max-sm:[&_dd]:text-2xl`}
          />
        ),
        // Four facilities fill a 2 x 2 list instead of a narrow column with an empty right half.
        features: () => (
          <FeaturesBlock
            ctx={ctx}
            variant="list"
            className={`${bg("features")} ${SERIF} ${featureCount > 1 ? "sm:[&_ul]:grid sm:[&_ul]:grid-cols-2 sm:[&_ul]:gap-x-10 sm:[&_ul]:gap-y-8 sm:[&_ul>li]:m-0" : ""} [&_h3]:font-semibold`}
          />
        ),
        plans: () => <PlansGrid ctx={ctx} heading={plans ?? undefined} className={`${bg("plans")} ${SERIF} [&_.t-card]:shadow-none [&_h3]:font-normal`} />,
        classes: () => <ClassTimetable ctx={ctx} heading={classes ?? undefined} className={`${bg("classes")} ${SERIF}`} />,
        // Phones stack the photo above the text: the shared 4:5 portrait was ~450px tall per teacher (four
        // teachers = several screens of faces). 4:3 with the focal point near the top keeps the face. The card's
        // flex gap plus the text padding left 40px above the name on phones; the padding alone is enough.
        team: () => (
          <TeamBlock
            ctx={ctx}
            variant="wide"
            columns={2}
            className={`${bg("team")} ${SERIF} max-sm:[&_article]:gap-0 max-sm:[&_article>a:first-child_img]:aspect-[4/3] max-sm:[&_article>a:first-child_img]:object-[center_15%]`}
          />
        ),
        transformations: () =>
          trans ? (
            <GalleryBlock
              ctx={ctx}
              album={transAlbum}
              variant="strip"
              id="transformations"
              heading={{ eyebrow: t(trans.eyebrow, ctx.lang), title: trans.title }}
              className={`${bg("transformations")} ${SERIF}`}
            />
          ) : null,
        about: () => <AboutBlock ctx={ctx} variant="centered" className={`${bg("about")} ${SERIF}`} />,
        hours: () => <HoursAndCheckIn ctx={ctx} tone={tones.hours ?? "alt"} />,
        testimonials: () => <Testimonials ctx={ctx} bg={bg("testimonials")} />,
        faq: () => <FaqBlock ctx={ctx} variant="accordion" className={`${bg("faq")} ${SERIF}`} />,
        // The shared split banner puts white text straight on the photo (no wash), which read as a muddy grey
        // band. A deep-sage wash (strong behind the copy, lighter towards the button) keeps the text readable
        // and the studio palette. The 55% focal point keeps the head of the pinned studio photo's (catalog) teacher
        // and a pendant lamp inside the thin desktop band. The far end fades into the sage primary at 75%: a thinner deep-green wash turned the pale photo into a flat grey
        // block behind the button.
        cta: () => (
          <CtaBlock
            ctx={ctx}
            variant="split"
            overlayClassName="bg-linear-to-r from-t-secondary/90 via-t-secondary/75 to-t-primary/75 rtl:bg-linear-to-l max-sm:via-t-secondary/80 max-sm:to-t-primary/80"
            className={`${bg("cta")} ${SERIF} [&_img]:object-[center_55%]`}
          />
        ),
        contact: () => (
          <ContactBlock
            ctx={ctx}
            layout="stacked"
            subjectOptions={contactSubjects.map((o) => t(o, ctx.lang))}
            // The hours card and the footer already show the timetable; do not add a third copy.
            showHours={!hoursShown}
            className={`${bg("contact")} ${SERIF}`}
          />
        ),
      })}
    </>
  );
}

/* ---------- Reviews: borderless serif quotes (home, and the shared /join page through the slot) ----------
 * Brief: testimonials as quotes. The shared card is a .t-card (unlayered CSS), so the borderless overrides need `!`.
 * The serif quote font is Latin-only; Urdu keeps the Nastaliq body font. /join used the stock carousel (bordered
 * cards, 8px dots below the 24px touch-target minimum); it now ends like home, on the stone band. */
function Testimonials({ ctx, bg = toneBg.alt }: TemplatePageProps & { bg?: string }) {
  return (
    <TestimonialsBlock
      ctx={ctx}
      variant="masonry"
      columns={2}
      className={`${bg} ${SERIF} [&_figure]:rounded-none! [&_figure]:border-x-0! [&_figure]:border-b-0! [&_figure]:border-t! [&_figure]:border-t-border! [&_figure]:bg-transparent! [&_figure]:px-0! [&_figure]:shadow-none! ltr:[&_blockquote]:font-heading ltr:[&_blockquote]:text-xl ltr:[&_blockquote]:leading-[1.45]`}
    />
  );
}

/* ---------- Inner pages (/plans, /classes, /team …): the home page's serif plans and sage split CTA ---------- */
const plansSrTitle = ls("Plans and fees", "پلانز اور فیس");

/* The page hero h1 already names the page, so the grid has no visible title; a visually hidden h2 keeps the outline
 * h1 > h2 > h3 (the plan names jumped straight from the h1). No section at all when there are no active plans. */
async function PlansPage({ ctx }: TemplatePageProps) {
  if (!(await getPlans(ctx.tenant.id)).length) return null;
  return (
    <section id="plans" aria-labelledby="plans-sr-title" className="pt-10 pb-16 sm:pt-14 sm:pb-20">
      <Container>
        <h2 id="plans-sr-title" className="sr-only">
          {t(plansSrTitle, ctx.lang)}
        </h2>
        <PlansGrid ctx={ctx} bare className="[&_.t-card]:shadow-none [&_h3]:font-normal" />
      </Container>
    </section>
  );
}
function PageCta({ ctx }: TemplatePageProps) {
  return (
    <CtaBlock
      ctx={ctx}
      variant="split"
      overlayClassName="bg-linear-to-r from-t-secondary/90 via-t-secondary/75 to-t-primary/75 rtl:bg-linear-to-l max-sm:via-t-secondary/80 max-sm:to-t-primary/80"
      className={`${SERIF} [&_img]:object-[center_55%]`}
    />
  );
}

export const components: TemplateComponents = { Layout, Home, Plans: PlansPage, Cta: PageCta, Testimonials };
