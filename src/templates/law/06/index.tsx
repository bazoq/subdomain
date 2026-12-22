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
import { Container, CtaButton, Icon, Img, RichText, SectionHeading, WhatsAppFloat, badgeLabel } from "@/templates/ui";
import { t, type Lang, type LocalizedString } from "@/lib/i18n";
import { gridSizes } from "@/lib/responsive-image";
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
  TestimonialsBlock,
  sectionData,
} from "@/modules/shared/ui";
import { formatPhone } from "@/modules/shared/ui/contact-info";
import { localizedText } from "@/modules/shared/content-types";
import type { AboutData, HeadingData } from "@/modules/shared/ui/section-types";

/** Contact subject options, per language: the fallback when the advocate lists no practice areas. */
const PRACTICE_SUBJECTS: Record<Lang, string[]> = {
  en: ["Civil", "Criminal", "Family", "Property", "Corporate", "Other"],
  ur: ["دیوانی", "فوجداری", "خاندانی", "جائیداد", "کارپوریٹ", "دیگر"],
};
const OTHER_SUBJECT: LocalizedString = { en: "Other", ur: "دیگر" };

/**
 * The law pack's nav now ships Urdu for "Home", but nav rows saved before that have none (it stayed English in the
 * Urdu header and drawer); fill it in for those.
 */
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
 * Header: opaque background. Brand and nav links never wrap. (The closed drawer's shadow is handled by the shared
 * header nav now.)
 */
const HEADER_CLS = [
  "bg-t-bg",
  "[&>div>a>span]:font-medium [&>div>a>span]:text-t-primary",
  // the brand keeps its full width next to the desktop nav; on phones it may truncate (its span has `truncate`) so
  // the call icon and the menu button always fit, even at 320px
  "lg:[&>div>a:first-child]:shrink-0 [&>div>nav_a]:whitespace-nowrap",
  // the name is Latin: in Urdu it truncated from the wrong end ("…rrister Ahmed"); resolve its own direction instead
  // one step smaller on phones so the full name still fits beside the call icon (the Urdu page's Latin fallback is wider)
  "[&>div>a:first-child>span]:[unicode-bidi:plaintext] max-sm:[&>div>a:first-child>span]:text-lg",
].join(" ");

/*
 * CtaBlock "card": the shared black/60 scrim let the bookshelf photo's spine lettering show through the heading
 * ("today?" sat on a large white "e"). A deeper, on-brand dark scrim keeps the white text readable.
 */
const CTA_OVERLAY_CLS = "bg-t-dark/80";
/*
 * The shared default is the stone accent (#d6d3d1), which read as a grey, disabled-looking button on the dark card;
 * a white button with maroon text stays on brand and is the clearest action on the photo, with a white focus ring
 * (the shared surface focus rules are layered now, so the utility wins without `!`).
 */
const CTA_BUTTON_CLS = "t-btn bg-white text-t-primary hover:bg-t-muted [--t-focus:#fff]";

const CREDENTIALS_LABEL: LocalizedString = { en: "Qualifications & enrolment", ur: "تعلیم اور اندراج" };

/*
 * Rendered widths, so phones load a right-sized file (the sweep measured the 600px portrait at 2.8x and the 1200px
 * about photo at 11x on a 390 phone).
 * Hero portrait: the full container below 480 (`max-w-md` = 448px from there), then the first `0.9fr` track of the
 * `0.9fr 1.1fr` lg grid (gap-12): 45% of the content width less the gap.
 */
const PORTRAIT_SIZES = "(min-width: 1280px) 526px, (min-width: 1024px) calc((100vw - 112px) * 0.45), (min-width: 480px) 448px, calc(100vw - 32px)";
/** About photo: the text column of the lg 2-column grid (gap-12), full width below lg. */
const ABOUT_SIZES = gridSizes({ base: 1, lg: 2, gap: 48, gapSm: 48 });

