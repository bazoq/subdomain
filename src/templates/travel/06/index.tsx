/**
 * travel-06 "Family Trips" (#806)
 * Friendly family holidays, teal & coral. Teal rounded header, playful logo, coral CTA.
 * Illustrated-feel hero with rounded photo blobs, headline and trust badges. Destinations as
 * circular tiles; process as bubbles; testimonials with family photos. Rounded, pastel bands.
 */
import * as React from "react";
import { ArrowRight, Check, Smile, Sun } from "lucide-react";
import type { TemplateComponents, TemplateLayoutProps, TemplatePageProps } from "@/templates/types";
import { section } from "@/templates/types";
import { heroSection, processSection } from "@/templates/shared/sections";
import { destinationsSection, featuredPackagesSection, umrahSection } from "@/templates/shared/packs";
import { renderOrdered } from "@/templates/shared/render";
import { badgeLabel, Container, CtaButton, Icon, Img, SectionHeading, SmartLink, WhatsAppFloat } from "@/templates/ui";
import { t } from "@/lib/i18n";
import { getServices } from "@/modules/shared/queries";
import {
  AboutBlock,
  AnnouncementBar,
  ContactBlock,
  CtaBlock,
  FaqBlock,
  FeaturesBlock,
  GalleryBlock,
  ServicesBlock,
  SiteFooter,
  SiteHeader,
  StatsBlock,
  TestimonialsBlock,
} from "@/modules/shared/ui";
import { FeaturedPackages, UmrahHighlights } from "@/modules/travel/ui";

/* Header on the teal band:
 * - coral CTA (the shared CTA is a teal `.t-btn-primary`, which read as plain text on the teal bar), in the bar and
 *   in the mobile drawer; `.t-btn*` live in `@layer components`, so these utilities win without `!`
 * - brand, CTA and nav links never shrink or wrap, so the brand is not cut to "Family Trips Pak…"
 * - the active nav link is a white pill, a little stronger than the shared dark-variant tint */
const HEADER_CLS = [
  "rounded-[calc(var(--t-radius)*1.5)] bg-t-primary text-t-primary-fg shadow-lg",
  "[&_a.t-btn]:rounded-full [&_a.t-btn]:border-transparent [&_a.t-btn]:bg-t-accent [&_a.t-btn]:text-t-accent-fg [&_a.t-btn:hover]:bg-t-accent [&_a.t-btn:hover]:opacity-90",
  "[&>div>div>.t-btn]:shrink-0 [&>div>div>.t-btn]:whitespace-nowrap",
  "[&>div>a:first-child]:shrink-0 [&_nav>a]:rounded-full [&>div>nav_a]:whitespace-nowrap",
  "[&>div>nav>a[aria-current=page]]:bg-white/15 [&>div>nav>a[aria-current=page]]:text-t-primary-fg",
].join(" ");

/* Contact-form subjects, localized (they were English in Urdu mode). */
const SUBJECTS: Record<"en" | "ur", string[]> = {
  en: ["Family holiday", "School trip", "Group tour", "Umrah", "Other"],
  ur: ["فیملی چھٹیاں", "اسکول ٹرپ", "گروپ ٹور", "عمرہ", "دیگر"],
};

/* ---------- Layout: teal rounded header, coral CTA ---------- */
function Layout({ ctx, children }: TemplateLayoutProps) {
  return (
    // inner-page heroes become the muted band with a gap under the floating teal header (a teal band merged with it)
    <div data-page-hero="muted" data-page-hero-gap className="flex min-h-screen flex-col bg-t-bg">
      <AnnouncementBar ctx={ctx} variant="accent" />
      <div className="sticky top-0 z-50 px-2 pt-2 sm:px-4">
        <SiteHeader
          ctx={ctx}
          variant="dark"
          sticky={false}
          cta={{ label: { en: "Plan a family trip", ur: "فیملی ٹرپ پلان کریں" }, href: "/contact" }}
          className={HEADER_CLS}
        />
      </div>
      <main id="main" className="flex-1">{children}</main>
      <SiteFooter ctx={ctx} variant="primary" className="mt-6 rounded-t-[calc(var(--t-radius)*2)]" />
      <WhatsAppFloat ctx={ctx} />
    </div>
  );
}

