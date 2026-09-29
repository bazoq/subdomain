/**
 * law-06 "Solo Advocate" (#1306)
 * Personal-brand layout for a single advocate. Simple header that uses the advocate's name
 * (first team member) as the logo with a phone link, big portrait hero with name +
 * credentials and CTAs, about block rendered as a credentials timeline, compact practice
 * areas, testimonials. Clean, maroon accent, medium corners.
 */
import * as React from "react";
import Link from "next/link";
import { ArrowRight, Phone, UserRound } from "lucide-react";
import type { NavItem, TemplateComponents, TemplateLayoutProps, TemplatePageProps } from "@/templates/types";
import { section } from "@/templates/types";
import { aboutSection, heroSection } from "@/templates/shared/sections";
import { practiceAreasSection } from "@/templates/shared/packs";
import { renderOrdered } from "@/templates/shared/render";
import { Container, CtaButton, Icon, Img, RichText, SectionHeading, WhatsAppFloat } from "@/templates/ui";
import { t, type Lang, type LocalizedString } from "@/lib/i18n";
import { getServices, getTeam } from "@/modules/shared/queries";
import {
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
import type { AboutData, HeadingData } from "@/modules/shared/ui/section-types";

/** Contact subject options, per language (they were English in Urdu mode). */
const PRACTICE_SUBJECTS: Record<Lang, string[]> = {
  en: ["Civil", "Criminal", "Family", "Property", "Corporate", "Other"],
  ur: ["دیوانی", "فوجداری", "خاندانی", "جائیداد", "کارپوریٹ", "دیگر"],
};

/** Hero badge texts are plain strings (law pack / catalog); give the known ones an Urdu rendering. */
const BADGE_UR: Record<string, string> = {
  "high court advocates": "ہائی کورٹ کے وکلاء",
  confidential: "خفیہ",
  "confidential advice": "رازدارانہ مشاورت",
  "personally handles every case": "ہر مقدمہ خود دیکھتے ہیں",
};
function badgeText(text: string, lang: Lang) {
  return lang === "ur" ? (BADGE_UR[text.trim().toLowerCase()] ?? text) : text;
}

/** The law pack's nav has no Urdu for "Home" (it stayed English in the Urdu header and drawer); fill it in. */
const NAV_UR: Record<string, string> = { home: "ہوم" };
function localizeNav(nav: NavItem[]): NavItem[] {
  return nav.map((n) => {
    const key = n.label?.en?.trim().toLowerCase() ?? "";
    const label = n.label && !n.label.ur && NAV_UR[key] ? { ...n.label, ur: NAV_UR[key] } : n.label;
    return { ...n, label, children: n.children ? localizeNav(n.children) : n.children };
  });
}

const CALL_LABEL: LocalizedString = { en: "Call", ur: "کال کریں" };

/*
 * Header: the shared light header has `backdrop-blur`, which makes it the containing block of the fixed mobile drawer
 * (the off-canvas panel added ~330px of horizontal scroll on phones). Opaque background, no blur; the closed drawer's
 * shadow is removed so it does not bleed in at the screen edge. Brand and nav links never wrap.
 */
const HEADER_CLS = [
  "bg-t-bg backdrop-blur-none",
  "[&>div>a>span]:font-medium [&>div>a>span]:text-t-primary",
  // the brand keeps its full width next to the desktop nav; on phones it may truncate (its span has `truncate`) so
  // the call icon and the menu button always fit, even at 320px
  "lg:[&>div>a:first-child]:shrink-0 [&>div>nav_a]:whitespace-nowrap",
  // the name is Latin: in Urdu it truncated from the wrong end ("…rrister Ahmed"); resolve its own direction instead
  // one step smaller on phones so the full name still fits beside the call icon (the Urdu page's Latin fallback is wider)
  "[&>div>a:first-child>span]:[unicode-bidi:plaintext] max-sm:[&>div>a:first-child>span]:text-lg",
  "[&_#mobile-nav[aria-hidden=true]>div]:shadow-none",
].join(" ");

/*
 * StatsBlock "row": `divide-x rtl:divide-x-reverse` drew the dividers on the wrong side in Urdu (Tailwind's divide is
 * already logical) and at the row start on the 2-column phone grid. Draw them here: a start border on every item
 * except the first of each row. Values ("25 yrs", "1,200+") are isolated LTR so Urdu does not show "yrs 25" / "+1,200".
 */
const STATS_CLS = [
  "[&_dl>div]:border-0 [&_dl>div]:border-t-border [&_dl>div+div]:border-s max-lg:[&_dl>div:nth-child(odd)]:border-s-0",
  "[&_dd]:[direction:ltr] [&_dd]:[unicode-bidi:isolate]",
].join(" ");

/** The shared testimonial stars use the accent (stone-300 here), which is nearly invisible on white cards. */
const TESTIMONIALS_CLS = "[&_span[role=img]]:text-t-primary";

/*
 * A solo advocate: one centred "About the advocate" card instead of a 2-column grid. On phones the card photo is the
 * same portrait as the hero, so it is cropped to a shorter 4:3 (face kept) instead of a second full-height portrait.
 */
const TEAM_CLS = [
  "[&_.grid]:mx-auto [&_.grid]:max-w-3xl lg:[&_.grid]:grid-cols-1 max-sm:[&_article_img]:aspect-[4/3] max-sm:[&_article_img]:object-[center_20%]",
  // sm+: a 4:5 photo made the card ~280px tall with an empty white block under the short bio; a square photo
  // (face kept) that stretches with the text keeps the card compact
  "sm:[&_article_img]:aspect-square sm:[&_article_img]:object-[center_20%]",
  // English bio/specialties (no Urdu in the data) in RTL: resolve each paragraph's own direction so the full stop
  // is not moved to the front (".Barrister-at-Law …"), and keep it right-aligned with the rest of the card
  "[&_article_p]:[unicode-bidi:plaintext] rtl:[&_article_p]:text-right [&_article_li]:[unicode-bidi:isolate]",
].join(" ");

/*
 * ProcessBlock "timeline": the numbered markers sat off the line (centre ~9px right of it) and poked past the phone
 * gutter. Centre them on the 2px line and indent the list on phones so they stay inside the container.
 */
const PROCESS_CLS = [
  "[&_ol>li>span:first-child]:-start-[calc(3.125rem+1px)] max-sm:[&_ol]:ms-[1.125rem]",
  // the line (the ol's start border) ran on below the last marker, down past the last step's text; mask that tail
  // with the section background so the line ends at the final marker
  "[&_ol>li:last-child]:before:absolute [&_ol>li:last-child]:before:-start-[calc(2rem+2px)] [&_ol>li:last-child]:before:top-9 [&_ol>li:last-child]:before:bottom-0 [&_ol>li:last-child]:before:w-0.5 [&_ol>li:last-child]:before:bg-t-bg",
].join(" ");

/*
 * CtaBlock "card": the shared black/60 scrim let the bookshelf photo's spine lettering show through the heading
 * ("today?" sat on a large white "e"). A deeper, on-brand dark scrim keeps the white text readable.
 */
const CTA_CLS = "[&_img+div]:bg-t-dark/80";

/** The advocate = first active team member (falls back to tenant name). */
async function advocateFor(tenantId: string) {
  const [m] = await getTeam(tenantId, 1);
  return m ?? null;
}

/* ---------- Layout: advocate's name as logo, nav, phone ---------- */
async function Layout({ ctx, children }: TemplateLayoutProps) {
  const adv = await advocateFor(ctx.tenant.id);
  const name = adv?.name ?? ctx.tenant.name;
  const phone = adv?.phone || ctx.settings.contact.phone;
  const navCtx = { ...ctx, nav: localizeNav(ctx.nav) };
  const brandedCtx = adv && !ctx.settings.branding.logoUrl ? { ...navCtx, tenant: { ...ctx.tenant, name } } : navCtx;
  return (
    <div className="flex min-h-screen flex-col overflow-x-clip">
      <AnnouncementBar ctx={ctx} variant="dark" />
      <SiteHeader
        ctx={brandedCtx}
        variant="light"
        cta={null}
        className={HEADER_CLS}
        rightSlot={
          phone ? (
            <>
              {/* phones: the full number does not fit next to the name, so a call icon keeps the phone in the header */}
              <a href={`tel:${phone}`} aria-label={`${t(CALL_LABEL, ctx.lang)} ${phone}`} className="inline-flex size-10 shrink-0 items-center justify-center rounded-[var(--t-radius)] text-t-primary transition hover:bg-t-muted md:hidden">
                <Phone className="size-5" aria-hidden="true" />
              </a>
              <a href={`tel:${phone}`} className="hidden shrink-0 items-center gap-2 whitespace-nowrap rounded-[var(--t-radius)] border border-t-border px-3 py-2 text-sm font-semibold text-t-fg transition hover:border-t-primary hover:text-t-primary md:inline-flex" dir="ltr">
                <Phone className="size-4 text-t-primary" aria-hidden="true" /> {phone}
              </a>
            </>
          ) : null
        }
      />
      <main id="main" className="flex-1">{children}</main>
      <SiteFooter ctx={ctx} variant="dark" />
      <WhatsAppFloat ctx={ctx} />
    </div>
  );
}

/* ---------- Hero: large portrait left, name + credentials right ---------- */
async function Hero({ ctx }: TemplatePageProps) {
  const h = section(ctx, heroSection);
  if (!h) return null;
  const lang = ctx.lang;
  const adv = await advocateFor(ctx.tenant.id);
  // The brief is a personal brand: the advocate's own portrait leads, the generic hero image is the fallback.
  const portrait = adv?.imageUrl || h.image || "";
  const role = t(adv?.role as LocalizedString | undefined, lang);
  return (
    <section className="bg-t-bg">
      <Container className="grid items-center gap-12 py-14 lg:grid-cols-[0.9fr_1.1fr] lg:py-20">
        <div className="relative mx-auto w-full max-w-md lg:max-w-none">
          <div className="absolute -start-2 -top-2 h-full w-full sm:-start-3 sm:-top-3 rounded-[var(--t-radius)] border-2 border-t-primary/40" aria-hidden="true" />
          <Img src={portrait} alt={adv?.name ?? ""} className="relative aspect-[4/5] w-full rounded-[var(--t-radius)] object-cover shadow-xl" fallback={<UserRound className="size-20 opacity-30" aria-hidden="true" />} />
        </div>
        <div className="t-fade-up">
          {t(h.eyebrow, lang) ? <span className="inline-block rounded-[var(--t-radius)] bg-t-primary px-3 py-1 text-xs font-bold uppercase tracking-[0.2em] text-t-primary-fg">{t(h.eyebrow, lang)}</span> : null}
          {/* name and role on their own lines (inline, the long role wrapped with an orphan "Court") */}
          {adv ? (
            <p className="mt-5">
              {/* inline <bdi> inside a block: the Latin name keeps its order but follows the page alignment in Urdu */}
              <span className="font-heading block text-2xl text-t-fg sm:text-3xl">
                <bdi>{adv.name}</bdi>
              </span>
              {role ? <span className="mt-1 block text-sm font-medium text-t-primary sm:text-base">{role}</span> : null}
            </p>
          ) : null}
          <h1 className="font-heading mt-4 text-4xl font-medium leading-[1.1] text-t-fg sm:text-5xl lg:text-6xl">{t(h.title, lang)}</h1>
          <p className="mt-6 max-w-xl text-lg leading-8 text-t-muted-fg">{t(h.subtitle, lang)}</p>
          {h.badges?.length ? (
            <ul className="mt-6 flex flex-wrap gap-2">
              {h.badges.map((b, i) => (
                <li key={i} className="flex items-center gap-2 rounded-[var(--t-radius)] bg-t-muted px-3 py-1.5 text-sm font-medium text-t-fg">
                  <span className="text-t-primary [&_svg]:size-4" aria-hidden="true">
                    <Icon name={b.icon} />
                  </span>
                  {badgeText(b.text, lang)}
                </li>
              ))}
            </ul>
          ) : null}
          <div className="mt-8 flex flex-wrap gap-3">
            <CtaButton value={h.primaryCta} ctx={ctx} className="t-btn t-btn-primary" icon={<ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />} />
            <CtaButton value={h.secondaryCta} ctx={ctx} className="t-btn t-btn-outline text-t-fg" />
          </div>
        </div>
      </Container>
    </section>
  );
}

/* ---------- Signature: about as a credentials timeline ---------- */
function CredentialsTimeline({ ctx }: TemplatePageProps) {
  const d = sectionData<AboutData>(ctx, aboutSection);
  if (!d) return null;
  return (
    <section id="about" className="bg-t-muted py-16 sm:py-20">
      {/* Text + image on one side, the credentials timeline on the other (the image used to sit above the timeline,
          leaving the text column half empty). */}
      <Container className="grid items-center gap-12 lg:grid-cols-2">
        <div>
          <SectionHeading eyebrow={d.eyebrow} title={d.title} align="left" lang={ctx.lang} className="mb-4" />
          <RichText value={d.body} lang={ctx.lang} className="text-t-muted-fg" />
          <div className="mt-8">
            <CtaButton value={d.cta} ctx={ctx} className="t-btn t-btn-outline text-t-fg" />
          </div>
          {d.image ? <Img src={d.image} alt="" className="mt-10 aspect-[3/2] w-full rounded-[var(--t-radius)] object-cover" /> : null}
        </div>
        <div>
          {/* ms-[1.125rem] keeps the 2.25rem markers (centred on the 2px line) inside the container on phones */}
          {d.highlights?.length ? (
            // the line is drawn per item (start border), transparent on the last one, so it ends at the last marker
            // instead of running on past the last credential's text
            <ol className="relative ms-[1.125rem]">
              {d.highlights.map((hl, i) => (
                <li key={i} className="relative border-s-2 border-t-primary/30 pb-8 ps-8 last:border-transparent last:pb-0">
                  <span className="absolute -start-[calc(1.125rem+1px)] top-0 flex size-9 items-center justify-center rounded-full bg-t-primary text-t-primary-fg ring-4 ring-t-muted [&_svg]:size-4" aria-hidden="true">
                    <Icon name={hl.icon} />
                  </span>
                  <p className="font-heading pt-1 text-xl leading-snug text-t-fg">{t(hl.text, ctx.lang)}</p>
                </li>
              ))}
            </ol>
          ) : null}
        </div>
      </Container>
    </section>
  );
}

/* ---------- Signature: compact practice areas ---------- */
async function CompactPracticeAreas({ ctx }: TemplatePageProps) {
  const d = sectionData<HeadingData>(ctx, practiceAreasSection);
  if (!d) return null;
  const rows = await getServices(ctx.tenant.id, { take: 12 });
  if (!rows.length) return null;
  const lang = ctx.lang;
  return (
    <section id="practice-areas" className="py-16 sm:py-20">
      <Container>
        <SectionHeading eyebrow={d.eyebrow} title={d.title} subtitle={d.subtitle} align="left" lang={lang} />
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {rows.map((s) => (
            <li key={s.id}>
              <Link href={`/services/${s.slug}`} className="group flex items-center gap-3 rounded-[var(--t-radius)] border border-t-border bg-t-card px-4 py-3 transition hover:border-t-primary hover:shadow-sm">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-[var(--t-radius)] bg-t-primary/10 text-t-primary [&_svg]:size-4" aria-hidden="true">
                  <Icon name={s.icon ?? undefined} />
                </span>
                <span className="font-heading flex-1 truncate text-lg text-t-fg group-hover:text-t-primary">{t(s.name as LocalizedString, lang)}</span>
                <ArrowRight aria-hidden="true" className="size-4 shrink-0 text-t-muted-fg transition group-hover:translate-x-0.5 group-hover:text-t-primary rtl:rotate-180 rtl:group-hover:-translate-x-0.5" />
              </Link>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}

/* ---------- Home ---------- */
function Home({ ctx }: TemplatePageProps) {
  return (
    <>
      <Hero ctx={ctx} />
      {renderOrdered(ctx, {
        practiceAreas: () => <CompactPracticeAreas ctx={ctx} />,
        about: () => <CredentialsTimeline ctx={ctx} />,
        stats: () => <StatsBlock ctx={ctx} variant="row" className={`border-y border-t-border bg-t-bg ${STATS_CLS}`} />,
        team: () => <TeamBlock ctx={ctx} variant="wide" take={1} showSpecialties className={`bg-t-muted ${TEAM_CLS}`} />,
        process: () => <ProcessBlock ctx={ctx} variant="timeline" className={PROCESS_CLS} />,
        features: () => <FeaturesBlock ctx={ctx} variant="list" className="bg-t-muted" />,
        testimonials: () => <TestimonialsBlock ctx={ctx} variant="carousel" className={TESTIMONIALS_CLS} />,
        faq: () => <FaqBlock ctx={ctx} variant="accordion" className="bg-t-muted" />,
        cta: () => <CtaBlock ctx={ctx} variant="card" className={CTA_CLS} />,
        contact: () => <ContactBlock ctx={ctx} layout="split" formKey="consultation" subjectOptions={PRACTICE_SUBJECTS[ctx.lang]} />,
      })}
    </>
  );
}

export const components: TemplateComponents = { Layout, Home };
