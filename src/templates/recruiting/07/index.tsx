/**
 * recruiting-07 "Apna Rozgar" (#707)
 * Urdu-friendly green & white community centre: green header with crescent mark and a
 * prominent language switch, simple big-type hero with two large buttons and a visible phone
 * number, industries as big colourful tiles, testimonials with photos. Large type, high contrast.
 */
import * as React from "react";
import { ArrowRight, Phone, Quote, Users } from "lucide-react";
import type { TemplateComponents, TemplateLayoutProps, TemplatePageProps } from "@/templates/types";
import { section } from "@/templates/types";
import { heroSection, testimonialsSection } from "@/templates/shared/sections";
import { employersCtaSection, featuredJobsSection, industriesSection } from "@/templates/shared/packs";
import { renderOrdered } from "@/templates/shared/render";
import { badgeLabel, Container, CtaButton, Icon, Img, SectionHeading, SmartLink, Stars, WhatsAppFloat } from "@/templates/ui";
import { t, type LocalizedString } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import {
  AboutBlock,
  AnnouncementBar,
  ContactBlock,
  CtaBlock,
  FaqBlock,
  ProcessBlock,
  ServicesBlock,
  SiteFooter,
  StatsBlock,
  TeamBlock,
} from "@/modules/shared/ui";
import { getTestimonials } from "@/modules/shared/queries";
import { localizedText } from "@/modules/shared/content-types";
import { FeaturedJobs } from "@/modules/recruiting/ui";
import { formatPhone } from "@/modules/shared/ui/contact-info";
import { CommunityHeader } from "./islands";
import { headerCtx } from "@/templates/client-ctx";

/* Large-type sections. The 12px letter-spaced eyebrow was tiny next to the 48px titles (and barely legible
   in Nastaliq), so it is larger here, in line with the large-type brief. */
const big = "[&_h2]:text-4xl sm:[&_h2]:text-5xl [&_p]:text-lg rtl:[&_p]:leading-loose [&_h3]:text-xl [&_.t-eyebrow]:text-sm rtl:[&_.t-eyebrow]:text-base";

/* Stats cards: "15 yrs" broke onto 2 lines and "10,000+" overflowed its card on phones at text-5xl. Values are
   Latin data, so in Urdu they stay LTR in the Nunito heading font ("yrs 15" / "+250" otherwise). */
const STATS_CLS =
  "bg-t-bg [&_dt]:text-base [&_dd]:text-3xl sm:[&_dd]:text-5xl [&_dd]:whitespace-nowrap max-sm:[&_dl>*]:px-3 rtl:[&_dd]:[direction:ltr] rtl:[&_dd]:[font-family:var(--t-font-heading)]! rtl:[&_dd]:leading-tight!";

/* Services (2 columns): 3 services left an orphan card with an empty half row. Cards wrap in centred rows. */
const SERVICES_CLS =
  "sm:[&>div>div.grid]:flex sm:[&>div>div.grid]:flex-wrap sm:[&>div>div.grid]:justify-center sm:[&>div>div.grid>*]:w-[calc(50%-0.75rem)]";

/* Opening-hours table, contact labels ("PHONE"), map link: the shared blocks use 12px text-xs (the footer hours table)
   and 14px text-sm, tiny in a large-type template. Raises the two tokens one step, as INNER_TYPE_CLS does in <main>. */
const SMALL_TYPE_UP_CLS = "[--text-xs:0.875rem] [--text-sm:1rem]";

/* Footer wordmark: a Latin tenant name keeps Nunito in Urdu (it fell back to the Nastaliq stack's serif Latin). */
const LATIN_FOOTER_BRAND_CLS = "rtl:[&_a>span.font-heading]:[font-family:var(--t-font-heading)]!";

/*
 * Large type on the inner pages too. /jobs, job detail, /services, /contact, /employers … are shared modules with
 * explicit `text-xs`/`text-sm` and a few 10–11px labels, so they read at the normal scale. On every page except the
 * home (which already sets its own large sizes and is marked by the hero's `data-home-hero`), the Tailwind type
 * tokens are raised one step inside <main>: xs 12→14px, sm 14→16px, base 16→17px (the wrapper's 17px), and the
 * 10/11px labels (job tags, fact labels, hours chip, badges) become 12/13px. Headings keep their own sizes.
 */
