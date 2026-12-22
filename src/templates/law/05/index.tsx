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
import { Container, CtaButton, Icon, SectionHeading, WhatsAppFloat, Img, badgeLabel } from "@/templates/ui";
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
import { formatPhone } from "@/modules/shared/ui/contact-info";
import type { HeadingData } from "@/modules/shared/ui/section-types";

/** Contact-form subjects per language (a plain English list showed in Urdu mode). */
const PRACTICE_SUBJECTS: Record<Lang, string[]> = {
  en: ["Civil", "Criminal", "Family", "Property", "Corporate", "Other"],
  ur: ["دیوانی", "فوجداری", "خاندانی", "جائیداد", "کارپوریٹ", "دیگر"],
};

/* Header: gold wordmark, small-caps nav. (The closed drawer casts no shadow any more: shared header-nav fix.) */
const HEADER_CLASS = [
  "border-b border-t-primary/40",
  "[&>div>a>span]:text-t-primary [&>div>a>span]:tracking-[0.15em]",
  // below 390px the tracked 20px wordmark was cut to "JUSTICE CHA…" (238px wanted, 186px free at 320)
  "max-[389px]:[&>div>a>span]:text-[17px] max-[389px]:[&>div>a>span]:tracking-[0.04em]",
  "[&_nav_a]:text-xs [&_nav_a]:uppercase [&_nav_a]:tracking-[0.2em]",
].join(" ");

/*
 * Stats row: larger gold figures. The shared StatsBlock now draws logical row dividers (none at a row end, right in
 * RTL) and isolates the values LTR ("25 yrs" / "1,200+"), so the old local RTL divider overrides are gone.
 */
const STATS_CLASS = "bg-t-bg [&_dd]:text-4xl sm:[&_dd]:text-5xl";

/** TeamBlock's 4-column grid is `grid-cols-2` on phones, which squeezes the portrait cards; 1 column there. */
const TEAM_4_COL_PHONE_FIX = "max-sm:[&_.grid-cols-2]:grid-cols-1";

/*
 * Attorneys on phones: one full-width 4:5 portrait per card made six attorneys ~3,400px of photos.
 * A 4:3 crop held on the face (object position 25% from the top) keeps the portraits and cuts the scroll by a third.
 */
const TEAM_PHONE_PORTRAIT = "max-sm:[&_article_img]:aspect-[4/3] max-sm:[&_article_img]:object-[50%_25%]";

/*
 * <main> scope: the law consultation page renders the `features` section as "#why-us" in a 3-column grid, so the
 * usual 4 reasons left one card alone on a second row; 4 columns when there are exactly 4. Its heading is gold like
 * every home section heading.
 */
const MAIN_CLASS = [
  "flex-1",
  "lg:[&_#why-us_ul:has(>li:nth-child(4):last-child)]:grid-cols-4",
  "[&_#why-us_h2]:text-t-primary",
  // One button voice: the hero and CTA banner buttons are uppercase and letter-spaced, but the About CTA, form submits
  // ("Send", "Request consultation"), the service sidebar and the 404 buttons were plain sentence case. Urdu keeps
  // normal tracking (Nastaliq must not be spaced out).
  "[&_.t-btn]:uppercase [&_.t-btn]:tracking-[0.12em] rtl:[&_.t-btn]:tracking-normal",
  // below 390px the tracked uppercase labels ("BOOK A CONSULTATION", "REQUEST CONSULTATION") wrapped onto 2 lines
  "max-[389px]:[&_.t-btn]:px-5 max-[389px]:ltr:[&_.t-btn]:text-sm max-[389px]:ltr:[&_.t-btn]:tracking-[0.05em]",
  // Outline buttons (service sidebar "WhatsApp", 404 "Contact us") drew a 2px white box; a gold hairline instead,
  // like the header phone pill.
  "[&_.t-btn-outline]:border [&_.t-btn-outline]:border-t-primary/60 [&_.t-btn-outline]:text-t-primary",
  // 1px less vertical padding so the bordered button is as tall as the solid one beside it (404: 44px both)
  "[&_.t-btn-outline]:py-[calc(0.75rem-1px)] rtl:[&_.t-btn-outline]:py-[calc(0.5rem-1px)]",
  // (The hours "Open now / Closed" pill needs no local tones any more: HoursTable picks its dark-surface -300 tones
  // from the theme's dark page background.)
].join(" ");

