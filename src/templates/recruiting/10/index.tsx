/**
 * recruiting-10 "Bridgeway" (#710)
 * Warm, human, photo-led: beige header with serif logo and terracotta CTA, large portrait hero
 * with a quote overlay, testimonials as story cards with photos, warm team section.
 * Rounded, serif headings, human tone.
 */
import * as React from "react";
import { ArrowRight, Heart, Quote, Users } from "lucide-react";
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
  SiteHeader,
  StatsBlock,
  TeamBlock,
} from "@/modules/shared/ui";
import { getTestimonials } from "@/modules/shared/queries";
import { localizedText } from "@/modules/shared/content-types";
import { FeaturedJobs } from "@/modules/recruiting/ui";

const soft = "[&_.t-card]:rounded-3xl [&_.t-card]:shadow-sm [&_img]:rounded-3xl";

/* Header: beige and opaque. The desktop CTA is hidden below md again (the unlayered .t-btn beats the shared `hidden md:inline-flex`,
   it wrapped onto 2 lines and cut the brand to "Bridgeway Over…"); CTA and nav links never wrap; the closed
   drawer is invisible so its off-screen shadow and links stay out of view and out of the tab order. */
const HEADER_CLS =
  "bg-t-bg [&_.font-heading]:font-semibold [&_.font-heading]:tracking-normal [&_.t-btn]:rounded-full [&_.t-btn]:shrink-0 [&_.t-btn]:whitespace-nowrap max-md:[&_.t-btn.hidden]:hidden! [&_nav_a]:whitespace-nowrap [&_#mobile-nav[aria-hidden=true]]:invisible";
/* A Latin brand name keeps the Lora heading font in Urdu mode: the RTL rule switches .font-heading to
   Nastaliq, which has no Latin glyphs, so "Bridgeway Overseas" fell back to a generic serif (header, drawer, footer). */
const LATIN_BRAND_CLS = "rtl:[&_.font-heading]:[font-family:var(--t-font-heading)]!";
const LATIN_FOOTER_BRAND_CLS = "rtl:[&_a>span.font-heading]:[font-family:var(--t-font-heading)]!";

/* The rounded footer top shows what sits behind its corners. When the last section is muted beige (the home
   contact block), the corners showed the lighter page background as two pale crescents. In that case the
   wrapper takes the muted colour, so the corners blend into the section above. */
const FOOTER_CAP_CLS = "bg-t-bg [:has(>main>section:last-child.bg-t-muted)>&]:bg-t-muted";
/* Urdu: the Nastaliq eyebrow sat on the heading's tall ascenders ("رابطہ" touched "رابطہ کریں", and "شعبے"
   touched "جن شعبوں"), so RTL gets a wider gap between eyebrow and heading. */
const EYEBROW_GAP_CLS = "rtl:[&_.t-eyebrow+h2]:mt-4 rtl:[&_.t-eyebrow+h1]:mt-4";
/* Form grids: the single phone column is an `auto` track, so it grew to the min-content width of the CV upload
   button (its label does not wrap). At 320 in Urdu the job-apply fields were 289px wide in a 246px card body and ran
   6px off the screen. Grid items may shrink, so the button stays inside the card (its label wraps, see FILE_BTN_CLS). */
const FORM_GRID_CLS = "[&_form_.grid>*]:min-w-0";
/* CV upload button (job apply): its label is `text-left`, so in Urdu the text sat at the far left, ~90px away from
   the paperclip icon on the right; and it is one truncated line, so "سی وی اپ لوڈ کریں (PDF یا Word)" was cut at
   320/360 and in the 1024 sidebar. The label now follows the reading direction and wraps (long file names too). */
const FILE_BTN_CLS = "[&_form_button.t-input]:text-start [&_form_button.t-input_span.truncate]:whitespace-normal [&_form_button.t-input_span.truncate]:[overflow-wrap:anywhere]";

/* ---------- Layout ---------- */
function Layout({ ctx, children }: TemplateLayoutProps) {
  const latinBrand = !/[؀-ۿ]/.test(ctx.tenant.name);
  return (
    // data-page-hero="muted": inner-page heroes are the quiet muted band rather than a full primary gradient
    <div data-page-hero="muted" className="flex min-h-screen flex-col overflow-x-clip bg-t-bg text-t-fg">
      <AnnouncementBar ctx={ctx} variant="accent" />
      <SiteHeader ctx={ctx} variant="light" className={cn(HEADER_CLS, latinBrand && LATIN_BRAND_CLS)} cta={{ label: { en: "Submit your CV", ur: "اپنا سی وی جمع کریں" }, href: "/jobs" }} />
      <main id="main" className={cn("flex-1", EYEBROW_GAP_CLS, FORM_GRID_CLS, FILE_BTN_CLS)}>{children}</main>
      <div className={FOOTER_CAP_CLS}>
        <SiteFooter ctx={ctx} variant="dark" className={cn("rounded-t-[3rem]", latinBrand && LATIN_FOOTER_BRAND_CLS)} />
      </div>
      <WhatsAppFloat ctx={ctx} />
    </div>
  );
}