const INNER_TYPE_CLS = [
  "[&:not(:has([data-home-hero]))]:[--text-xs:0.875rem]",
  "[&:not(:has([data-home-hero]))]:[--text-sm:1rem]",
  "[&:not(:has([data-home-hero]))]:[--text-base:1.0625rem]",
  "[&:not(:has([data-home-hero]))_[class*='text-[11px]']]:text-[13px]",
  "[&:not(:has([data-home-hero]))_[class*='text-[10px]']]:text-[12px]",
].join(" ");

/*
 * Guards for shared forms inside <main> (the root causes are shared, see the round-4 log):
 * - Grid cells may shrink: at 320 in Urdu the ApplyForm's experience <select> kept its intrinsic width (the long
 *   "فریش (تجربہ ضروری نہیں)" option) and every field bled 18px past the screen edge.
 * - /jobs filter bar: its md grid is `1fr + 3×160px + button`, which left the keyword field 0px wide at 768 (only
 *   the search icon showed) and cut its placeholder up to 1279. Between md and xl it is now 3 equal columns: keyword
 *   (2 columns) + location, then type + country + button.
 * - Hours "Open now / Closed" pill (home contact block, /contact): HoursTable's light-panel -600 text on its /15
 *   tint is 3.2:1 (emerald) and 4.0:1 (red) for small text; the -700 tones give 4.8:1 and 5.3:1.
 */
const MAIN_FORM_CLS = [
  "[&_form_.grid>*]:min-w-0",
  "md:max-xl:[&_form[role=search]>.grid]:grid-cols-3",
  "md:max-xl:[&_form[role=search]>.grid>label:first-child]:col-span-2",
  "[&_span.rounded-full.text-emerald-600]:text-emerald-700",
  "[&_span.rounded-full.text-red-600]:text-red-700",
].join(" ");

/* Home contact (stacked layout): from md the form card is half the row, and its 2-column fields were 98px wide at
   768, cutting the placeholders ("Mobile numb…", "Email (option…"). Fields stack until lg. */
const CONTACT_FIELDS_CLS = "md:max-lg:[&_form_.grid]:grid-cols-1";

/* ---------- Layout ---------- */
function Layout({ ctx, children }: TemplateLayoutProps) {
  const latinBrand = !/[؀-ۿ]/.test(ctx.tenant.name);
  return (
    // Urdu leading: the wrapper's leading-relaxed (1.625) was inherited by every Urdu line without its own leading
    // (job description, employers steps, contact list), and text-sm/text-base paragraphs used their 1.43/1.5 token
    // leading, so Nastaliq lines touched. In RTL the default is 2 (the global Urdu body leading) and paragraphs keep it.
    <div className="flex min-h-screen flex-col text-[17px] leading-relaxed rtl:leading-loose rtl:[&_p]:leading-loose">
      <AnnouncementBar ctx={ctx} variant="accent" className="text-base font-semibold" />
      <CommunityHeader ctx={headerCtx(ctx)} cta={{ label: ctx.lang === "ur" ? "اپنا سی وی جمع کریں" : "Submit your CV", href: "/jobs" }} />
      <main id="main" className={cn("flex-1", INNER_TYPE_CLS, MAIN_FORM_CLS)}>{children}</main>
      <SiteFooter ctx={ctx} variant="primary" className={cn("[&_a]:text-base [&_p]:text-base", SMALL_TYPE_UP_CLS, latinBrand && LATIN_FOOTER_BRAND_CLS)} />
      <WhatsAppFloat ctx={ctx} />
    </div>
  );
}

