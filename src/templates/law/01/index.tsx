/**
 * REFERENCE TEMPLATE — law-01 "Lex Chambers" (#1301)
 * Classic navy & gold chambers. Serif headings, square corners, gold hairlines.
 *
 * Every template exports `components: { Layout, Home }` and renders the tenant's
 * sections in the order/visibility chosen in the admin (renderOrdered).
 */
import * as React from "react";
import { ArrowRight, Scale, Lock, Phone } from "lucide-react";
import type { TemplateComponents, TemplateLayoutProps, TemplatePageProps } from "@/templates/types";
import { section } from "@/templates/types";
import { heroSection } from "@/templates/shared/sections";
import { practiceAreasSection } from "@/templates/shared/packs";
import { renderOrdered } from "@/templates/shared/render";
import { Container, CtaButton, Icon, Img, SmartLink, badgeLabel } from "@/templates/ui";
import { t, type LocalizedString } from "@/lib/i18n";
import { getTeam } from "@/modules/shared/queries";
import {
  AboutBlock,
  AnnouncementBar,
  ContactBlock,
  CtaBlock,
  FaqBlock,
  FeaturesBlock,
  ProcessBlock,
  ServicesBlock,
  SiteFooter,
  SiteHeader,
  StatsBlock,
  TeamBlock,
  TestimonialsBlock,
  sectionData,
} from "@/modules/shared/ui";
import { formatPhone } from "@/modules/shared/ui/contact-info";
import type { HeadingData } from "@/modules/shared/ui/section-types";
import { WhatsAppFloat } from "@/templates/ui";

/* ---------- Copy ---------- */
const BOOK: LocalizedString = { en: "Book a consultation", ur: "مشاورت بک کریں" };
const BOOK_NOW: LocalizedString = { en: "Book a consultation", ur: "ابھی مشاورت بک کریں" };
const CALL_CHAMBERS: LocalizedString = { en: "Call the chambers", ur: "چیمبرز کو کال کریں" };
// Urdu uses "رازداری" (confidentiality), not "خفیہ" (secret/hidden), matching the hero badge "رازدارانہ مشاورت"
const CONFIDENTIAL: LocalizedString = { en: "All consultations are strictly confidential.", ur: "تمام مشاورت مکمل رازداری میں رکھی جاتی ہے۔" };
/**
 * Contact-form subject choices per language (the chosen label is what the firm receives). Same list as the /contact
 * page form for law sites, so both forms send the same subjects; the practice area itself is asked on /consultation.
 */
const SUBJECTS: Record<"en" | "ur", string[]> = {
  en: ["General enquiry", "Legal consultation", "Case update", "Complaint", "Other"],
  ur: ["عمومی معلومات", "قانونی مشاورت", "کیس کی تازہ صورتحال", "شکایت", "دیگر"],
};

/**
 * Phones: the attorney cards are one per row, and a full-width 4:5 portrait made each card ~575px tall (six advocates
 * took ~3,500px of scrolling). Crop to a square anchored at the top so faces stay in frame.
 */
const TEAM_PHONE_PORTRAIT = "max-sm:[&_article_img]:aspect-square max-sm:[&_article_img]:object-top";

/**
 * Brief: "serif logo with scales icon". The shared header renders a text-only brand when no logo is uploaded, so a
 * gold scales mark (lucide "scale" paths as a CSS mask) is drawn in front of that text. An uploaded logo (an <img>,
 * not span.font-heading) is left untouched. Below 360px the mark is dropped so the name is never truncated.
 */
const SCALE_MASK =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23000' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m16 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z'/%3E%3Cpath d='m2 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z'/%3E%3Cpath d='M7 21h10'/%3E%3Cpath d='M12 3v18'/%3E%3Cpath d='M3 7h2c2 0 5-1 7-2 2 1 5 2 7 2h2'/%3E%3C/svg%3E\")";
/**
 * Brief: "gold 'Consultation'" in the header. The shared header (and its drawer) renders the CTA as a navy
 * `.t-btn-primary`; here it takes the accent pair instead (navy #0f172a on gold #c9a227 is 7.4:1). The hero keeps
 * its navy primary button, so the page still has one dominant navy CTA.
 *
 * Brief signature: "practice areas as icon cards with gold hairlines". The shared icon cards (home practice areas and
 * the /services list, both `a.t-card` links to /services/…) get a 2px gold rule on top; other cards stay plain.
 */
