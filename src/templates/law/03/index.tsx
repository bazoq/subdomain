/**
 * law-03 "Family Counsel" (#1303)
 * Warm terracotta & cream for family law, inheritance and property disputes. Cream header
 * with serif logo and terracotta CTA, portrait hero with a "confidential first consultation"
 * badge, practice areas with plain-language descriptions, prominent FAQ, warm circle team.
 * Rounded, readable.
 */
import * as React from "react";
import Link from "next/link";
import { ArrowRight, Heart, Lock, Phone } from "lucide-react";
import type { TemplateComponents, TemplateLayoutProps, TemplatePageProps } from "@/templates/types";
import { section } from "@/templates/types";
import { heroSection } from "@/templates/shared/sections";
import { practiceAreasSection } from "@/templates/shared/packs";
import { renderOrdered } from "@/templates/shared/render";
import { Container, CtaButton, Icon, Img, SectionHeading, WhatsAppFloat, badgeLabel } from "@/templates/ui";
import { t, ui, type Lang, type LocalizedString } from "@/lib/i18n";
import { getFaqs, getServices, getTeam, getTestimonials } from "@/modules/shared/queries";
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
import { formatPhone } from "@/modules/shared/ui/contact-info";
import type { HeadingData } from "@/modules/shared/ui/section-types";

/**
 * Contact-form subject choices per language (the chosen label is what the firm receives).
 * Family-practice matters (the brand's focus) rather than a generic civil/criminal list, in plain words. Together they
 * cover every seeded practice area (protection orders and overseas clients included), so no visitor has to pick "Other".
 */
const PRACTICE_SUBJECTS: Record<Lang, string[]> = {
  en: ["Khula / divorce", "Child custody", "Maintenance", "Inheritance", "Family property", "Protection / harassment", "Overseas Pakistani matter", "Other"],
  ur: ["خلع / طلاق", "بچوں کی حوالگی", "نان نفقہ", "وراثت", "خاندانی جائیداد", "تحفظ / ہراسانی", "اوورسیز پاکستانی کا معاملہ", "دیگر"],
};

const CONFIDENTIAL: LocalizedString = { en: "Confidential", ur: "خفیہ" };

/*
 * Header tweaks on top of the shared SiteHeader: serif wordmark in terracotta (semibold). On phones it is slightly
 * smaller so "Family Counsel Associates" is not cut to "Family Counsel …".
 */
const HEADER_CLASS = "[&>div>a>span]:font-semibold [&>div>a>span]:text-t-primary max-sm:[&>div>a>span]:text-lg";

/*
 * Attorney circles: two per phone row when the count is even (the shared 3-column grid stacks them one per row, so six
 * advocates made a ~1,500px column on phones), and more air between rows (the shared gap-6 left a role line almost touching
 * the next portrait). The grid is targeted as `.gap-6` on purpose: a caller class containing "grid" switches off
 * TeamBlock's orphan centring, which we only accept for even counts (no orphan possible in two columns).
 * Portraits shrink to 8rem on phones so two fit side by side even at 320px.
 */
const TEAM_ROW_GAP = "[&_.gap-6]:gap-y-10";
const TEAM_PHONE_2_COL = "max-sm:[&_.gap-6]:grid-cols-2 max-sm:[&_.gap-6]:gap-x-4 max-sm:[&_img]:size-32 max-sm:[&_h3]:text-base";

/* ---------- Layout: cream header, serif logo, terracotta CTA ---------- */
function Layout({ ctx, children }: TemplateLayoutProps) {
  return (
    // overflow-x-clip: the closed mobile drawer sits translated off-canvas inside the header and otherwise widens
    // the page (horizontal scroll on phones). `clip` keeps the sticky header working.
    // rtl: SectionHeading puts its h2/h1 only mt-2 under the eyebrow; tall Nastaliq ascenders ("کہتے") touched the
    // eyebrow in Urdu, so give it more room there.
    <div className="flex min-h-screen flex-col overflow-x-clip rtl:[&_.t-eyebrow+h1]:mt-4 rtl:[&_.t-eyebrow+h2]:mt-4">
      <AnnouncementBar ctx={ctx} variant="primary" />
      <SiteHeader ctx={ctx} variant="light" className={HEADER_CLASS} />
      <main id="main" className="flex-1">{children}</main>
      <SiteFooter ctx={ctx} variant="light" />
      <WhatsAppFloat ctx={ctx} />
    </div>
  );
}

