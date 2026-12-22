/**
 * recruiting-04 "WorkForce PK" (#704)
 * Blue-collar, bold & simple: charcoal header with condensed uppercase nav, worker photo hero
 * with three huge category buttons, industries as big icon buttons, large-number process,
 * huge WhatsApp CTA. Large touch targets, high contrast, minimal text.
 */
import * as React from "react";
import Link from "next/link";
import { ArrowRight, HardHat, MessageCircle, Phone, Truck, Wrench } from "lucide-react";
import type { TemplateComponents, TemplateLayoutProps, TemplatePageProps } from "@/templates/types";
import { section } from "@/templates/types";
import { ctaSection, heroSection, processSection } from "@/templates/shared/sections";
import { employersCtaSection, featuredJobsSection, industriesSection } from "@/templates/shared/packs";
import { renderOrdered } from "@/templates/shared/render";
import { badgeLabel, Container, CtaButton, Icon, Img, SectionHeading, SmartLink, WhatsAppFloat } from "@/templates/ui";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import {
  AboutBlock,
  AnnouncementBar,
  ContactBlock,
  FaqBlock,
  ServicesBlock,
  SiteFooter,
  SiteHeader,
  StatsBlock,
  TeamBlock,
  TestimonialsBlock,
} from "@/modules/shared/ui";
import { FeaturedJobs, jobsHref } from "@/modules/recruiting/ui";
import { formatPhone } from "@/modules/shared/ui/contact-info";

const QUICK = [
  { q: "driver", en: "Drivers", ur: "ڈرائیورز", icon: Truck },
  { q: "labour", en: "Labour", ur: "مزدور", icon: HardHat },
  { q: "technician", en: "Technicians", ur: "ٹیکنیشنز", icon: Wrench },
];

/* Header tweaks: condensed uppercase nav; the desktop CTA is hidden on phones (the unlayered .t-btn
   beats the shared `hidden md:inline-flex`, and the Urdu label wrapped and squeezed the brand) and never
   wraps; the closed mobile drawer is invisible so its off-screen shadow does not bleed onto the page. Focus rings
   are yellow: the default orange/charcoal outline disappears on the charcoal bar (and on the orange CTA). */
const HEADER_CLS =
  "font-heading uppercase tracking-wide [&_nav_a]:text-base [&_nav_a]:tracking-wider [&_.t-btn]:text-base [&_.t-btn]:tracking-wider rtl:tracking-normal rtl:[&_nav_a]:tracking-normal rtl:[&_.t-btn]:tracking-normal [&>div>div>.t-btn]:shrink-0 [&>div>div>.t-btn]:whitespace-nowrap max-md:[&>div>div>.t-btn]:hidden! [&>div>nav_a]:whitespace-nowrap [&_#mobile-nav[aria-hidden=true]]:invisible [&_:focus-visible]:outline-t-accent!";

/* ---------- Layout: charcoal header, condensed uppercase nav ---------- */
function Layout({ ctx, children }: TemplateLayoutProps) {
  return (
    // the condensed uppercase CTA style for every .t-btn, the shared /jobs, /employers and 404 buttons included
    <div className="flex min-h-screen flex-col [--t-btn-case:uppercase] [--t-btn-tracking:0.04em]">
      <AnnouncementBar ctx={ctx} variant="accent" />
      <SiteHeader
        ctx={ctx}
        variant="dark"
        className={HEADER_CLS}
        cta={{ label: { en: "Apply now", ur: "ابھی درخواست دیں" }, href: "/jobs" }}
      />
      <div className="h-1.5 w-full bg-t-primary" aria-hidden="true" />
      {/* condensed uppercase page and section titles everywhere, the shared /jobs, /employers, job, service
          and 404 pages included (their PageHero h1 and h2s were the only mixed-case headings left) */}
      <main id="main" className="flex-1 [&_h1]:uppercase [&_h2]:uppercase">{children}</main>
      {/* yellow focus ring: the default orange one is too faint on the charcoal footer */}
      <SiteFooter ctx={ctx} variant="dark" className="[&_:focus-visible]:outline-t-accent!" />
      <WhatsAppFloat ctx={ctx} />
    </div>
  );
}