const BRAND_CSS = `.l01-header a[href="/"]>span.font-heading::before{content:"";display:inline-block;width:1em;height:1em;margin-inline-end:.4em;vertical-align:-.12em;background-color:var(--t-accent);-webkit-mask:${SCALE_MASK} center/contain no-repeat;mask:${SCALE_MASK} center/contain no-repeat}
@media (max-width:359.98px){.l01-header a[href="/"]>span.font-heading::before{display:none}}
.l01-header a.t-btn-primary{background:var(--t-accent);color:var(--t-accent-fg)}
.l01-main a.t-card[href^="/services/"]{border-top:2px solid var(--t-accent)}`;

/* ---------- Layout: header + footer chrome ---------- */
function Layout({ ctx, children }: TemplateLayoutProps) {
  return (
    // overflow-x-clip: safety net against sideways scrolling on phones (it was the off-canvas drawer before the shared
    // header fix; nothing overflows now, 0px at 320–1440 in EN and UR). Unlike `hidden`, `clip` keeps sticky working.
    <div className="flex min-h-screen flex-col overflow-x-clip">
      <style>{BRAND_CSS}</style>
      <AnnouncementBar ctx={ctx} variant="dark" />
      {/* gold hairline signature */}
      <div className="h-0.5 w-full bg-t-accent" />
      <SiteHeader ctx={ctx} variant="light" className="l01-header" cta={{ label: BOOK, href: "/consultation" }} />
      <main id="main" className="l01-main flex-1">{children}</main>
      <SiteFooter ctx={ctx} variant="dark" />
      <WhatsAppFloat ctx={ctx} />
    </div>
  );
}

