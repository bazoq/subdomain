/**
 * gym-02 "FitFam" (#1102)
 * Friendly family gym: bright teal with coral accents, fully rounded shapes, a rounded photo
 * collage hero, circle trainer cards and a BMI-calculator card sitting beside the facilities.
 */
import { ArrowRight, HeartPulse, Sparkles, Users } from "lucide-react";
import type { TemplateComponents, TemplateLayoutProps, TemplatePageProps } from "@/templates/types";
import { section } from "@/templates/types";
import { featuresSection, heroSection, hoursSection, statsSection } from "@/templates/shared/sections";
import { classesSection, plansSection, transformationsSection } from "@/templates/shared/packs";
import { renderOrdered } from "@/templates/shared/render";
import { badgeLabel, Container, CtaButton, Icon, Img, WhatsAppFloat } from "@/templates/ui";
import { ls, t } from "@/lib/i18n";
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
import type { HeadingData } from "@/modules/shared/ui/section-types";
import { PlansGrid } from "@/modules/gym/ui/plans-grid";
import { ClassTimetable } from "@/modules/gym/ui/class-timetable";
import { BmiCalculator } from "@/modules/gym/ui/bmi-calculator";

/* ---------- Layout ---------- */
function Layout({ ctx, children }: TemplateLayoutProps) {
  return (
    <div className="flex min-h-screen flex-col bg-t-bg text-t-fg">
      <AnnouncementBar ctx={ctx} variant="accent" />
      <SiteHeader
        ctx={ctx}
        variant="light"
        cta={{ label: { en: "Free trial", ur: "مفت ٹرائل" }, href: "/join" }}
        className="border-b-0 bg-t-bg/95 shadow-sm max-md:[&>div>div>.t-btn]:hidden! [&>div>div>.t-btn]:whitespace-nowrap [&_.t-btn-primary]:rounded-full [&_.t-btn-primary]:bg-t-accent! [&_.t-btn-primary]:text-t-accent-fg! [&_a>span.font-heading]:text-t-primary [&_nav_a]:rounded-full"
      />
      {/* Inner pages render shared blocks with the theme's card radius; give every card the template's soft 2rem
          radius so /plans, /team, /join etc. match the home page. Urdu: review quotes use leading-relaxed (1.63),
          too tight for Nastaliq (wrapped lines touched), so they get 1.9 on every page. */}
      <main id="main" className="flex-1 [&_.t-card]:rounded-[2rem] rtl:[&_blockquote]:leading-[1.9]">{children}</main>
      <SiteFooter ctx={ctx} variant="dark" />
      <WhatsAppFloat ctx={ctx} />
    </div>
  );
}