/* ---------- Hero: rounded photo blobs ---------- */
function Hero({ ctx }: TemplatePageProps) {
  const h = section(ctx, heroSection);
  if (!h) return null;
  const lang = ctx.lang;
  const pics = [h.image, ...(h.slides ?? [])].filter(Boolean).slice(0, 3);
  while (pics.length < 3) pics.push("");
  return (
    <section className="relative overflow-hidden">
      <div className="pointer-events-none absolute -start-20 top-10 size-72 rounded-full bg-t-muted" aria-hidden="true" />
      <div className="pointer-events-none absolute -end-16 bottom-0 size-56 rounded-full bg-t-accent/15" aria-hidden="true" />
      <Container className="relative grid items-center gap-12 py-16 lg:grid-cols-2 lg:py-24">
        <div className="t-fade-up">
          {t(h.eyebrow, lang) ? (
            <span className="inline-flex items-center gap-2 rounded-full bg-t-accent/15 px-4 py-1.5 text-sm font-bold text-[color-mix(in_oklab,var(--t-accent)_75%,black)]">
              <Sun className="size-4" aria-hidden="true" /> {t(h.eyebrow, lang)}
            </span>
          ) : null}
          {/* Urdu: Nastaliq at 6xl with the global 1.9 RTL leading broke the title into 3 lines with a lone last word, so the
              RTL sizes step down and the lines are balanced */}
          <h1 className="font-heading mt-5 text-balance text-4xl font-extrabold leading-[1.05] text-t-fg sm:text-5xl lg:text-6xl rtl:text-3xl rtl:sm:text-4xl rtl:lg:text-5xl">{t(h.title, lang)}</h1>
          <p className="mt-5 max-w-lg text-lg leading-8 text-t-muted-fg">{t(h.subtitle, lang)}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <CtaButton value={h.primaryCta} ctx={ctx} className="t-btn t-btn-accent rounded-full px-7" icon={<ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />} />
            <CtaButton value={h.secondaryCta} ctx={ctx} className="t-btn t-btn-outline rounded-full text-t-primary" />
          </div>
          {h.badges?.length ? (
            <ul className="mt-8 flex flex-wrap gap-3">
              {h.badges.map((b, i) => (
                <li key={i} className="flex items-center gap-2 rounded-full border-2 border-dashed border-t-primary/40 bg-t-card px-4 py-2 text-sm font-semibold text-t-primary">
                  <Icon name={b.icon} className="size-4 shrink-0" /> <bdi>{badgeLabel(b.text, lang)}</bdi>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
        <div className="relative mx-auto grid w-full max-w-md grid-cols-2 gap-4">
          <Img src={pics[0]} alt="" className="col-span-2 aspect-[5/4] w-full object-cover [border-radius:45%_55%_50%_50%/55%_45%_55%_45%]" fallback={<Smile className="size-14 opacity-30" aria-hidden="true" />} />
          <Img src={pics[1]} alt="" className="aspect-square w-full object-cover [border-radius:60%_40%_50%_50%/50%_60%_40%_50%]" fallback={<Sun className="size-10 opacity-30" aria-hidden="true" />} />
          <Img src={pics[2]} alt="" className="aspect-square w-full object-cover [border-radius:40%_60%_60%_40%/55%_45%_55%_45%]" fallback={<Smile className="size-10 opacity-30" aria-hidden="true" />} />
          {/* inset on phones: -end-3 left the badge 4px from the screen edge */}
          <span className="absolute end-0 top-6 flex size-16 rotate-12 sm:-end-3 items-center justify-center rounded-full bg-t-accent text-t-accent-fg shadow-lg" aria-hidden="true">
            <Smile className="size-8" aria-hidden="true" />
          </span>
        </div>
      </Container>
    </section>
  );
}

/* ---------- Signature: circular destination tiles ---------- */
function Destinations({ ctx }: TemplatePageProps) {
  const d = section(ctx, destinationsSection);
  if (!d || !d.items?.length) return null;
  return (
    <section id="destinations" className="py-16 sm:py-20">
      <Container>
        <SectionHeading eyebrow={d.eyebrow} title={d.title} lang={ctx.lang} />
        {/* max-w-md below lg keeps the tiles in balanced pairs: at 640-1023px three fitted on a row and the fourth
            sat alone under them */}
        <ul className="mx-auto flex max-w-md flex-wrap justify-center gap-8 lg:max-w-none">
          {d.items.map((it, i) => (
            <li key={i} className="w-40 sm:w-48">
              <SmartLink href={it.href || "/packages"} ctx={ctx} className="group block text-center">
                {/* mint fill + icon fallback: a lazy photo that is still loading (or a tile without one) showed as an
                    empty white circle */}
                <div className="mx-auto size-36 overflow-hidden rounded-full border-4 border-t-muted bg-t-muted shadow-md transition group-hover:border-t-accent sm:size-44">
                  <Img src={it.image} alt="" className="h-full w-full object-cover transition duration-500 group-hover:scale-110" fallback={<Icon name="MapPin" className="size-10 text-t-primary opacity-40" />} />
                </div>
                <p className="font-heading mt-4 text-lg font-bold text-t-fg group-hover:text-t-primary">{t(it.name, ctx.lang)}</p>
                {t(it.note, ctx.lang) ? <p className="text-xs font-semibold text-[color-mix(in_oklab,var(--t-accent)_75%,black)]">{t(it.note, ctx.lang)}</p> : null}
              </SmartLink>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}

/* ---------- Signature: process bubbles ---------- */
function Bubbles({ ctx }: TemplatePageProps) {
  const p = section(ctx, processSection);
  if (!p || !p.steps?.length) return null;
  const lang = ctx.lang;
  return (
    // Lighter outer padding than a plain band: the rounded mint card already frames the section, and the full band
    // padding stacked on the previous section's left about 160px of empty cream above the card.
    <section id="process" className="py-10 sm:py-12">
      <Container>
        <div className="rounded-[calc(var(--t-radius)*2)] bg-t-muted px-6 py-12 sm:px-12">
          <SectionHeading eyebrow={p.eyebrow} title={p.title} lang={lang} />
          {/* 3 columns from lg: at 640-1023px the cards were under 200px wide and the step titles wrapped; below lg the
              bubbles stack in a centred column */}
          <ol className="mx-auto grid max-w-md gap-10 lg:max-w-none lg:grid-cols-3 lg:gap-8">
            {p.steps.map((s, i) => (
              <li key={i} className="relative rounded-[calc(var(--t-radius)*2)] bg-t-card p-6 pt-10 text-center shadow-sm">
                <span className="absolute -top-6 start-1/2 flex size-12 -translate-x-1/2 items-center justify-center rounded-full bg-t-accent font-heading text-lg font-extrabold text-t-accent-fg shadow-md rtl:translate-x-1/2">{i + 1}</span>
                <span className="mx-auto flex size-14 items-center justify-center rounded-full bg-t-primary/10 text-t-primary [&_svg]:size-7">
                  <Icon name={s.icon} />
                </span>
                <h3 className="font-heading mt-4 text-xl font-bold">{t(s.title, lang)}</h3>
                <p className="mt-2 text-sm text-t-muted-fg">{t(s.text, lang)}</p>
              </li>
            ))}
          </ol>
        </div>
      </Container>
    </section>
  );
}

/* ---------- Umrah: soft band ---------- */
function Umrah({ ctx }: TemplatePageProps) {
  const u = section(ctx, umrahSection);
  if (!u) return null;
  const lang = ctx.lang;
  return (
    <>
      {/* The band and the highlight cards are sibling sections. The band carries id="umrah" (so #umrah lands on the
          heading, not on the cards below it) and the cards get id={null} to avoid a duplicate id. */}
      {/* same lighter top padding as the process card: the full band padding stacked on the destinations padding left
          about 160px of empty cream above the rounded band */}
      <section id="umrah" className="pt-10 sm:pt-12">
        <Container>
          <div className="grid items-center gap-10 rounded-[calc(var(--t-radius)*2)] bg-t-primary p-8 text-t-primary-fg sm:p-12 lg:grid-cols-2">
            <div>
              <h2 className="font-heading text-3xl font-extrabold sm:text-4xl">{t(u.title, lang)}</h2>
              <p className="mt-4 text-t-primary-fg/85">{t(u.text, lang)}</p>
              {u.points?.length ? (
                <ul className="mt-6 space-y-2">
                  {u.points.map((pt, i) => (
                    <li key={i} className="flex items-center gap-2 text-sm">
                      <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-t-accent text-t-accent-fg">
                        <Check className="size-3.5" aria-hidden="true" />
                      </span>
                      {t(pt.text, lang)}
                    </li>
                  ))}
                </ul>
              ) : null}
              <div className="mt-8">
                <CtaButton value={u.cta} ctx={ctx} className="t-btn t-btn-accent rounded-full" />
              </div>
            </div>
            <Img src={u.image} alt="" className="aspect-[4/3] w-full rounded-[calc(var(--t-radius)*2)] object-cover" fallback={<Icon name="Moon" className="size-14 opacity-40" />} />
          </div>
        </Container>
      </section>
      {/* the highlights' own heading ("Umrah with peace of mind") repeated the band's title right above it, so only its
          cards are shown */}
      <UmrahHighlights ctx={ctx} id={null} showHeading={false} showPackages={false} className="pt-10 sm:pt-12 [&_li]:rounded-[calc(var(--t-radius)*1.5)]" />
    </>
  );
}

/* ---------- CTA: rounded photo card ----------
 * Used on the home page and, as the `Cta` slot, on the shared inner pages (/services, /faq): those ended with the
 * stock full-bleed, square-cornered photo banner, unlike the home page. The card gets the same doubled radius as
 * the Umrah band and the process card. */
function Cta({ ctx }: TemplatePageProps) {
  return <CtaBlock ctx={ctx} variant="card" className="[&>div>div]:rounded-[calc(var(--t-radius)*2)]" />;
}

/* Testimonials as centred wrapping rows instead of the fixed grid (flex-basis matches the grid's gap-5). */
const REVIEW_ROWS =
  "sm:[&_div.grid]:flex sm:[&_div.grid]:flex-wrap sm:[&_div.grid]:justify-center sm:[&_div.grid>*]:w-[calc((100%-1.25rem)/2)] lg:[&_div.grid>*]:w-[calc((100%-2.5rem)/3)]";

/* ---------- Home ---------- */
async function Home({ ctx }: TemplatePageProps) {
  const fp = section(ctx, featuredPackagesSection);
  // Services grid width from the count, so no card sits alone on a row (4 services in 3 columns left "Travel
  // Insurance" orphaned). Same `take` as ServicesBlock's default.
  const serviceCount = (await getServices(ctx.tenant.id, { take: 9 })).length;
  const serviceColumns: 2 | 3 | 4 = serviceCount <= 2 ? 2 : serviceCount % 3 !== 0 && serviceCount % 4 === 0 ? 4 : 3;
  return (
    <>
      <Hero ctx={ctx} />
      {renderOrdered(ctx, {
        featuredPackages: () => (fp ? <FeaturedPackages ctx={ctx} take={fp.count || 6} eyebrow={t(fp.eyebrow, ctx.lang)} title={fp.title} className="bg-t-muted [&_article]:rounded-[calc(var(--t-radius)*1.5)]" /> : null),
        destinations: () => <Destinations ctx={ctx} />,
        umrah: () => <Umrah ctx={ctx} />,
        // 4 columns only from xl: at 1024-1279px the cards were about 225px wide, descriptions were clamped mid-sentence
        // and the price notes wrapped onto 3 lines, so that range shows 2 x 2 (only for 4 columns, so the shared
        // orphan-card handling stays on for other counts)
        services: () => (
          <ServicesBlock
            ctx={ctx}
            variant="icon"
            columns={serviceColumns}
            className={serviceColumns === 4 ? "bg-t-muted lg:max-xl:[&_div.grid:has(>a)]:grid-cols-2" : "bg-t-muted"}
          />
        ),
        features: () => <FeaturesBlock ctx={ctx} variant="grid" columns={4} className="[&_li]:rounded-[calc(var(--t-radius)*1.5)]" />,
        process: () => <Bubbles ctx={ctx} />,
        // coral text is deepened (accent 75% + black, about 5:1): the bright coral was 2.7:1 on the cream/pastel bands
        stats: () => <StatsBlock ctx={ctx} variant="cards" className="bg-t-accent/10 [&_dd]:text-[color-mix(in_oklab,var(--t-accent)_75%,black)]" />,
        // at 1024-1279px the text column is narrow and the 3 highlight columns broke "24/7 WhatsApp support on tour"
        // onto 4 lines: stack them there
        about: () => <AboutBlock ctx={ctx} variant="image-left" className="lg:max-xl:[&_ul.grid]:grid-cols-1" />,
        gallery: () => <GalleryBlock ctx={ctx} variant="grid" columns={4} className="bg-t-muted" />,
        // centred wrapping rows (2 / 3 per row): 5 reviews in the 3-column grid left an empty slot at the end
        testimonials: () => <TestimonialsBlock ctx={ctx} variant="grid" columns={3} className={REVIEW_ROWS} />,
        faq: () => <FaqBlock ctx={ctx} variant="accordion" className="bg-t-muted" />,
        cta: () => <Cta ctx={ctx} />,
        contact: () => (
          <ContactBlock
            ctx={ctx}
            layout="split"
            formKey="contact"
            subjectOptions={SUBJECTS[ctx.lang === "ur" ? "ur" : "en"]}
            // the split-layout map was `lg:h-full` and ran down past the section into the footer; now a 16:9 box
            className="bg-t-muted lg:[&_div:has(>iframe)]:aspect-video! lg:[&_div:has(>iframe)]:h-auto!"
          />
        ),
      })}
    </>
  );
}

export const components: TemplateComponents = { Layout, Home, Cta };
