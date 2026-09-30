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
const CONFIDENTIAL: LocalizedString = { en: "All consultations are strictly confidential.", ur: "تمام مشاورت مکمل طور پر خفیہ رکھی جاتی ہے۔" };
/** Contact-form subject choices per language (the chosen label is what the firm receives). */
const SUBJECTS: Record<"en" | "ur", string[]> = {
  en: ["Civil", "Criminal", "Family", "Property", "Corporate", "Other"],
  ur: ["دیوانی", "فوجداری", "خاندانی", "جائیداد", "کارپوریٹ", "دیگر"],
};

/** TeamBlock's 4-column grid is `grid-cols-2` on phones, which squeezes attorney names onto 3 lines; keep 1 column there. */
const TEAM_4_COL_PHONE_FIX = "max-sm:[&_.grid-cols-2]:grid-cols-1";

/* ---------- Layout: header + footer chrome ---------- */
function Layout({ ctx, children }: TemplateLayoutProps) {
  return (
    // overflow-x-clip: the closed mobile drawer sits translated off-canvas inside the backdrop-blurred
    // header, which otherwise widens the page so phones can scroll sideways. `clip` keeps sticky working.
    <div className="flex min-h-screen flex-col overflow-x-clip">
      <AnnouncementBar ctx={ctx} variant="dark" />
      {/* gold hairline signature */}
      <div className="h-0.5 w-full bg-t-accent" />
      {/* The header CTA's `hidden md:inline-flex` loses to the unlayered `.t-btn` rule, so it leaked onto phones
          (brand cut to "Lex Chamb…", button on two lines). Re-hide it below md; the drawer keeps its own CTA.
          backdrop-filter makes the header the containing block of the "fixed inset-0" mobile drawer, which then
          opened only 64px tall; the header is 95% opaque, so drop the blur below lg where the drawer exists. */}
      <SiteHeader ctx={ctx} variant="light" className="max-md:[&_.t-btn.hidden]:hidden! max-lg:[backdrop-filter:none]" cta={{ label: BOOK, href: "/consultation" }} />
      <main id="main" className="flex-1">{children}</main>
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
            // letter-spacing breaks the joined Nastaliq letters, so Urdu keeps normal tracking
            <span className="inline-flex items-center gap-2 border-b-2 border-t-accent pb-1 text-xs font-bold uppercase tracking-[0.25em] text-t-primary rtl:tracking-normal">
              <Scale className="size-4" aria-hidden="true" /> {t(h.eyebrow, lang)}
            </span>
          ) : null}
          {/* text-balance: avoids a lone last word ("representation." / "پیروی۔") on its own line */}
          <h1 className="font-heading mt-6 text-balance text-4xl font-bold leading-[1.1] tracking-tight text-t-fg sm:text-5xl lg:text-6xl">{t(h.title, lang)}</h1>
          <p className="mt-6 max-w-xl text-lg leading-8 text-t-muted-fg">{t(h.subtitle, lang)}</p>
          {/* full-width buttons on phones: the two CTAs have different widths and otherwise stack ragged */}
          <div className="mt-8 flex flex-wrap gap-3 max-sm:[&>*]:w-full max-sm:[&>*]:justify-center">
            <CtaButton value={h.primaryCta} ctx={ctx} className="t-btn t-btn-primary" icon={<ArrowRight className="size-4 rtl:rotate-180" />} />
            <CtaButton value={h.secondaryCta} ctx={ctx} className="t-btn t-btn-outline text-t-fg" />
          </div>
          {badges.length ? (
            <ul className="mt-10 flex flex-wrap gap-6">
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
          {/* smaller offset on phones so the gold frame does not touch the screen edge */}
          <div className="absolute -start-3 -top-3 h-full w-full border-2 border-t-accent sm:-start-4 sm:-top-4" aria-hidden="true" />
          {/* 4:5 portrait on phones, landscape on tablets (a 4:5 photo at full tablet width was ~900px tall),
              square beside the copy at lg */}
          <Img src={h.image} loading="eager" fetchPriority="high" alt="" className="relative aspect-[4/5] w-full object-cover sm:aspect-[4/3] lg:aspect-square" fallback={<Scale className="size-16 opacity-30" />} />
          {phone ? (
            // -end-3 below xl: with the 32px lg gutter, -end-6 left the card 8px from the screen edge at 1024
            <div className="absolute -bottom-6 -end-3 hidden xl:-end-6 bg-t-dark px-6 py-4 text-t-dark-fg shadow-xl md:block">
              <p className="text-xs uppercase tracking-widest text-t-accent rtl:tracking-normal">{t(CALL_CHAMBERS, lang)}</p>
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
        team: () => <TeamBlock ctx={ctx} variant="card" columns={teamColumns} showSpecialties className={teamColumns === 4 ? TEAM_4_COL_PHONE_FIX : undefined} />,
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