/* ---------- Hero: worker photo, condensed headline, three big buttons ---------- */
function Hero({ ctx }: TemplatePageProps) {
  const h = section(ctx, heroSection);
  if (!h) return null;
  const lang = ctx.lang;
  const phone = ctx.settings.contact.phone;
  // skip badges emptied in the editor ({ en: "" } is truthy) so no lone icon renders
  const badges = (h.badges ?? []).filter((b) => badgeLabel(b.text, lang));
  return (
    <section className="bg-t-bg">
      <div className="grid lg:grid-cols-2">
        <div className="order-2 flex flex-col justify-center px-4 py-14 sm:px-8 lg:order-1 lg:px-16 lg:py-24">
          {t(h.eyebrow, lang) ? <span className="inline-block bg-t-accent px-3 py-1 font-heading text-sm font-bold uppercase tracking-widest text-t-accent-fg rtl:tracking-normal">{t(h.eyebrow, lang)}</span> : null}
          {/* 7xl only from xl: at 1024 the half-width column broke the headline into 4 lines (Urdu) and
              stretched the hero far past the fold; balanced so the Urdu headline does not leave "شروع" alone
              on its last line at 768 */}
          <h1 className="font-heading mt-5 text-5xl font-bold uppercase leading-[0.95] tracking-tight text-balance sm:text-6xl xl:text-7xl">{t(h.title, lang)}</h1>
          <p className="mt-5 max-w-lg text-xl leading-8 text-t-muted-fg rtl:leading-[2.2]">{t(h.subtitle, lang)}</p>
          <ul className="mt-8 grid gap-3 sm:grid-cols-3">
            {QUICK.map((b) => (
              <li key={b.q}>
                <Link href={jobsHref({ q: b.q })} className="flex h-full items-center justify-center gap-3 border-4 border-t-dark bg-t-dark px-4 py-4 text-center font-heading text-xl font-bold uppercase tracking-wide text-t-dark-fg transition rtl:tracking-normal hover:border-t-primary hover:bg-t-primary sm:flex-col sm:gap-2 sm:py-6">
                  <b.icon className="size-8 shrink-0 sm:size-10" aria-hidden="true" />
                  {lang === "ur" ? b.ur : b.en}
                </Link>
              </li>
            ))}
          </ul>
          {/* Condensed uppercase labels like the header CTA; full width on phones so the two stacked
              buttons line up instead of showing two different widths. */}
          <div className="mt-6 flex flex-wrap gap-3">
            <CtaButton value={h.primaryCta} ctx={ctx} className="t-btn t-btn-primary px-8! py-4! font-heading text-xl uppercase tracking-wider rtl:tracking-normal max-sm:w-full" icon={<ArrowRight className="size-5 rtl:rotate-180" aria-hidden="true" />} />
            {phone ? (
              <a href={`tel:${phone}`} className="t-btn t-btn-outline px-8! py-4! text-lg max-sm:w-full">
                <Phone className="size-5" aria-hidden="true" /> <span dir="ltr">{formatPhone(phone)}</span>
              </a>
            ) : null}
          </div>
        </div>
        {/* The photo box has its own ratio below lg (no layout shift while it loads) and fills the text column's
            height from lg; `sizes` lets phones take a phone-sized file instead of the 1600px desktop one. */}
        <div className="relative order-1 aspect-[4/3] sm:aspect-[8/3] lg:order-2 lg:aspect-auto">
          <Img src={h.image} priority sizes="(min-width: 1024px) 50vw, 100vw" alt="" className="absolute inset-0 h-full w-full object-cover" fallback={<HardHat className="size-20 opacity-30" />} />
          <div className="absolute inset-x-0 bottom-0 h-3 bg-t-primary" aria-hidden="true" />
          {badges.length ? (
            <ul className="absolute start-4 top-4 flex flex-col gap-2">
              {badges.map((b, i) => (
                <li key={i} className="flex items-center gap-2 bg-t-dark px-3 py-2 text-sm font-bold uppercase text-t-dark-fg [&_svg]:size-4 [&_svg]:text-t-accent">
                  <Icon name={b.icon} /> <bdi>{badgeLabel(b.text, lang)}</bdi>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      </div>
    </section>
  );
}

/* ---------- Signature: industries as big icon buttons ---------- */
function Industries({ ctx }: TemplatePageProps) {
  const d = section(ctx, industriesSection);
  if (!d || !d.items.length) return null;
  // White band: the featured jobs above sit on the muted band, so two cream bands no longer merge into one tall block.
  return (
    <section id="industries" className="bg-t-bg py-14 sm:py-20">
      <Container>
        <SectionHeading eyebrow={d.eyebrow} title={d.title} lang={ctx.lang} />
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:gap-4">
          {d.items.map((it, i) => (
            <li key={i}>
              <SmartLink
                href={it.href || "/jobs"}
                ctx={ctx}
                className={cn(
                  // charcoal focus ring: the default orange ring vanished next to the orange tiles
                  "flex h-full min-h-40 flex-col items-center justify-center gap-3 px-4 py-8 text-center font-heading text-xl font-bold uppercase tracking-wide transition rtl:tracking-normal hover:scale-[1.02] focus-visible:outline-3! focus-visible:outline-t-dark! [&_svg]:size-12",
                  i % 3 === 0 ? "bg-t-primary text-t-primary-fg" : i % 3 === 1 ? "bg-t-dark text-t-dark-fg" : "bg-t-accent text-t-accent-fg",
                )}
              >
                <Icon name={it.icon} />
                {t(it.title, ctx.lang)}
              </SmartLink>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}

/* ---------- Signature: process with large numbers ---------- */
function BigNumberProcess({ ctx }: TemplatePageProps) {
  const d = section(ctx, processSection);
  if (!d || !d.steps.length) return null;
  return (
    <section id="process" className="bg-t-bg py-14 sm:py-20">
      <Container>
        <SectionHeading eyebrow={d.eyebrow} title={d.title} lang={ctx.lang} />
        <ol className={cn("grid gap-4", d.steps.length >= 4 ? "sm:grid-cols-2 lg:grid-cols-4" : "sm:grid-cols-3")}>
          {d.steps.map((s, i) => (
            <li key={i} className="relative overflow-hidden border-2 border-t-dark p-6 pt-8">
              <span className="pointer-events-none absolute end-3 top-2 text-[6rem] font-bold leading-[0.8] text-t-primary/15 [font-family:var(--t-font-heading)]" aria-hidden="true">
                {i + 1}
              </span>
              <span className="flex size-14 items-center justify-center bg-t-primary text-t-primary-fg [&_svg]:size-7">
                <Icon name={s.icon} />
              </span>
              <h3 className="font-heading mt-4 text-2xl font-bold uppercase">
                {i + 1}. {t(s.title, ctx.lang)}
              </h3>
              <p className="mt-2 text-base text-t-muted-fg rtl:leading-[2]">{t(s.text, ctx.lang)}</p>
            </li>
          ))}
        </ol>
      </Container>
    </section>
  );
}

/* ---------- Signature: huge WhatsApp CTA ---------- */
function HugeCta({ ctx }: TemplatePageProps) {
  const d = section(ctx, ctaSection);
  if (!d) return null;
  const title = t(d.title, ctx.lang);
  if (!title) return null;
  return (
    <section id="cta" className="bg-t-primary py-16 text-center text-t-primary-fg sm:py-24">
      <Container>
        {/* balanced: the Urdu title left "ہیں؟" alone on its second line at 768. The text is full white:
            `opacity-90` on the orange band measured 4.48:1, under AA for 20px text. */}
        <h2 className="font-heading text-4xl font-bold uppercase leading-tight text-balance sm:text-6xl">{title}</h2>
        {t(d.text, ctx.lang) ? <p className="mx-auto mt-4 max-w-2xl text-xl rtl:mt-6 rtl:leading-[2.1]">{t(d.text, ctx.lang)}</p> : null}
        <div className="mt-10">
          {/* white focus ring: the default one is orange/charcoal and vanishes on this orange band */}
          <CtaButton value={d.cta} ctx={ctx} className="t-btn bg-t-dark px-10! py-6! font-heading text-2xl uppercase tracking-wider text-t-dark-fg shadow-2xl rtl:tracking-normal hover:bg-t-accent hover:text-t-accent-fg focus-visible:outline-3! focus-visible:outline-t-primary-fg! sm:text-3xl" icon={<MessageCircle className="size-8" aria-hidden="true" />} />
        </div>
      </Container>
    </section>
  );
}

function EmployersCta({ ctx }: TemplatePageProps) {
  const d = section(ctx, employersCtaSection);
  if (!d) return null;
  return (
    <section id="employers" className="bg-t-dark text-t-dark-fg">
      {/* The photo fills a box instead of sizing the band: the demo's portrait photo made the band 956px tall at
          1440 (a short text block lost in charcoal) and 518px of photo on a phone. Lower crop: the workers stand
          in the bottom half of the frame. */}
      <div className="grid lg:min-h-[30rem] lg:grid-cols-2">
        <div className="relative aspect-[4/3] sm:aspect-[8/3] lg:aspect-auto">
          <Img src={d.image} alt="" sizes="(min-width: 1024px) 50vw, 100vw" className="absolute inset-0 h-full w-full object-cover object-[center_70%]" />
        </div>
        <div className="flex flex-col justify-center px-4 py-12 sm:px-8 lg:px-16">
          {/* Urdu: Nastaliq needs more line room than the Latin `leading-tight` / text-lg defaults */}
          <h2 className="font-heading text-4xl font-bold uppercase leading-tight text-balance rtl:leading-[2.3]">{t(d.title, ctx.lang)}</h2>
          <p className="mt-4 max-w-lg text-lg text-t-dark-fg/75 rtl:mt-6 rtl:leading-[2.1]">{t(d.text, ctx.lang)}</p>
          <div className="mt-8">
            {/* yellow focus ring: the accent button's default charcoal ring is invisible on the charcoal band */}
            <CtaButton value={d.cta} ctx={ctx} className="t-btn t-btn-accent px-8! py-4! font-heading text-xl uppercase tracking-wider rtl:tracking-normal focus-visible:outline-t-accent!" icon={<ArrowRight className="size-5 rtl:rotate-180" aria-hidden="true" />} />
          </div>
        </div>
      </div>
    </section>
  );
}

/* Stats: big values that still fit a 2-column phone grid; values stay LTR ("15 yrs", "10,000+") and use the
   Latin heading font in Urdu too (the shared block does not isolate them). */
const STATS_CLS =
  "bg-t-bg [&_dd]:whitespace-nowrap [&_dd]:text-4xl sm:[&_dd]:text-5xl max-sm:[&_.t-card]:px-2 rtl:[&_dd]:[direction:ltr] rtl:[&_dd]:leading-tight! rtl:[&_dd]:[font-family:var(--t-font-heading)]!";

/* Featured jobs: big condensed uppercase "Browse all jobs" button, like the other CTAs. The shared JobCard
   now localizes salary/experience/dates and isolates them in <bdi>, so the old RTL
   `direction:ltr` override on the values is gone (it would misorder Urdu values). */
const JOBS_CLS =
  "bg-t-muted [&_.t-btn]:px-8! [&_.t-btn]:py-4! [&_.t-btn]:font-heading [&_.t-btn]:text-xl! [&_.t-btn]:uppercase [&_.t-btn]:tracking-wider rtl:[&_.t-btn]:tracking-normal";

/* About: its CTA was the shared small Roboto Title Case button, the only CTA on the page not in the template's
   big condensed uppercase style. */
const ABOUT_CLS =
  "[&_.t-btn]:px-8! [&_.t-btn]:py-4! [&_.t-btn]:font-heading [&_.t-btn]:text-xl! [&_.t-btn]:uppercase [&_.t-btn]:tracking-wider rtl:[&_.t-btn]:tracking-normal";

/* Testimonials: centred wrapping rows, so 5 reviews give 3 + 2 centred instead of an orphan gap. */
const TESTIMONIALS_CLS =
  "[&>div>.grid]:flex [&>div>.grid]:flex-wrap [&>div>.grid]:justify-center [&>div>.grid>*]:w-full sm:[&>div>.grid>*]:w-[calc(50%-0.625rem)] lg:[&>div>.grid>*]:w-[calc((100%-2.5rem)/3)]";

/* ---------- Home ---------- */
function Home({ ctx }: TemplatePageProps) {
  const jobs = section(ctx, featuredJobsSection);
  return (
    <>
      <Hero ctx={ctx} />
      {renderOrdered(ctx, {
        stats: () => <StatsBlock ctx={ctx} variant="cards" className={STATS_CLS} />,
        featuredJobs: () => (jobs ? <FeaturedJobs ctx={ctx} take={jobs.count || 6} eyebrow={t(jobs.eyebrow, ctx.lang)} title={jobs.title} className={JOBS_CLS} /> : null),
        industries: () => <Industries ctx={ctx} />,
        services: () => <ServicesBlock ctx={ctx} variant="list" className="bg-t-muted" />,
        process: () => <BigNumberProcess ctx={ctx} />,
        employersCta: () => <EmployersCta ctx={ctx} />,
        about: () => <AboutBlock ctx={ctx} variant="image-left" className={ABOUT_CLS} />,
        team: () => <TeamBlock ctx={ctx} variant="card" columns={3} className="bg-t-muted" />,
        testimonials: () => <TestimonialsBlock ctx={ctx} variant="grid" className={TESTIMONIALS_CLS} />,
        faq: () => <FaqBlock ctx={ctx} variant="accordion" className="bg-t-muted" />,
        cta: () => <HugeCta ctx={ctx} />,
        // stacked: the shared form now pairs its fields by the card's own width (no local 768 override needed)
        contact: () => <ContactBlock ctx={ctx} layout="stacked" formKey="contact" />,
      })}
    </>
  );
}

export const components: TemplateComponents = { Layout, Home };