/* ---------- Hero: rounded photo collage ---------- */
function Hero({ ctx }: TemplatePageProps) {
  const h = section(ctx, heroSection);
  if (!h) return null;
  const lang = ctx.lang;
  // Skip badges whose text is empty in this language (an emptied {en:""} object is truthy).
  const badges = (h.badges ?? []).filter((b) => badgeLabel(b.text, lang));
  const shots = [h.image, ...(h.slides ?? [])].filter(Boolean).slice(0, 3);
  while (shots.length < 3) shots.push("");
  return (
    <section className="relative overflow-hidden bg-t-muted">
      <div className="pointer-events-none absolute -end-24 -top-24 size-80 rounded-full bg-t-accent/20 blur-2xl" aria-hidden="true" />
      <Container className="relative grid items-center gap-12 py-16 lg:grid-cols-2 lg:py-24">
        <div className="t-fade-up">
          {t(h.eyebrow, lang) ? (
            <span className="inline-flex items-center gap-2 rounded-full bg-t-accent px-4 py-1.5 text-xs font-bold uppercase tracking-widest text-t-accent-fg">
              <Sparkles className="size-3.5" aria-hidden="true" /> {t(h.eyebrow, lang)}
            </span>
          ) : null}
          <h1 className="font-heading mt-6 text-balance text-4xl font-extrabold leading-[1.1] tracking-tight rtl:leading-[1.5] sm:text-5xl lg:text-6xl">{t(h.title, lang)}</h1>
          <p className="mt-5 max-w-xl text-lg leading-8 text-t-muted-fg">{t(h.subtitle, lang)}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <CtaButton value={h.primaryCta} ctx={ctx} className="t-btn t-btn-primary rounded-full px-7 py-3" icon={<ArrowRight className="size-4 rtl:rotate-180" />} />
            <CtaButton value={h.secondaryCta} ctx={ctx} className="t-btn rounded-full bg-t-accent px-7 py-3 text-t-accent-fg hover:brightness-95" />
          </div>
          {badges.length ? (
            <ul className="mt-8 flex flex-wrap gap-2">
              {badges.map((b, i) => (
                <li key={i} className="inline-flex items-center gap-2 rounded-full border border-t-border bg-t-card px-4 py-2 text-sm font-semibold">
                  <span className="text-t-primary [&_svg]:size-4" aria-hidden="true">
                    <Icon name={b.icon} />
                  </span>
                  {badgeLabel(b.text, lang)}
                </li>
              ))}
            </ul>
          ) : null}
        </div>
        {/* Phones and lg+: a wide photo over two smaller ones. On tablets (sm–lg) the collage gets the full container
            width and that stack grew ~850px tall, so there the three shots sit in a single row. */}
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-[2fr_1fr_1fr] sm:items-center lg:grid-cols-2 lg:items-start">
          <Img src={shots[0]} loading="eager" fetchPriority="high" alt="" className="col-span-2 aspect-[16/10] w-full rounded-[2rem] object-cover shadow-sm sm:col-span-1 lg:col-span-2" fallback={<Users className="size-12 text-t-primary/40" />} />
          <Img src={shots[1]} alt="" className="aspect-square w-full rounded-full object-cover shadow-sm" fallback={<HeartPulse className="size-9 text-t-primary/40" />} />
          <Img src={shots[2]} alt="" className="mt-6 aspect-square w-full rounded-[2rem] object-cover shadow-sm sm:mt-0 lg:mt-6" fallback={<Users className="size-9 text-t-primary/40" />} />
        </div>
      </Container>
    </section>
  );
}

/* ---------- Section tones ----------
 * Home sections alternate white / mint. The order is tenant-controlled and several blocks render
 * nothing when their data is empty (e.g. no transformations album), so the tone is assigned from the
 * list of sections that actually render instead of being hard-coded per block. */
type Tone = "base" | "alt";
const toneBg: Record<Tone, string> = { base: "bg-t-bg", alt: "bg-t-muted" };

/* ---------- Facilities + BMI card ---------- */
function FeaturesAndBmi({ ctx, tone }: TemplatePageProps & { tone: Tone }) {
  const count = sectionData<{ items: unknown[] }>(ctx, featuresSection)?.items?.length ?? 0;
  // 4 (or 8) facilities fill a 4-column row; otherwise a 3-column grid avoids a lone orphan card.
  const columns = count > 0 && count % 4 === 0 ? 4 : 3;
  return (
    <div className={toneBg[tone]}>
      <FeaturesBlock ctx={ctx} variant="grid" columns={columns} className="pb-6 [&_.t-card]:rounded-[2rem] [&_span]:rounded-full" />
      <Container className="pb-16 sm:pb-20">
        <BmiCalculator lang={ctx.lang} ctaHref="/join" className="mx-auto max-w-2xl rounded-[2rem] border-t-accent/40 [&_.t-btn]:rounded-full" />
      </Container>
    </div>
  );
}

/* ---------- Hours: rounded card with the ladies-timings note ---------- */
function Hours({ ctx, tone }: TemplatePageProps & { tone: Tone }) {
  const d = section(ctx, hoursSection);
  if (!d || !ctx.settings.hours.length) return null;
  return (
    <section id="hours" className={`${toneBg[tone]} py-16 sm:py-20`}>
      <Container>
        <div className={`mx-auto max-w-xl rounded-[2rem] p-6 shadow-sm sm:p-9 ${tone === "alt" ? "bg-t-card" : "border border-t-border bg-t-muted"}`}>
          <HoursTable ctx={ctx} headingLevel="h2" title={t(d.title, ctx.lang)} className="[&_h2]:text-t-primary" />
        </div>
      </Container>
    </section>
  );
}

/* ---------- Home ---------- */
const contactSubjects = [
  ls("Membership", "ممبرشپ"),
  ls("Group classes", "گروپ کلاسز"),
  ls("Ladies timings", "خواتین کے اوقات"),
  ls("Personal training", "پرسنل ٹریننگ"),
  ls("Other", "دیگر"),
];