/* ---------- Hero (template-specific design) ---------- */
function Hero({ ctx }: TemplatePageProps) {
  const h = section(ctx, heroSection);
  if (!h) return null;
  const lang = ctx.lang;
  // hero trust badges: tenant Urdu first, stock English badges translated; emptied badges are dropped
  const badges = (h.badges ?? []).map((b) => ({ icon: b.icon, label: badgeLabel(b.text, lang) })).filter((b) => b.label);
  const phone = ctx.settings.contact.phone;
  return (
    <section className="relative overflow-hidden bg-t-bg">
      {/* py-14 on phones (80px of blank above the eyebrow looked unfinished). lg:py-20 plus the square photo at lg
          keep the whole hero, including the "Call the chambers" card, inside a 1440x900 first screen. */}
      <Container className="grid items-center gap-12 py-14 sm:py-20 lg:grid-cols-2">
        <div className="t-fade-up">
          {t(h.eyebrow, lang) ? (
            // letter-spacing breaks the joined Nastaliq letters, so Urdu keeps normal tracking and goes a size up
            // (12px Nastaliq is hard to read)
            <span className="inline-flex items-center gap-2 border-b-2 border-t-accent pb-1 text-xs font-bold uppercase tracking-[0.25em] text-t-primary rtl:text-sm rtl:tracking-normal">
              <Scale className="size-4" aria-hidden="true" /> {t(h.eyebrow, lang)}
            </span>
          ) : null}
          {/* text-balance: avoids a lone last word ("representation." / "پیروی۔") on its own line */}
          <h1 className="font-heading mt-6 text-balance text-4xl font-bold leading-[1.1] tracking-tight text-t-fg sm:text-5xl lg:text-6xl">{t(h.title, lang)}</h1>
          {/* text-pretty: the Urdu subtitle ended with a lone "وکلاء۔" on its own line at 390 */}
          <p className="mt-6 max-w-xl text-pretty text-lg leading-8 text-t-muted-fg">{t(h.subtitle, lang)}</p>
          {/* full-width buttons on phones: the two CTAs have different widths and otherwise stack ragged */}
          <div className="mt-8 flex flex-wrap gap-3 max-sm:[&>*]:w-full max-sm:[&>*]:justify-center">
            <CtaButton value={h.primaryCta} ctx={ctx} className="t-btn t-btn-primary" icon={<ArrowRight className="size-4 rtl:rotate-180" />} />
            <CtaButton value={h.secondaryCta} ctx={ctx} className="t-btn t-btn-outline text-t-fg" />
          </div>
          {badges.length ? (
            // gap-y-3: when the badges stack on phones, a 24px row gap made them read as unrelated items
            <ul className="mt-10 flex flex-wrap gap-x-6 gap-y-3">
              {badges.map((b, i) => (
                <li key={i} className="flex items-center gap-2 text-sm font-medium text-t-fg">
                  <span className="flex size-8 items-center justify-center bg-t-primary/10 text-t-primary [&_svg]:size-4" aria-hidden="true">
                    <Icon name={b.icon} />
                  </span>
                  <bdi>{b.label}</bdi>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
        <div className="relative">
          {/* the gold frame wraps the photo only, so the phone card below it (phones) stays outside the frame */}
          <div className="relative">
            {/* smaller offset on phones so the gold frame does not touch the screen edge */}
            <div className="absolute -start-3 -top-3 h-full w-full border-2 border-t-accent sm:-start-4 sm:-top-4" aria-hidden="true" />
            {/* 4:5 portrait on phones, landscape on tablets (a 4:5 photo at full tablet width was ~900px tall),
                square beside the copy at lg */}
            <Img src={h.image} loading="eager" fetchPriority="high" alt="" className="relative aspect-[4/5] w-full object-cover sm:aspect-[4/3] lg:aspect-square" fallback={<Scale className="size-16 opacity-30" />} />
          </div>
          {phone ? (
            // Phones: a full-width bar under the photo (the call is a law firm's main conversion and was hidden
            // there). md+: the card overlaps the photo corner; -end-3 below xl because with the 32px lg gutter,
            // -end-6 left the card 8px from the screen edge at 1024. At md (full-width photo) it sits inside the corner,
            // since overhanging left it 12px from the screen edge.
            <div className="relative mt-6 bg-t-dark px-6 py-4 text-t-dark-fg shadow-xl md:absolute md:-bottom-6 md:end-3 md:mt-0 lg:-end-3 xl:-end-6">
              <p className="text-xs uppercase tracking-widest text-t-accent rtl:text-sm rtl:tracking-normal">{t(CALL_CHAMBERS, lang)}</p>
              {/* display form "0304 1234567" (the raw "+92…" read as unformatted); the tel: link keeps the digits */}
              <a href={`tel:${phone.replace(/[^\d+]/g, "")}`} className="mt-1 flex items-center gap-2 font-heading text-xl font-bold hover:text-t-accent">
                <Phone className="size-4" aria-hidden="true" /> <span dir="ltr">{formatPhone(phone)}</span>
              </a>
            </div>
          ) : null}
        </div>
      </Container>
    </section>
  );
}

/* ---------- Home: sections in tenant order ---------- */
async function Home({ ctx }: TemplatePageProps) {
  const practice = sectionData<HeadingData>(ctx, practiceAreasSection);
  // Choose the attorney grid width from the head-count so a lone card never sits on its own row
  // (4 attorneys in 3 columns left one orphan). Same `take` as TeamBlock's default, so the cached query is shared.
  const teamCount = (await getTeam(ctx.tenant.id, 8)).length;
  const teamColumns: 2 | 3 | 4 = teamCount <= 2 ? 2 : teamCount % 3 !== 0 && teamCount % 4 === 0 ? 4 : 3;
  return (
    <>
      <Hero ctx={ctx} />
      {renderOrdered(ctx, {
        practiceAreas: () =>
          practice ? <ServicesBlock ctx={ctx} variant="icon" columns={3} heading={practice} id="practice-areas" className="border-t border-t-border" /> : null,
        about: () => <AboutBlock ctx={ctx} variant="image-left" className="bg-t-muted" />,
        stats: () => <StatsBlock ctx={ctx} variant="row" light className="bg-t-dark text-t-dark-fg" />,
        team: () => <TeamBlock ctx={ctx} variant="card" columns={teamColumns} showSpecialties className={TEAM_PHONE_PORTRAIT} />,
        process: () => <ProcessBlock ctx={ctx} variant="timeline" className="bg-t-muted" />,
        features: () => <FeaturesBlock ctx={ctx} variant="grid" columns={4} />,
        testimonials: () => <TestimonialsBlock ctx={ctx} variant="carousel" className="bg-t-muted" />,
        faq: () => <FaqBlock ctx={ctx} variant="two-column" />,
        cta: () => <CtaBlock ctx={ctx} variant="banner" />,
        contact: () => <ContactBlock ctx={ctx} layout="split" formKey="contact" subjectOptions={SUBJECTS[ctx.lang === "ur" ? "ur" : "en"]} />,
      })}
      <section className="border-t border-t-border bg-t-bg py-8">
        <Container className="flex flex-col items-center justify-between gap-3 text-center text-sm text-t-muted-fg sm:flex-row sm:text-start">
          <span className="flex items-center gap-2">
            <Lock className="size-4 shrink-0" aria-hidden="true" /> {t(CONFIDENTIAL, ctx.lang)}
          </span>
          <SmartLink href="/consultation" ctx={ctx} className="inline-flex items-center gap-1.5 font-semibold text-t-primary hover:underline">
            {t(BOOK_NOW, ctx.lang)} <ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />
          </SmartLink>
        </Container>
      </section>
    </>
  );
}

export const components: TemplateComponents = { Layout, Home };