/*
 * Hero photo `sizes`: the full-bleed hero is portrait on phones and tablets (min 70vh, ~650-720px tall), so a
 * landscape photo under `object-cover` needs about 1.2x the viewport height in width there; full width on landscape
 * screens. Before, every phone loaded the 1600px desktop file (2.6x the pixels it shows).
 */
const HERO_SIZES = "(orientation: portrait) 120vh, 100vw";

/** CTA banner button: the theme accent is a pale stone (a grey placeholder look); use the gold primary, like the hero CTA. */
const CTA_BUTTON_CLASS = "t-btn t-btn-primary px-8 uppercase tracking-[0.15em] rtl:tracking-normal";

const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X"];
const URDU_DIGITS = "۰۱۲۳۴۵۶۷۸۹";

/**
 * Gold list numeral: Roman in English; on Urdu pages Urdu digits (۱, ۲, ۳ …), since Latin "III"/"VII" read as
 * untranslated English there. Decorative only (the list itself is an <ol>).
 */
function listNumeral(i: number, lang: Lang): string {
  if (lang === "ur") return String(i + 1).replace(/\d/g, (d) => URDU_DIGITS[Number(d)]);
  return ROMAN[i] ?? String(i + 1);
}

/** Thin gold rule used between sections. */
function GoldRule() {
  return <div className="h-px w-full bg-gradient-to-r from-transparent via-t-primary to-transparent" aria-hidden="true" />;
}

/* ---------- Layout: black header, gold logo, phone instead of a button ---------- */
function Layout({ ctx, children }: TemplateLayoutProps) {
  const phone = ctx.settings.contact.phone;
  return (
    // overflow-x-clip: the closed mobile drawer sits translated off-canvas; `clip` keeps the sticky header working.
    // data-page-hero="dark": inner-page heroes become the dark band with a gold title and hairline (not a solid gold slab).
    <div data-page-hero="dark" className="flex min-h-screen flex-col overflow-x-clip bg-t-bg text-t-fg">
      <AnnouncementBar ctx={ctx} variant="primary" />
      <SiteHeader
        ctx={ctx}
        variant="dark"
        cta={null}
        className={HEADER_CLASS}
        rightSlot={
          phone ? (
            <a href={`tel:${phone.replace(/[^\d+]/g, "")}`} className="hidden shrink-0 items-center gap-2 whitespace-nowrap border border-t-primary/60 px-3 py-2 text-xs font-semibold tracking-wider text-t-primary transition hover:bg-t-primary hover:text-t-primary-fg md:inline-flex" dir="ltr">
              <Phone className="size-3.5" aria-hidden="true" /> {formatPhone(phone)}
            </a>
          ) : null
        }
      />
      <main id="main" className={MAIN_CLASS}>{children}</main>
      <GoldRule />
      {/* footer wordmark in gold, like the header logo (it was plain white) */}
      <SiteFooter ctx={ctx} variant="dark" className="[&>div>div:first-child>a>span]:text-t-primary" />
      <WhatsAppFloat ctx={ctx} />
    </div>
  );
}

