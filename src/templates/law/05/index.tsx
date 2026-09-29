/**
 * law-05 "Justice Dark" (#1305)
 * Dark premium litigation firm: charcoal with gold, Cinzel headings, dramatic photography.
 * Black header with gold logo and minimal nav (phone instead of a button), full-bleed dark
 * courtroom hero with a gold headline and a single CTA, case results in gold, attorneys in
 * dark cards, practice areas as a list with gold numerals. Square corners, gold hairlines.
 */
import * as React from "react";
import Link from "next/link";
import { ArrowRight, Gavel, Phone } from "lucide-react";
import type { TemplateComponents, TemplateLayoutProps, TemplatePageProps } from "@/templates/types";
import { section } from "@/templates/types";
import { heroSection } from "@/templates/shared/sections";
import { practiceAreasSection } from "@/templates/shared/packs";
import { renderOrdered } from "@/templates/shared/render";
import { Container, CtaButton, Icon, SectionHeading, WhatsAppFloat, Img } from "@/templates/ui";
import { t, type Lang, type LocalizedString } from "@/lib/i18n";
import { getServices, getTeam } from "@/modules/shared/queries";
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

/** Contact-form subjects per language (a plain English list showed in Urdu mode). */
const PRACTICE_SUBJECTS: Record<Lang, string[]> = {
  en: ["Civil", "Criminal", "Family", "Property", "Corporate", "Other"],
  ur: ["دیوانی", "فوجداری", "خاندانی", "جائیداد", "کارپوریٹ", "دیگر"],
};

/** Hero badge texts are plain strings (law pack / catalog); give the known ones an Urdu rendering. */
const BADGE_UR: Record<string, string> = {
  "high court advocates": "ہائی کورٹ کے وکلاء",
  confidential: "خفیہ",
  "trial & appellate advocates": "ٹرائل اور اپیل کے وکلاء",
  "confidential consultation": "رازدارانہ مشاورت",
};
function badgeText(text: string, lang: Lang) {
  return lang === "ur" ? (BADGE_UR[text.trim().toLowerCase()] ?? text) : text;
}

/** "+923451234567" → "0345 1234567" for display; the tel: link keeps the international digits. */
function displayPhone(phone: string) {
  const d = phone.replace(/[^\d+]/g, "");
  const m = /^(?:\+92|0092|92)?0?(3\d{2})(\d{7})$/.exec(d);
  return m ? `0${m[1]} ${m[2]}` : phone;
}

/*
 * Header: gold wordmark, small-caps nav. The shared header keeps the closed drawer's shadow off-canvas,
 * which bleeds a strip along the phone screen edge; drop it while the drawer is hidden.
 */
const HEADER_CLASS = [
  "border-b border-t-primary/40",
  "[&>div>a>span]:text-t-primary [&>div>a>span]:tracking-[0.15em]",
  "[&_nav_a]:text-xs [&_nav_a]:uppercase [&_nav_a]:tracking-[0.2em]",
  "[&_#mobile-nav[aria-hidden=true]>div]:shadow-none",
].join(" ");

/*
 * Stats row: the shared grid uses `divide-x rtl:divide-x-reverse`, but divide-x is already logical (inline-start/end),
 * so the reverse put the Urdu hairlines on the wrong side. On the 2-column phone grid the 2nd item's divider ran
 * along the screen edge. Values stay LTR so "25 yrs" / "1,200+" do not flip in Urdu.
 */
const STATS_CLASS = [
  "bg-t-bg",
  "[&_dd]:font-heading [&_dd]:text-4xl sm:[&_dd]:text-5xl [&_dd]:text-t-primary [&_dd]:[direction:ltr]",
  "rtl:[&_dl>div]:border-s-0 rtl:[&_dl>div:not(:last-child)]:border-e",
  "max-lg:[&_dl>div:nth-child(2)]:border-e-0!",
].join(" ");

/** TeamBlock's 4-column grid is `grid-cols-2` on phones, which squeezes the portrait cards; 1 column there. */
const TEAM_4_COL_PHONE_FIX = "max-sm:[&_.grid-cols-2]:grid-cols-1";

/** CTA banner: the unlayered `.t-btn-accent` beat plain utilities (a pale grey button); force the gold primary look. */
const CTA_CLASS =
  "[&_.t-btn-accent]:bg-t-primary! [&_.t-btn-accent]:text-t-primary-fg! [&_.t-btn-accent]:px-8 [&_.t-btn-accent]:uppercase [&_.t-btn-accent]:tracking-[0.15em] rtl:[&_.t-btn-accent]:tracking-normal";