async function Home({ ctx }: TemplatePageProps) {
  const plans = sectionData<HeadingData>(ctx, plansSection);
  const classes = sectionData<HeadingData>(ctx, classesSection);
  const trans = section(ctx, transformationsSection);
  const transAlbum = trans ? trans.album || "transformations" : "";
  const hoursShown = Boolean(section(ctx, hoursSection) && ctx.settings.hours.length);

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
  // The hero is mint, so the first section after it is white.
  const tones: Record<string, Tone> = {};
  let n = 0;
  for (const s of ctx.orderedSections) if (renders[s.key]) tones[s.key] = n++ % 2 ? "alt" : "base";
  const bg = (key: string) => toneBg[tones[key] ?? "base"];

  return (
    <>
      <Hero ctx={ctx} />
      {renderOrdered(ctx, {
        stats: () => (
          <StatsBlock
            ctx={ctx}
            variant="cards"
            className={`${bg("stats")} [&_.t-card]:rounded-[2rem] [&_dd]:whitespace-nowrap [&_dd]:[direction:ltr] max-sm:[&_dd]:text-2xl`}
          />
        ),
        features: () => <FeaturesAndBmi ctx={ctx} tone={tones.features ?? "base"} />,
        plans: () => <PlansGrid ctx={ctx} heading={plans ?? undefined} className={`${bg("plans")} [&_.t-btn]:rounded-full [&_.t-card]:rounded-[2rem]`} />,
        classes: () => <ClassTimetable ctx={ctx} heading={classes ?? undefined} className={`${bg("classes")} [&_button]:rounded-full`} />,
        team: () => <TeamBlock ctx={ctx} variant="circle" columns={4} className={bg("team")} />,
        transformations: () =>
          trans ? (
            <GalleryBlock
              ctx={ctx}
              album={transAlbum}
              variant="grid"
              columns={4}
              id="transformations"
              heading={{ eyebrow: t(trans.eyebrow, ctx.lang), title: trans.title }}
              className={`${bg("transformations")} [&_button]:rounded-[2rem]`}
            />
          ) : null,
        about: () => <AboutBlock ctx={ctx} variant="split" className={`${bg("about")} [&_img]:rounded-[2rem]`} />,
        hours: () => <Hours ctx={ctx} tone={tones.hours ?? "alt"} />,
        testimonials: () => <TestimonialsBlock ctx={ctx} variant="carousel" className={`${bg("testimonials")} [&_.t-card]:rounded-[2rem]`} />,
        faq: () => <FaqBlock ctx={ctx} variant="two-column" className={bg("faq")} />,
        cta: () => <CtaBlock ctx={ctx} variant="card" className={`${bg("cta")} [&_.t-btn]:rounded-full [&>div>div]:rounded-[2.5rem]`} />,
        contact: () => (
          <ContactBlock
            ctx={ctx}
            layout="split"
            subjectOptions={contactSubjects.map((o) => t(o, ctx.lang))}
            // The hours card and the footer already show the timetable; do not add a third copy.
            showHours={!hoursShown}
            // lg: the shared split layout gives the map h-full of its column, which pushes it past the
            // section padding into the footer; give it a fixed ratio. The short info column stays in view.
            className={`${bg("contact")} [&_.t-card]:rounded-[2rem] [&_.t-btn]:rounded-full lg:[&_div:has(>iframe)]:aspect-[16/9] lg:[&_div:has(>iframe)]:h-auto lg:[&_div:has(>iframe)]:rounded-[2rem] lg:[&>div>div.grid>div:first-child]:sticky lg:[&>div>div.grid>div:first-child]:top-28 lg:[&>div>div.grid>div:first-child]:self-start`}
          />
        ),
      })}
    </>
  );
}

/* ---------- Inner pages (/plans, /classes, /team …): the home page's rounded plan cards and CTA card ---------- */
function PlansPage({ ctx }: TemplatePageProps) {
  return <PlansGrid ctx={ctx} heading={{ eyebrow: undefined, title: undefined }} className="pt-10 [&_.t-btn]:rounded-full [&_.t-card]:rounded-[2rem]" />;
}
function PageCta({ ctx }: TemplatePageProps) {
  return <CtaBlock ctx={ctx} variant="card" className="[&_.t-btn]:rounded-full [&>div>div]:rounded-[2.5rem]" />;
}

export const components: TemplateComponents = { Layout, Home, Plans: PlansPage, Cta: PageCta };