/* ---------- Hero: dark courtroom photo, gold headline, single CTA ---------- */
function Hero({ ctx }: TemplatePageProps) {
  const h = section(ctx, heroSection);
  if (!h) return null;
  const lang = ctx.lang;
  // hero trust badges: tenant Urdu first, stock English badges translated; emptied badges are dropped
  const badges = (h.badges ?? []).map((b) => ({ icon: b.icon, label: badgeLabel(b.text, lang) })).filter((b) => b.label);
  return (
    <section className="relative isolate min-h-[70vh] overflow-hidden bg-t-dark text-t-dark-fg">
      {h.image ? (
        <Img src={h.image} alt="" priority sizes={HERO_SIZES} className="absolute inset-0 -z-10 h-full w-full object-cover opacity-70" />
      ) : (
        <Gavel className="absolute -end-10 bottom-0 -z-10 size-96 text-t-primary/10" aria-hidden="true" />
      )}
      {/*
        From lg a scrim on the text side only, so the photo stays clear beside it. The bottom fade comes after it (paints
        on top), so its opaque page-colour end covers the scrim too: no darker seam where the hero meets the page.
      */}
      <div className="absolute inset-0 -z-10 hidden from-t-dark/75 via-t-dark/25 to-transparent lg:block ltr:bg-gradient-to-r rtl:bg-gradient-to-l" aria-hidden="true" />
      <div className="absolute inset-0 -z-10 bg-gradient-to-t from-t-bg via-t-dark/55 to-t-dark/25" aria-hidden="true" />
      <Container className="flex min-h-[70vh] flex-col justify-end pb-20 pt-24 lg:pb-28 lg:pt-36">
        <div className="t-fade-up max-w-3xl">
          {t(h.eyebrow, lang) ? (
            <span className="flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.2em] text-t-primary sm:tracking-[0.35em] rtl:text-sm rtl:tracking-normal">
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
          {badges.length ? (
            <ul className="mt-12 flex flex-wrap gap-x-8 gap-y-3 border-t border-t-primary/30 pt-6">
              {badges.map((b, i) => (
                <li key={i} className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-t-dark-fg/80 rtl:text-sm rtl:tracking-normal">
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
                <Link href={`/services/${s.slug}`} className="group flex items-start gap-6 py-6 transition hover:bg-t-muted focus-visible:bg-t-muted sm:px-4">
                  <span className="font-heading w-10 shrink-0 text-2xl font-bold text-t-primary sm:w-12" aria-hidden="true">{listNumeral(i, lang)}</span>
                  <span className="min-w-0 flex-1">
                    {/* dir="auto": seed names/summaries without Urdu kept their full stop on the wrong side in RTL */}
                    <span dir="auto" className="font-heading block text-start text-lg font-bold uppercase tracking-wide text-t-fg rtl:tracking-normal group-hover:text-t-primary group-focus-visible:text-t-primary sm:text-xl">{name}</span>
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
          <TeamBlock ctx={ctx} variant="card" columns={teamColumns} showSpecialties className={`[&_h2]:text-t-primary ${TEAM_PHONE_PORTRAIT} ${teamColumns === 4 ? TEAM_4_COL_PHONE_FIX : ""}`} />
        ),
        process: () => <ProcessBlock ctx={ctx} variant="timeline" className="bg-t-muted [&_h2]:text-t-primary" />,
        features: () => <FeaturesBlock ctx={ctx} variant="grid" columns={4} className="[&_h2]:text-t-primary" />,
        testimonials: () => <TestimonialsBlock ctx={ctx} variant="carousel" className="bg-t-muted [&_h2]:text-t-primary" />,
        faq: () => <FaqBlock ctx={ctx} variant="accordion" className="[&_h2]:text-t-primary" />,
        cta: () => <CtaBlock ctx={ctx} variant="banner" buttonClassName={CTA_BUTTON_CLASS} />,
        contact: () => <ContactBlock ctx={ctx} layout="split" formKey="consultation" subjectOptions={PRACTICE_SUBJECTS[ctx.lang]} className="bg-t-muted [&_h2]:text-t-primary" />,
      })}
    </>
  );
}

export const components: TemplateComponents = { Layout, Home };