/* ---------- Hero: large portrait with quote overlay ---------- */
async function Hero({ ctx }: TemplatePageProps) {
  const h = section(ctx, heroSection);
  if (!h) return null;
  const lang = ctx.lang;
  const [story] = await getTestimonials(ctx.tenant.id, 1);
  // skip badges emptied in the editor ({ en: "" } is truthy) so no lone icon renders
  const badges = (h.badges ?? []).filter((b) => badgeLabel(b.text, lang));
  return (
    <section className="overflow-hidden bg-t-bg">
      {/* lg: a 6:7 portrait and less vertical padding keep the quote card (the hero's signature) above the fold at
          1440x900; with a 4:5 portrait and py-24 only its first line showed. */}
      <Container className="grid items-center gap-12 py-14 lg:grid-cols-[0.95fr_1.05fr] lg:py-12">
        {/* Below lg the portrait is capped: at 768 the full-width 4:5 photo was ~930px tall, a whole screen. */}
        <div className="relative order-2 mx-auto w-full max-w-xl lg:order-1 lg:max-w-none">
          <div className="absolute -start-6 -top-6 size-40 rounded-full bg-t-accent/60 blur-2xl" aria-hidden="true" />
          <Img src={h.image} loading="eager" fetchPriority="high" alt="" className="relative aspect-[4/5] w-full rounded-[2.5rem] object-cover shadow-2xl lg:aspect-[6/7]" fallback={<Users className="size-20 opacity-30" aria-hidden="true" />} />
          {story ? (
            <figure className="relative -mt-16 ms-4 me-4 rounded-3xl bg-t-card p-6 shadow-xl sm:-mt-20 sm:ms-8 sm:me-0 sm:max-w-md">
              {/* RTL: the quote mark is mirrored, and the quote stays upright (Nastaliq has no italic, the browser only slants it). */}
              <Quote className="size-7 text-t-primary rtl:-scale-x-100" aria-hidden="true" />
              <blockquote className="font-heading mt-2 text-lg leading-7 italic rtl:not-italic rtl:leading-9">{t(story.text as LocalizedString, lang)}</blockquote>
              {/* Urdu: Nastaliq name and role lines touched at the default leading. */}
              <figcaption className="mt-4 flex items-center gap-3 text-sm rtl:leading-7">
                <Img src={story.imageUrl ?? ""} alt="" className="size-10 rounded-full object-cover" fallback={<Heart className="size-4 opacity-40" aria-hidden="true" />} />
                <span>
                  <bdi className="block font-semibold">{localizedText(story.name, ctx.lang)}</bdi>
                  {localizedText(story.role, ctx.lang) ? <span className="block text-t-muted-fg">{localizedText(story.role, ctx.lang)}</span> : null}
                </span>
              </figcaption>
            </figure>
          ) : null}
        </div>
        <div className="order-1 lg:order-2">
          {t(h.eyebrow, lang) ? (
            <span className="inline-flex items-center gap-2 rounded-full bg-t-accent px-4 py-1.5 text-sm font-semibold text-t-accent-fg">
              <Heart className="size-4" aria-hidden="true" /> {t(h.eyebrow, lang)}
            </span>
          ) : null}
          {/* Urdu: the tall Nastaliq first line touched the eyebrow chip at mt-6. */}
          <h1 className="font-heading mt-6 rtl:mt-10 text-4xl font-semibold leading-[1.12] tracking-tight sm:text-5xl lg:text-6xl">{t(h.title, lang)}</h1>
          <p className="mt-6 max-w-xl text-lg leading-8 text-t-muted-fg">{t(h.subtitle, lang)}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <CtaButton value={h.primaryCta} ctx={ctx} className="t-btn t-btn-primary rounded-full px-7" icon={<ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />} />
            <CtaButton value={h.secondaryCta} ctx={ctx} className="t-btn t-btn-outline rounded-full px-7 text-t-fg" />
          </div>
          {badges.length ? (
            <ul className="mt-10 flex flex-wrap gap-x-8 gap-y-3 text-sm font-medium text-t-muted-fg">
              {badges.map((b, i) => (
                <li key={i} className="flex items-center gap-2 [&_svg]:size-5 [&_svg]:text-t-primary">
                  <Icon name={b.icon} />
                  {/* <bdi>: in Urdu "10,000+ placed" showed as "placed +10,000" */}
                  <bdi>{badgeLabel(b.text, lang)}</bdi>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      </Container>
    </section>
  );
}

/* ---------- Signature: testimonials as story cards ---------- */
/* Testimonial photos are stored as 160px avatar crops (Unsplash `w=160&h=160`). Stretched to ~390px on the 4:3
   story cards they were visibly blurry. Unsplash sources are asked for a card-sized 4:3 crop instead; any other
   URL (an upload) is used as is. */
function storyPhoto(url: string | null | undefined): string {
  if (!url) return "";
  try {
    const u = new URL(url);
    if (u.hostname !== "images.unsplash.com") return url;
    u.searchParams.set("w", "800");
    u.searchParams.set("h", "600");
    return u.toString();
  } catch {
    return url;
  }
}

async function StoryCards({ ctx }: TemplatePageProps) {
  const d = section(ctx, testimonialsSection);
  if (!d) return null;
  const rows = await getTestimonials(ctx.tenant.id, 6);
  if (!rows.length) return null;
  return (
    <section id="testimonials" className="bg-t-muted py-16 sm:py-20">
      <Container>
        <SectionHeading eyebrow={d.eyebrow} title={d.title} subtitle={d.subtitle} lang={ctx.lang} />
        {/* Centred wrapping rows: 5 stories give 3 + 2 centred instead of a row with an empty third slot. */}
        <ul className="flex flex-wrap justify-center gap-6">
          {rows.map((r) => (
            <li key={r.id} className="flex w-full flex-col overflow-hidden rounded-3xl bg-t-card shadow-sm md:w-[calc(50%-0.75rem)] lg:w-[calc((100%-3rem)/3)]">
              <Img src={storyPhoto(r.imageUrl)} alt="" className="aspect-[4/3] w-full object-cover" fallback={<Users className="size-12 opacity-30" aria-hidden="true" />} />
              <div className="flex flex-1 flex-col p-6">
                <Stars n={r.rating} lang={ctx.lang} className="text-t-primary" />
                <blockquote className="font-heading mt-3 flex-1 text-lg leading-7">“{t(r.text as LocalizedString, ctx.lang)}”</blockquote>
                <p className="mt-5 text-sm">
                  <bdi className="font-semibold">{localizedText(r.name, ctx.lang)}</bdi>
                  {localizedText(r.role, ctx.lang) ? <span className="text-t-muted-fg"> · {localizedText(r.role, ctx.lang)}</span> : null}
                </p>
              </div>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}

function Industries({ ctx }: TemplatePageProps) {
  const d = section(ctx, industriesSection);
  if (!d || !d.items.length) return null;
  return (
    <section id="industries" className="py-16 sm:py-20">
      <Container>
        <SectionHeading eyebrow={d.eyebrow} title={d.title} lang={ctx.lang} />
        <ul className="grid grid-cols-2 gap-4 md:grid-cols-3">
          {d.items.map((it, i) => (
            <li key={i}>
              <SmartLink href={it.href || "/jobs"} ctx={ctx} className="group flex h-full flex-col items-start gap-3 rounded-2xl border border-t-border bg-t-card p-4 transition hover:border-t-primary hover:shadow-md sm:flex-row sm:items-center sm:gap-4 sm:p-5">
                <span className="flex size-11 shrink-0 sm:size-12 items-center justify-center rounded-full bg-t-accent text-t-accent-fg transition group-hover:bg-t-primary group-hover:text-t-primary-fg [&_svg]:size-6">
                  <Icon name={it.icon} />
                </span>
                <span className="font-heading min-w-0 text-base font-semibold break-words sm:text-lg">{t(it.title, ctx.lang)}</span>
              </SmartLink>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}

/* Services: photo cards. The shared card falls back to the icon layout for any service without a photo. The
   card clips its own rounded top, so the photo itself is not rounded: rounded-3xl on the <img> gave it
   rounded bottom corners floating inside the card. */
const SERVICES_CLS = "bg-t-muted [&_.t-card]:rounded-3xl [&_.t-card]:shadow-sm";
/* 3-column grids (services, team) drop to 2 columns on tablets, where the 3rd card sat alone in the first
   column. An odd last card is now centred at column width. */
const TABLET_ORPHAN_CLS =
  "sm:max-lg:[&_.grid>*:last-child:nth-child(odd)]:col-span-2 sm:max-lg:[&_.grid>*:last-child:nth-child(odd)]:mx-auto sm:max-lg:[&_.grid>*:last-child:nth-child(odd)]:w-[calc((100%-1.5rem)/2)]";
function Services({ ctx }: TemplatePageProps) {
  return <ServicesBlock ctx={ctx} variant="image" columns={3} className={cn(SERVICES_CLS, TABLET_ORPHAN_CLS)} />;
}

function EmployersCta({ ctx }: TemplatePageProps) {
  const d = section(ctx, employersCtaSection);
  if (!d) return null;
  return (
    <section id="employers" className="py-12 sm:py-16">
      <Container>
        <div className="grid overflow-hidden rounded-[2.5rem] bg-t-secondary text-t-secondary-fg lg:grid-cols-2">
          <Img src={d.image} alt="" className="min-h-64 w-full object-cover" fallback={<Users className="size-14 opacity-30" aria-hidden="true" />} />
          <div className="p-8 sm:p-12 lg:p-14">
            {/* Urdu: at 30px on phones the Nastaliq lines collided ("صحیح" ran into "کرنی ہے"): more leading, smaller size. */}
            <h2 className="font-heading text-3xl font-semibold rtl:leading-[2.1] max-sm:rtl:text-2xl sm:text-4xl">{t(d.title, ctx.lang)}</h2>
            <p className="mt-4 max-w-lg leading-8 opacity-80">{t(d.text, ctx.lang)}</p>
            <div className="mt-8">
              <CtaButton value={d.cta} ctx={ctx} className="t-btn t-btn-accent rounded-full px-7" icon={<ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />} />
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}

/* Stats row: the shared `divide-x` put a divider at the end of the first phone row (2-column wrap), and in
   RTL it dropped the divider between the first two items and drew one at the page edge. Borders are set per
   item instead. Values stay LTR in the Lora heading font in Urdu ("15 yrs", "10,000+", not "yrs 15", "+10,000"). */
const STATS_CLS =
  "border-y border-t-border bg-t-bg [&_dd]:font-semibold [&_dl>*]:border-0! [&_dl>*]:border-t-border max-lg:[&_dl>*:nth-child(even)]:border-s! lg:[&_dl>*:not(:first-child)]:border-s! [&_dd]:whitespace-nowrap rtl:[&_dd]:[direction:ltr] rtl:[&_dd]:[font-family:var(--t-font-heading)]!";

/* Team: the card rounds and clips itself, so the portrait is not rounded (with `soft`'s rounded img its bottom
   corners floated inside the muted card). On phones the 4:5 portraits were ~450px tall each, so they are square there. */
const TEAM_CLS =
  "[&_.t-card]:rounded-3xl [&_.t-card]:shadow-sm [&_.t-card]:border-0 [&_.t-card]:bg-t-muted max-sm:[&_.t-card_img]:aspect-square";

/* Contact split: the map box stretched to the full column height, leaving a tall empty panel under the form. */
const CONTACT_CLS = "lg:[&_div:has(>iframe)]:h-auto! lg:[&_div:has(>iframe)]:aspect-video!";

/* ---------- Home ---------- */
function Home({ ctx }: TemplatePageProps) {
  const jobs = section(ctx, featuredJobsSection);
  return (
    <>
      <Hero ctx={ctx} />
      {renderOrdered(ctx, {
        stats: () => <StatsBlock ctx={ctx} variant="row" className={STATS_CLS} />,
        featuredJobs: () => (jobs ? <FeaturedJobs ctx={ctx} take={jobs.count || 6} eyebrow={t(jobs.eyebrow, ctx.lang)} title={jobs.title} className={cn("bg-t-muted", soft, "[&_.t-btn]:rounded-full")} /> : null),
        industries: () => <Industries ctx={ctx} />,
        services: () => <Services ctx={ctx} />,
        process: () => <ProcessBlock ctx={ctx} variant="timeline" />,
        employersCta: () => <EmployersCta ctx={ctx} />,
        about: () => <AboutBlock ctx={ctx} variant="image-left" className={cn("bg-t-muted", soft, "[&_img]:rounded-[2.5rem]")} />,
        team: () => <TeamBlock ctx={ctx} variant="card" columns={3} className={cn(TEAM_CLS, TABLET_ORPHAN_CLS)} />,
        testimonials: () => <StoryCards ctx={ctx} />,
        faq: () => <FaqBlock ctx={ctx} variant="accordion" />,
        cta: () => <CtaBlock ctx={ctx} variant="card" className="[&>div>div]:rounded-[2.5rem] [&_.t-btn]:rounded-full" />,
        contact: () => <ContactBlock ctx={ctx} layout="split" formKey="contact" className={cn("bg-t-muted", soft, CONTACT_CLS)} />,
      })}
    </>
  );
}

export const components: TemplateComponents = { Layout, Home };