const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X"];

/** Thin gold rule used between sections. */
function GoldRule() {
  return <div className="h-px w-full bg-gradient-to-r from-transparent via-t-primary to-transparent" aria-hidden="true" />;
}

/* ---------- Layout: black header, gold logo, phone instead of a button ---------- */
function Layout({ ctx, children }: TemplateLayoutProps) {
  const phone = ctx.settings.contact.phone;
  return (
    // overflow-x-clip: the closed mobile drawer sits translated off-canvas; `clip` keeps the sticky header working.
    <div className="flex min-h-screen flex-col overflow-x-clip bg-t-bg text-t-fg">
      <AnnouncementBar ctx={ctx} variant="primary" />
      <SiteHeader
        ctx={ctx}
        variant="dark"
        cta={null}
        className={HEADER_CLASS}
        rightSlot={
          phone ? (
            <a href={`tel:${phone.replace(/[^\d+]/g, "")}`} className="hidden shrink-0 items-center gap-2 whitespace-nowrap border border-t-primary/60 px-3 py-2 text-xs font-semibold tracking-wider text-t-primary transition hover:bg-t-primary hover:text-t-primary-fg md:inline-flex" dir="ltr">
              <Phone className="size-3.5" aria-hidden="true" /> {displayPhone(phone)}
            </a>
          ) : null
        }
      />
      <main id="main" className="flex-1">{children}</main>
      <GoldRule />
      <SiteFooter ctx={ctx} variant="dark" />
      <WhatsAppFloat ctx={ctx} />
    </div>
  );
}