/* ---------- Hero: portrait photo, warm headline, confidential badge ---------- */
function Hero({ ctx }: TemplatePageProps) {
  const h = section(ctx, heroSection);
  if (!h) return null;
  const lang = ctx.lang;
  // hero trust badges: tenant Urdu first, stock English badges translated; emptied badges are dropped
  const [first, ...rest] = (h.badges ?? []).map((b) => ({ icon: b.icon, label: badgeLabel(b.text, lang) })).filter((b) => b.label);
  return (
    <section className="overflow-hidden bg-t-muted">
      <Container className="grid items-center gap-12 py-16 lg:grid-cols-2 lg:py-24">
        <div className="t-fade-up order-2 lg:order-1">
          {first ? (
            <span className="inline-flex items-center gap-2 rounded-full bg-t-accent px-4 py-1.5 text-xs font-bold text-t-accent-fg">
              <span className="[&_svg]:size-4" aria-hidden="true">
                <Icon name={first.icon || "Lock"} />
              </span>
              <bdi>{first.label}</bdi>
            </span>
          ) : null}
          {t(h.eyebrow, lang) ? <span className="mt-5 block text-sm font-semibold text-t-primary">{t(h.eyebrow, lang)}</span> : null}
          <h1 className="font-heading mt-3 text-4xl font-semibold leading-[1.12] text-balance text-t-fg sm:text-5xl lg:text-6xl rtl:leading-[1.7]">{t(h.title, lang)}</h1>
          <p className="mt-6 max-w-xl text-lg leading-8 text-t-muted-fg">{t(h.subtitle, lang)}</p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <CtaButton value={h.primaryCta} ctx={ctx} className="t-btn t-btn-primary" icon={<ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />} />
            <CtaButton value={h.secondaryCta} ctx={ctx} className="t-btn t-btn-ghost text-t-fg" />
          </div>
          {rest.length ? (
            <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2">
              {rest.map((b, i) => (
                <li key={i} className="flex items-center gap-2 text-sm text-t-muted-fg">
                  <span className="text-t-primary [&_svg]:size-4" aria-hidden="true">
                    <Icon name={b.icon} />
                  </span>
                  <bdi>{b.label}</bdi>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
        {/* lg: cap the 4/5 portrait (it was ~585x730 and ran past the fold with the call pill cut off).
            Below lg the image stacks above the text, so it stays landscape 5/4: a 4/5 portrait (448x560 at 768)
            pushed the headline below the fold on tablets. */}
        <div className="relative order-1 mx-auto w-full max-w-md lg:order-2 lg:me-0 lg:max-w-[30rem]">
          <div className="absolute -end-2 -top-2 h-full w-full rounded-[2rem] bg-t-accent/60 sm:-end-4 sm:-top-4" aria-hidden="true" />
          <Img src={h.image} loading="eager" fetchPriority="high" alt="" className="relative aspect-[5/4] w-full rounded-[2rem] object-cover lg:aspect-[4/5]" fallback={<Heart className="size-16 opacity-30" />} />
          {ctx.settings.contact.phone ? (
            <a href={`tel:${ctx.settings.contact.phone.replace(/[^\d+]/g, "")}`} className="absolute -bottom-5 start-6 flex items-center gap-3 rounded-full bg-t-card px-5 py-3 text-sm shadow-lg ring-1 ring-t-border">
              <span className="flex size-9 items-center justify-center rounded-full bg-t-primary text-t-primary-fg" aria-hidden="true">
                <Phone className="size-4" />
              </span>
              <span>
                <span className="block text-xs text-t-muted-fg">{t(ui.callNow, lang)}</span>
                {/* display form "0300 1234567"; the tel: link keeps the digits */}
                <span className="font-semibold text-t-fg" dir="ltr">
                  {formatPhone(ctx.settings.contact.phone)}
                </span>
              </span>
            </a>
          ) : null}
        </div>
      </Container>
    </section>
  );
}

/* ---------- Signature: practice areas in plain language ---------- */
async function PlainPracticeAreas({ ctx }: TemplatePageProps) {
  const d = sectionData<HeadingData>(ctx, practiceAreasSection);
  if (!d) return null;
  const rows = await getServices(ctx.tenant.id, { take: 8 });
  if (!rows.length) return null;
  const lang = ctx.lang;
  return (
    <section id="practice-areas" className="py-16 sm:py-20">
      <Container>
        <SectionHeading eyebrow={d.eyebrow} title={d.title} subtitle={d.subtitle} lang={lang} />
        {/* Two columns from md, not sm: at 640px two cards left a ~150px text column (titles on 3 lines, cards ~350px
            tall). Between md and lg the padding/icon stay compact so the text keeps ~240px. An odd last card spans
            both columns instead of sitting alone. */}
        <ul className="grid gap-5 md:grid-cols-2 md:[&>li:last-child:nth-child(odd)]:col-span-2">
          {rows.map((s) => {
            const name = t(s.name as LocalizedString, lang);
            const summary = t(s.summary as LocalizedString, lang);
            return (
              <li key={s.id}>
                <Link href={`/services/${s.slug}`} className="t-card group flex h-full gap-4 rounded-[1.25rem] p-5 transition sm:gap-5 sm:p-7 md:max-lg:gap-4 md:max-lg:p-6 hover:-translate-y-0.5 hover:shadow-md">
                  <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-t-accent text-t-accent-fg sm:size-14 md:max-lg:size-12 [&_svg]:size-6" aria-hidden="true">
                    <Icon name={s.icon ?? undefined} />
                  </span>
                  {/* a div, not a span: it holds the h3 (a heading is not valid inside phrasing content) */}
                  <div className="min-w-0">
                    <h3 className="font-heading text-xl font-semibold text-t-fg group-hover:text-t-primary">{name}</h3>
                    {summary ? <p className="mt-2 text-base leading-7 text-t-muted-fg">{summary}</p> : null}
                    <span className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-t-primary">
                      {t(ui.readMore, lang)} <ArrowRight className="size-4 transition group-hover:translate-x-1 rtl:rotate-180 rtl:group-hover:-translate-x-1" aria-hidden="true" />
                    </span>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      </Container>
    </section>
  );
}

/* ---------- Home ---------- */
async function Home({ ctx }: TemplatePageProps) {
  // Pick grid columns from the real counts so no card is left alone on the last row
  // (4 attorneys in 3 columns, 5 reviews in 2 columns). Same `take` as the blocks' defaults, so the cached queries are shared.
  const teamCount = (await getTeam(ctx.tenant.id, 8)).length;
  const teamColumns = teamCount === 4 || teamCount >= 7 ? 4 : teamCount <= 2 ? 2 : 3;
  const reviewCount = (await getTestimonials(ctx.tenant.id, 12)).length;
  const reviewTake = reviewCount > 2 && reviewCount % 2 ? reviewCount - 1 : 12;
  // FAQ box: skip it entirely when there are no FAQs (otherwise an empty rounded panel is left behind)
  const faqCount = (await getFaqs(ctx.tenant.id)).length;
  return (
    <>
      <Hero ctx={ctx} />
      {renderOrdered(ctx, {
        practiceAreas: () => <PlainPracticeAreas ctx={ctx} />,
        about: () => <AboutBlock ctx={ctx} variant="image-left" className="bg-t-muted" />,
        stats: () => <StatsBlock ctx={ctx} variant="cards" className="bg-t-bg" />,
        team: () => <TeamBlock ctx={ctx} variant="circle" columns={teamColumns} className={`bg-t-muted ${TEAM_ROW_GAP} ${teamCount % 2 === 0 ? TEAM_PHONE_2_COL : ""}`} />,
        process: () => <ProcessBlock ctx={ctx} variant="timeline" />,
        features: () => <FeaturesBlock ctx={ctx} variant="grid" columns={2} className="bg-t-muted" />,
        testimonials: () => <TestimonialsBlock ctx={ctx} variant="grid" columns={2} take={reviewTake} />,
        faq: () => faqCount > 0 && (
          // smaller top/bottom padding: the neighbouring sections share the page background and the panel is its own
          // block, so full padding doubled the gaps (~145px of empty cream before the CTA card)
          <section id="faq" className="pt-4 pb-8 sm:pt-6 sm:pb-10">
            <Container>
              <div className="rounded-[2rem] bg-t-muted px-6 py-12 sm:px-12">
                {/* `bare` + `withHeading`: FaqBlock's own heading inside this rounded panel (the brief wants the FAQ prominent) */}
                <FaqBlock ctx={ctx} variant="two-column" bare withHeading className="[&_.t-card]:rounded-[1rem]" />
              </div>
            </Container>
          </section>
        ),
        cta: () => <CtaBlock ctx={ctx} variant="card" />,
        contact: () => (
          <div className="relative">
            <div className="absolute inset-x-0 top-0 flex justify-center" aria-hidden="true">
              <span className="-mt-3 inline-flex items-center gap-1.5 rounded-full bg-t-accent px-3 py-1 text-[11px] font-bold text-t-accent-fg">
                <Lock className="size-3" /> {t(CONFIDENTIAL, ctx.lang)}
              </span>
            </div>
            <ContactBlock ctx={ctx} layout="split" formKey="consultation" subjectOptions={PRACTICE_SUBJECTS[ctx.lang === "ur" ? "ur" : "en"]} className="border-t border-t-border lg:[&_div:has(>iframe)]:h-72" />
          </div>
        ),
      })}
    </>
  );
}

export const components: TemplateComponents = { Layout, Home };