/** The advocate = first active team member (falls back to tenant name). */
async function advocateFor(tenantId: string) {
  const [m] = await getTeam(tenantId, 1);
  return m ?? null;
}

/* ---------- Layout: advocate's name as logo, nav, phone ---------- */
async function Layout({ ctx, children }: TemplateLayoutProps) {
  const adv = await advocateFor(ctx.tenant.id);
  const name = (adv && localizedText(adv.name, ctx.lang)) || ctx.tenant.name;
  const phone = adv?.phone || ctx.settings.contact.phone;
  // shown as "0312 1234567" (the raw "+92…" read as unformatted); the tel: link keeps the digits only
  const tel = phone ? phone.replace(/[^\d+]/g, "") : "";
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
              <a href={`tel:${tel}`} aria-label={`${t(CALL_LABEL, ctx.lang)} ${formatPhone(phone)}`} className="inline-flex size-10 shrink-0 items-center justify-center rounded-[var(--t-radius)] text-t-primary transition hover:bg-t-muted md:hidden">
                <Phone className="size-5" aria-hidden="true" />
              </a>
              <a href={`tel:${tel}`} className="hidden shrink-0 items-center gap-2 whitespace-nowrap rounded-[var(--t-radius)] border border-t-border px-3 py-2 text-sm font-semibold text-t-fg transition hover:border-t-primary hover:text-t-primary md:inline-flex" dir="ltr">
                <Phone className="size-4 text-t-primary" aria-hidden="true" /> {formatPhone(phone)}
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
  const advName = adv ? localizedText(adv.name, lang) : "";
  const eyebrow = t(h.eyebrow, lang);
  // the eyebrow already names the enrolment ("Advocate High Court"); a role that only repeats it is not shown twice
  const rawRole = t(adv?.role as LocalizedString | undefined, lang);
  const role = rawRole && rawRole.trim().toLowerCase() !== eyebrow.trim().toLowerCase() ? rawRole : "";
  // hero trust badges: tenant Urdu first, stock English badges translated; emptied badges are dropped
  const badges = (h.badges ?? []).map((b) => ({ icon: b.icon, label: badgeLabel(b.text, lang) })).filter((b) => b.label);
  return (
    <section className="bg-t-bg">
      <Container className="grid items-center gap-8 py-8 sm:gap-12 sm:py-14 lg:grid-cols-[0.9fr_1.1fr] lg:py-20">
        <div className="relative mx-auto w-full max-w-md lg:max-w-none">
          <div className="absolute -start-2 -top-2 h-full w-full sm:-start-3 sm:-top-3 rounded-[var(--t-radius)] border-2 border-t-primary/40" aria-hidden="true" />
          {/* The LCP image on every viewport: loaded eagerly. Below lg the portrait sits above the text: a full 4:5 portrait
              filled the whole first phone screen (the headline started at ~750px, the buttons a screen lower), so it is a
              5:4 head-and-shoulders crop there. (The 4:5 `crop` candidates are picked by width, so the 5:4 box loads no larger
              a file: 480×600 for 358px at 390, 1.8x by cover-fit, under the 2.5x budget.) */}
          <Img src={portrait} alt={advName} sizes={PORTRAIT_SIZES} crop={4 / 5} priority className="relative aspect-[4/5] w-full rounded-[var(--t-radius)] object-cover shadow-xl max-lg:aspect-[5/4] max-lg:object-[center_20%]" fallback={<UserRound className="size-20 opacity-30" aria-hidden="true" />} />
        </div>
        <div className="t-fade-up">
          {eyebrow ? <span className="inline-block rounded-[var(--t-radius)] bg-t-primary px-3 py-1 text-xs font-bold uppercase tracking-[0.2em] text-t-primary-fg">{eyebrow}</span> : null}
          {/* name and role on their own lines (inline, the long role wrapped with an orphan "Court") */}
          {adv ? (
            <p className="mt-5">
              {/* inline <bdi> inside a block: the Latin name keeps its order but follows the page alignment in Urdu */}
              <span className="font-heading block text-2xl text-t-fg sm:text-3xl">
                <bdi>{advName}</bdi>
              </span>
              {role ? <span className="mt-1 block text-sm font-medium text-t-primary sm:text-base">{role}</span> : null}
            </p>
          ) : null}
          {/* balanced lines: at 1440 the title broke as "Personal attention to every / case" */}
          <h1 className="font-heading mt-4 text-balance text-4xl font-medium leading-[1.1] text-t-fg sm:text-5xl lg:text-6xl">{t(h.title, lang)}</h1>
          <p className="mt-6 max-w-xl text-lg leading-8 text-t-muted-fg">{t(h.subtitle, lang)}</p>
          {/* phones: the two CTAs wrap onto two lines; full width there instead of two ragged widths */}
          <div className="mt-8 flex flex-wrap gap-3 max-sm:[&>*]:grow">
            <CtaButton value={h.primaryCta} ctx={ctx} className="t-btn t-btn-primary" icon={<ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />} />
            <CtaButton value={h.secondaryCta} ctx={ctx} className="t-btn t-btn-outline text-t-fg" />
          </div>
          {/* trust badges after the actions (booking first): above them they pushed the buttons below the phone fold */}
          {badges.length ? (
            <ul className="mt-6 flex flex-wrap gap-2">
              {badges.map((b, i) => (
                <li key={i} className="flex items-center gap-2 rounded-[var(--t-radius)] bg-t-muted px-3 py-1.5 text-sm font-medium text-t-fg">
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

/* ---------- Signature: about as a credentials timeline ---------- */
function CredentialsTimeline({ ctx }: TemplatePageProps) {
  const d = sectionData<AboutData>(ctx, aboutSection);
  if (!d) return null;
  const hasTimeline = Boolean(d.highlights?.length);
  const cta = d.cta?.href ? <CtaButton value={d.cta} ctx={ctx} className="t-btn t-btn-outline text-t-fg" /> : null;
  return (
    <section id="about" className="bg-t-muted py-16 sm:py-20">
      {/* Text + image on one side, the credentials timeline on the other (the image used to sit above the timeline,
          leaving the text column half empty). */}
      <Container className="grid items-center gap-12 lg:grid-cols-2">
        <div>
          <SectionHeading eyebrow={d.eyebrow} title={d.title} align="left" lang={ctx.lang} className="mb-4" />
          <RichText value={d.body} lang={ctx.lang} className="text-t-muted-fg" />
          {/* with a timeline the action closes the credentials card instead (on phones it sat between the text and the
              photo, before the credentials it invites the visitor to weigh) */}
          {cta && !hasTimeline ? <div className="mt-8">{cta}</div> : null}
          {/* sm–lg (one column, ~720px wide): a 3:2 photo was ~480px of decoration before the credentials; 2:1 there */}
          {d.image ? <Img src={d.image} alt="" sizes={ABOUT_SIZES} className="mt-10 aspect-[3/2] w-full rounded-[var(--t-radius)] object-cover sm:max-lg:aspect-[2/1]" /> : null}
        </div>
        {/* The timeline sits on its own card: bare on the grey band it floated beside the much taller text + photo
            column with no visual anchor. */}
        {d.highlights?.length ? (
          <div className="t-card p-6 sm:p-8">
            <p className="mb-6 text-xs font-bold uppercase tracking-[0.2em] text-t-primary rtl:tracking-normal">{t(CREDENTIALS_LABEL, ctx.lang)}</p>
            {/* ms-[1.125rem] keeps the 2.25rem markers (centred on the 2px line) inside the card padding.
                The line is drawn per item (start border), transparent on the last one, so it ends at the last marker
                instead of running on past the last credential's text. */}
            <ol className="relative ms-[1.125rem]">
              {d.highlights.map((hl, i) => (
                <li key={i} className="relative border-s-2 border-t-primary/30 pb-8 ps-8 last:border-transparent last:pb-0">
                  <span className="absolute -start-[calc(1.125rem+1px)] top-0 flex size-9 items-center justify-center rounded-full bg-t-primary text-t-primary-fg ring-4 ring-t-card [&_svg]:size-4" aria-hidden="true">
                    <Icon name={hl.icon} />
                  </span>
                  <p className="font-heading pt-1 text-xl leading-snug text-t-fg">{t(hl.text, ctx.lang)}</p>
                </li>
              ))}
            </ol>
            {cta ? <div className="mt-8 border-t border-t-border pt-6">{cta}</div> : null}
          </div>
        ) : null}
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
              <Link href={`/services/${s.slug}`} className="group flex h-full items-center gap-3 rounded-[var(--t-radius)] border border-t-border bg-t-card px-4 py-3 transition hover:border-t-primary hover:shadow-sm">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-[var(--t-radius)] bg-t-primary/10 text-t-primary [&_svg]:size-4" aria-hidden="true">
                  <Icon name={s.icon ?? undefined} />
                </span>
                {/* Names wrap instead of truncating: in the 3-column grid the long Urdu names lost their ends
                    ("…کارپوریٹ اور ایس ای سی پی" at 1024). `h-full` keeps a row's cards level; Urdu keeps its
                    Nastaliq line height (only Latin gets the tighter leading). */}
                <span className="font-heading min-w-0 flex-1 text-lg text-t-fg ltr:leading-snug group-hover:text-t-primary">{t(s.name as LocalizedString, lang)}</span>
                <ArrowRight aria-hidden="true" className="size-4 shrink-0 text-t-muted-fg transition group-hover:translate-x-0.5 group-hover:text-t-primary rtl:rotate-180 rtl:group-hover:-translate-x-0.5" />
              </Link>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}

/* ---------- Consultation form: subjects = the practice areas listed above it ---------- */
async function ConsultationContact({ ctx }: TemplatePageProps) {
  // The fixed "Civil / Criminal / …" list did not match the practice areas on the same page (or the /consultation
  // select): an overseas or tax client found no fitting subject. Same names as the cards, then "Other".
  const rows = await getServices(ctx.tenant.id, { take: 12 });
  const names = rows.map((s) => t(s.name as LocalizedString, ctx.lang).trim()).filter(Boolean);
  const subjects = names.length ? [...names, t(OTHER_SUBJECT, ctx.lang)] : PRACTICE_SUBJECTS[ctx.lang];
  return <ContactBlock ctx={ctx} layout="split" formKey="consultation" subjectOptions={subjects} />;
}

/* ---------- Home ---------- */
function Home({ ctx }: TemplatePageProps) {
  return (
    <>
      <Hero ctx={ctx} />
      {renderOrdered(ctx, {
        practiceAreas: () => <CompactPracticeAreas ctx={ctx} />,
        about: () => <CredentialsTimeline ctx={ctx} />,
        stats: () => <StatsBlock ctx={ctx} variant="row" className="border-y border-t-border bg-t-bg" />,
        // No `team` renderer on purpose: the practice has one advocate, whose portrait, name and enrolment lead the hero
        // and whose bio facts are the credentials timeline. The "About the advocate" card repeated all three (same
        // photo, "Advocate High Court", "LLB … 15 years …"); the full profile stays on /team ("The advocate" in the nav).
        process: () => <ProcessBlock ctx={ctx} variant="timeline" />,
        features: () => <FeaturesBlock ctx={ctx} variant="list" className="bg-t-muted" />,
        testimonials: () => <TestimonialsBlock ctx={ctx} variant="carousel" />,
        faq: () => <FaqBlock ctx={ctx} variant="accordion" className="bg-t-muted" />,
        cta: () => <CtaBlock ctx={ctx} variant="card" overlayClassName={CTA_OVERLAY_CLS} buttonClassName={CTA_BUTTON_CLS} />,
        contact: () => <ConsultationContact ctx={ctx} />,
      })}
    </>
  );
}

export const components: TemplateComponents = { Layout, Home };