/* ---------- Hero: dark courtroom photo, gold headline, single CTA ---------- */
function Hero({ ctx }: TemplatePageProps) {
  const h = section(ctx, heroSection);
  if (!h) return null;
  const lang = ctx.lang;
  return (
    <section className="relative isolate min-h-[70vh] overflow-hidden bg-t-dark text-t-dark-fg">
      {h.image ? (
        <Img src={h.image} alt="" className="absolute inset-0 -z-10 h-full w-full object-cover opacity-50" loading="eager" fetchPriority="high" />
      ) : (
        <Gavel className="absolute -end-10 bottom-0 -z-10 size-96 text-t-primary/10" aria-hidden="true" />
      )}
      <div className="absolute inset-0 -z-10 bg-gradient-to-t from-t-bg via-t-dark/60 to-t-dark/30" aria-hidden="true" />
      <Container className="flex min-h-[70vh] flex-col justify-end pb-20 pt-24 lg:pb-28 lg:pt-36">
        <div className="t-fade-up max-w-3xl">
          {t(h.eyebrow, lang) ? (
            <span className="flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.2em] text-t-primary sm:tracking-[0.35em] rtl:tracking-normal">
              <span className="h-px w-10 bg-t-primary" aria-hidden="true" /> {t(h.eyebrow, lang)}
            </span>
          ) : null}
          <h1
            className={
              lang === "ur"
                ? // Nastaliq needs more line height and one size step less than Cinzel, or the lines collide
                  "font-heading mt-6 text-balance text-4xl font-bold leading-[1.7] text-t-primary sm:text-5xl lg:text-6xl"
                : "font-heading mt-6 text-4xl font-bold leading-[1.1] text-t-primary sm:text-5xl lg:text-7xl"
            }
          >
            {t(h.title, lang)}
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-8 text-t-dark-fg/80">{t(h.subtitle, lang)}</p>
          <div className="mt-10">
            <CtaButton value={h.primaryCta} ctx={ctx} className="t-btn t-btn-primary px-8 uppercase tracking-[0.15em]" icon={<ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />} />
          </div>
          {h.badges?.length ? (
            <ul className="mt-12 flex flex-wrap gap-x-8 gap-y-3 border-t border-t-primary/30 pt-6">
              {h.badges.map((b, i) => (
                <li key={i} className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-t-dark-fg/80 rtl:text-sm rtl:tracking-normal">
                  <span className="text-t-primary [&_svg]:size-4" aria-hidden="true">
                    <Icon name={b.icon} />
                  </span>
                  {badgeText(b.text, lang)}
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      </Container>
    </section>
  );
}

/* ---------- Signature: practice areas list with gold numerals ---------- */
async function GoldNumeralAreas({ ctx }: TemplatePageProps) {
  const d = sectionData<HeadingData>(ctx, practiceAreasSection);
  if (!d) return null;
  const rows = await getServices(ctx.tenant.id, { take: 10 });
  if (!rows.length) return null;
  const lang = ctx.lang;
  return (
    <section id="practice-areas" className="py-16 sm:py-24">
      <Container>
        <SectionHeading eyebrow={d.eyebrow} title={d.title} subtitle={d.subtitle} lang={lang} className="[&_h2]:text-t-primary" />
        <ol className="mx-auto max-w-4xl divide-y divide-t-border border-y border-t-border">
          {rows.map((s, i) => {
            const name = t(s.name as LocalizedString, lang);
            const summary = t(s.summary as LocalizedString, lang);
            return (
              <li key={s.id}>
                <Link href={`/services/${s.slug}`} className="group flex items-start gap-6 py-6 transition hover:bg-t-muted sm:px-4">
                  <span className="font-heading w-10 shrink-0 text-2xl font-bold text-t-primary sm:w-12" aria-hidden="true">{ROMAN[i] ?? i + 1}</span>
                  <span className="min-w-0 flex-1">
                    {/* dir="auto": seed names/summaries without Urdu kept their full stop on the wrong side in RTL */}
                    <span dir="auto" className="font-heading block text-start text-lg font-bold uppercase tracking-wide text-t-fg group-hover:text-t-primary sm:text-xl">{name}</span>
                    {summary ? <span dir="auto" className="mt-1 block text-start text-sm leading-6 text-t-muted-fg">{summary}</span> : null}
                  </span>
                  <ArrowRight aria-hidden="true" className="mt-1 size-5 shrink-0 text-t-primary/60 transition group-hover:translate-x-1 group-hover:text-t-primary rtl:rotate-180 rtl:group-hover:-translate-x-1" />
                </Link>
              </li>
            );
          })}
        </ol>
      </Container>
    </section>
  );
}

/* ---------- Home ---------- */
async function Home({ ctx }: TemplatePageProps) {
  // Pick the attorney columns from the real head-count so no card is left alone on the last row
  // (4 attorneys in 3 columns left one orphan). Same `take` as TeamBlock's default, so the cached query is shared.
  const teamCount = (await getTeam(ctx.tenant.id, 8)).length;
  const teamColumns = teamCount === 4 || teamCount >= 7 ? 4 : teamCount <= 2 ? 2 : 3;
  return (
    <>
      <Hero ctx={ctx} />
      {renderOrdered(ctx, {
        practiceAreas: () => <GoldNumeralAreas ctx={ctx} />,
        about: () => <AboutBlock ctx={ctx} variant="image-left" className="bg-t-muted [&_h2]:text-t-primary" />,
        stats: () => (
          <>
            <GoldRule />
            <StatsBlock ctx={ctx} variant="row" className={STATS_CLASS} />
            <GoldRule />
          </>
        ),
        team: () => (
          <TeamBlock ctx={ctx} variant="card" columns={teamColumns} showSpecialties className={teamColumns === 4 ? `[&_h2]:text-t-primary ${TEAM_4_COL_PHONE_FIX}` : "[&_h2]:text-t-primary"} />
        ),
        process: () => <ProcessBlock ctx={ctx} variant="timeline" className="bg-t-muted [&_h2]:text-t-primary" />,
        features: () => <FeaturesBlock ctx={ctx} variant="grid" columns={4} className="[&_h2]:text-t-primary" />,
        testimonials: () => <TestimonialsBlock ctx={ctx} variant="carousel" className="bg-t-muted [&_h2]:text-t-primary [&_figure_[role=img]]:text-t-primary" />,
        faq: () => <FaqBlock ctx={ctx} variant="accordion" className="[&_h2]:text-t-primary" />,
        cta: () => <CtaBlock ctx={ctx} variant="banner" className={CTA_CLASS} />,
        contact: () => <ContactBlock ctx={ctx} layout="split" formKey="consultation" subjectOptions={PRACTICE_SUBJECTS[ctx.lang]} className="bg-t-muted [&_h2]:text-t-primary" />,
      })}
    </>
  );
}

export const components: TemplateComponents = { Layout, Home };