/* ---------- Hero: simple, big headline, two large buttons, phone visible ---------- */
function Hero({ ctx }: TemplatePageProps) {
  const h = section(ctx, heroSection);
  if (!h) return null;
  const lang = ctx.lang;
  const phone = ctx.settings.contact.phone;
  // skip badges emptied in the editor ({ en: "" } is truthy) so no lone icon renders
  const badges = (h.badges ?? []).filter((b) => badgeLabel(b.text, lang));
  return (
    // data-home-hero: marks the home page, which keeps its own type sizes (see INNER_TYPE_CLS)
    <section data-home-hero="" className="bg-t-muted">
      <Container className="grid items-center gap-10 py-16 lg:grid-cols-[1.2fr_0.8fr] lg:py-24">
        <div className="text-center lg:text-start">
          {t(h.eyebrow, lang) ? <span className="inline-block rounded-full bg-t-primary px-5 py-2 text-base font-bold text-t-primary-fg">{t(h.eyebrow, lang)}</span> : null}
          {/* text-balance: at 1440 in Urdu the last word "شروع" sat alone on the second line */}
          <h1 className="font-heading mt-6 text-balance text-4xl font-extrabold leading-[1.15] sm:text-5xl lg:text-6xl">{t(h.title, lang)}</h1>
          <p className="mx-auto mt-6 max-w-2xl text-xl leading-9 text-t-muted-fg lg:mx-0">{t(h.subtitle, lang)}</p>
          <div className="mt-10 flex flex-col gap-4 sm:flex-row sm:justify-center lg:justify-start">
            <CtaButton value={h.primaryCta} ctx={ctx} className="t-btn t-btn-primary px-10 py-5 text-xl" icon={<ArrowRight className="size-6 rtl:rotate-180" aria-hidden="true" />} />
            <CtaButton value={h.secondaryCta} ctx={ctx} className="t-btn t-btn-accent px-10 py-5 text-xl" />
          </div>
          {phone ? (
            <a href={`tel:${phone}`} className="mt-8 inline-flex items-center gap-3 rounded-full border-2 border-t-primary bg-t-card px-6 py-3 text-2xl font-extrabold text-t-primary hover:bg-t-primary hover:text-t-primary-fg">
              <Phone className="size-7" aria-hidden="true" /> <span dir="ltr">{formatPhone(phone)}</span>
            </a>
          ) : null}
          {badges.length ? (
            <ul className="mt-8 flex flex-wrap justify-center gap-x-8 gap-y-3 text-base font-semibold lg:justify-start">
              {badges.map((b, i) => (
                <li key={i} className="flex items-center gap-2 [&_svg]:size-6 [&_svg]:text-t-primary">
                  <Icon name={b.icon} />
                  {/* <bdi>: in Urdu "10,000+ placed" showed as "placed +10,000" */}
                  <bdi>{badgeLabel(b.text, lang)}</bdi>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
        <Img src={h.image} alt="" className="hidden aspect-square w-full rounded-[var(--t-radius)] object-cover shadow-xl lg:block" fallback={<Users className="size-20 opacity-30" aria-hidden="true" />} />
      </Container>
    </section>
  );
}

/* ---------- Signature: big colourful tiles ---------- */
function Industries({ ctx }: TemplatePageProps) {
  const d = section(ctx, industriesSection);
  if (!d || !d.items.length) return null;
  const tones = ["bg-t-primary text-t-primary-fg", "bg-t-accent text-t-accent-fg", "bg-t-secondary text-t-secondary-fg", "bg-t-card text-t-fg border-2 border-t-primary"];
  return (
    <section id="industries" className="py-16 sm:py-20">
      <Container>
        <SectionHeading eyebrow={d.eyebrow} title={d.title} lang={ctx.lang} className={big} />
        <ul className="grid grid-cols-2 gap-4 lg:grid-cols-3">
          {d.items.map((it, i) => (
            <li key={i}>
              {/* Focus ring in the page text colour: a coloured tile set the global ring to its own white text colour,
                  drawn outside the tile on the white section, so keyboard focus on the green tiles was invisible. */}
              <SmartLink href={it.href || "/jobs"} ctx={ctx} className={cn("flex min-h-44 flex-col items-center justify-center gap-4 rounded-[var(--t-radius)] p-6 text-center font-heading text-xl font-extrabold shadow-sm transition hover:-translate-y-1 hover:shadow-lg focus-visible:outline-t-fg! sm:text-2xl [&_svg]:size-12", tones[i % tones.length])}>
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

/* ---------- Signature: testimonials with photos ---------- */
async function PhotoTestimonials({ ctx }: TemplatePageProps) {
  const d = section(ctx, testimonialsSection);
  if (!d) return null;
  const rows = await getTestimonials(ctx.tenant.id, 6);
  if (!rows.length) return null;
  return (
    <section id="testimonials" className="bg-t-muted py-16 sm:py-20">
      <Container>
        <SectionHeading eyebrow={d.eyebrow} title={d.title} subtitle={d.subtitle} lang={ctx.lang} className={big} />
        {/* Centred wrapping rows: 5 reviews in a 3-column grid left 2 cards pushed to one side of the last row. */}
        <ul className="flex flex-wrap justify-center gap-6">
          {rows.map((r) => (
            <li key={r.id} className="t-card flex w-full flex-col p-7 md:w-[calc(50%-0.75rem)] lg:w-[calc(33.333%-1rem)]">
              <div className="flex items-center gap-4">
                <Img src={r.imageUrl ?? ""} alt="" className="size-20 shrink-0 rounded-full object-cover ring-4 ring-t-primary/20" fallback={<Users className="size-8 opacity-40" aria-hidden="true" />} />
                <div className="min-w-0">
                  <p className="text-lg font-extrabold">
                    <bdi>{localizedText(r.name, ctx.lang)}</bdi>
                  </p>
                  {localizedText(r.role, ctx.lang) ? <p className="text-base text-t-muted-fg">{localizedText(r.role, ctx.lang)}</p> : null}
                  <Stars n={r.rating} lang={ctx.lang} className="mt-1" />
                </div>
              </div>
              <Quote className="mt-5 size-8 text-t-accent" aria-hidden="true" />
              <blockquote className="mt-2 text-lg leading-8 rtl:leading-loose">{t(r.text as LocalizedString, ctx.lang)}</blockquote>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}

function EmployersCta({ ctx }: TemplatePageProps) {
  const d = section(ctx, employersCtaSection);
  if (!d) return null;
  return (
    <section id="employers" className="py-12 sm:py-16">
      <Container>
        <div className="grid overflow-hidden rounded-[var(--t-radius)] bg-t-secondary text-t-secondary-fg lg:grid-cols-2">
          <div className="p-8 sm:p-12">
            <h2 className="font-heading text-3xl font-extrabold sm:text-4xl">{t(d.title, ctx.lang)}</h2>
            <p className="mt-4 text-lg leading-8 opacity-85 rtl:leading-loose">{t(d.text, ctx.lang)}</p>
            <div className="mt-8">
              <CtaButton value={d.cta} ctx={ctx} className="t-btn t-btn-accent px-8 py-4 text-lg" />
            </div>
          </div>
          {/* The text column sets the height on desktop. As a plain grid item the photo kept its own 3:2 height, which left
              a strip of the green card under it (or stretched the card past a shorter blurb). */}
          <div className="relative aspect-[3/2] lg:aspect-auto">
            <Img src={d.image} alt="" className="absolute inset-0 size-full object-cover" fallback={<Users className="size-14 opacity-30" aria-hidden="true" />} />
          </div>
        </div>
      </Container>
    </section>
  );
}

/* ---------- Home ---------- */
function Home({ ctx }: TemplatePageProps) {
  const jobs = section(ctx, featuredJobsSection);
  return (
    <>
      <Hero ctx={ctx} />
      {renderOrdered(ctx, {
        stats: () => <StatsBlock ctx={ctx} variant="cards" className={STATS_CLS} />,
        featuredJobs: () => (jobs ? <FeaturedJobs ctx={ctx} take={jobs.count || 6} eyebrow={t(jobs.eyebrow, ctx.lang)} title={jobs.title} className={cn("bg-t-muted", big, "[&_.t-btn]:px-8 [&_.t-btn]:py-4 [&_.t-btn]:text-lg")} /> : null),
        industries: () => <Industries ctx={ctx} />,
        services: () => <ServicesBlock ctx={ctx} variant="icon" columns={2} className={cn("bg-t-muted", big, SERVICES_CLS)} />,
        process: () => <ProcessBlock ctx={ctx} variant="steps" className={big} />,
        employersCta: () => <EmployersCta ctx={ctx} />,
        about: () => <AboutBlock ctx={ctx} variant="centered" className={cn("bg-t-muted", big, "[&_li]:text-base")} />,
        team: () => <TeamBlock ctx={ctx} variant="circle" columns={3} className={big} />,
        testimonials: () => <PhotoTestimonials ctx={ctx} />,
        faq: () => <FaqBlock ctx={ctx} variant="accordion" className={cn(big, "[&_button]:text-lg")} />,
        cta: () => <CtaBlock ctx={ctx} variant="banner" className="[&_.t-btn]:px-10 [&_.t-btn]:py-5 [&_.t-btn]:text-xl" />,
        contact: () => <ContactBlock ctx={ctx} layout="stacked" formKey="contact" className={cn(big, SMALL_TYPE_UP_CLS, CONTACT_FIELDS_CLS)} />,
      })}
    </>
  );
}

export const components: TemplateComponents = { Layout, Home };
