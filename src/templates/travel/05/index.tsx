/**
 * travel-05 "Safar Luxury" (#805)
 * Luxury honeymoon & Europe, black & gold. Black header with gold serif logo and spaced
 * uppercase nav (custom client header, see ./header.tsx). Full-bleed resort photo hero with serif
 * headline and "Plan my trip" CTA. Packages as large editorial cards; destinations as gold-framed
 * images. Dark luxury, square corners, gold rules.
 */
import * as React from "react";
import Link from "next/link";
import { ArrowRight, Check, Sparkles } from "lucide-react";
import type { TravelPackage } from "@/generated/prisma/client";
import type { TemplateComponents, TemplateLayoutProps, TemplatePageProps } from "@/templates/types";
import { section } from "@/templates/types";
import { heroSection } from "@/templates/shared/sections";
import { destinationsSection, featuredPackagesSection, umrahSection } from "@/templates/shared/packs";
import { renderOrdered } from "@/templates/shared/render";
import { badgeLabel, Container, CtaButton, Img, SectionHeading, SmartLink, WhatsAppFloat } from "@/templates/ui";
import { t, type LocalizedString } from "@/lib/i18n";
import { formatPKR } from "@/lib/utils";
import { gridSizes } from "@/lib/responsive-image";
import {
  AboutBlock,
  AnnouncementBar,
  ContactBlock,
  CtaBlock,
  FaqBlock,
  FeaturesBlock,
  GalleryBlock,
  ProcessBlock,
  ServicesBlock,
  SiteFooter,
  StatsBlock,
  TestimonialsBlock,
} from "@/modules/shared/ui";
import { durationText, kindLabel, packageDestination, travelStrings } from "@/modules/travel/ui";
import { localizedText } from "@/modules/shared/content-types";
import { getFeaturedPackages } from "@/modules/travel/queries";
import { LuxuryHeader } from "./islands";
import { headerCtx } from "@/templates/client-ctx";

/** Contact-form subjects, localized (they were English in Urdu mode). */
const SUBJECTS = {
  en: ["Honeymoon", "Maldives", "Turkey", "Europe", "Tailor-made", "Other"],
  ur: ["ہنی مون", "مالدیپ", "ترکی", "یورپ", "حسبِ خواہش ٹور", "دیگر"],
};

/**
 * The shared blocks' and shared pages' buttons (About "Contact us", CTA "WhatsApp us", the contact form's "Send",
 * /packages "Search packages", the booking form's "Request booking") were sentence-case Jost next to this template's
 * spaced uppercase CTAs; set on <main>, this gives every .t-btn the same small-caps luxury skin on every page.
 * Urdu has no case and letter-spacing breaks Nastaliq joins, so RTL keeps a readable size and normal tracking.
 */
const BTN_SKIN = "[&_.t-btn]:text-xs [&_.t-btn]:uppercase [&_.t-btn]:tracking-[0.25em] rtl:[&_.t-btn]:text-sm rtl:[&_.t-btn]:tracking-normal";

/* `sizes` of the template's own photos (with them Img offers Unsplash candidates, so phones stop loading the 800–1200px
   desktop files: the sweep measured 3–9.5x wasted pixels on the editorial cards, destination tiles and Umrah photo). */
/** Editorial card photo: full container width on phones, half of the bordered card from md (no gap between halves). */
const EDITORIAL_SIZES = gridSizes({ base: 1, md: 2, gap: 0, gapSm: 0, inset: 1 });
/** Destination tiles: 2 per row (gap-x-4, sm:gap-8), 4 from lg, inside the 2-border gold frame (p-1.5 / sm:p-2). */
const DESTINATION_SIZES = gridSizes({ base: 2, lg: 4, gap: 16, gapSm: 32, inset: 16 });
/** Umrah photo: one column, half of the gap-12 grid from lg, inside the p-2 gold frame. */
const UMRAH_SIZES = gridSizes({ base: 1, lg: 2, gap: 48, gapSm: 48, inset: 18 });

/* ---------- Layout ---------- */
function Layout({ ctx, children }: TemplateLayoutProps) {
  return (
    // data-page-hero="dark": inner-page heroes (/contact, /gallery …) become the black band with a gold title and
    // hairline instead of a solid gold slab that broke the black-and-gold look
    <div data-page-hero="dark" className="flex min-h-screen flex-col bg-t-bg text-t-fg">
      <AnnouncementBar ctx={ctx} variant="accent" />
      <LuxuryHeader ctx={headerCtx(ctx)} />
      {/* one light serif weight for every section title: the shared blocks default to font-bold, the signature sections are font-medium.
          lining-nums: Cormorant's old-style figures made "14 Days" read "I4 Days" and sat low next to Urdu digits */}
      <main id="main" className={`flex-1 [font-variant-numeric:lining-nums] [&_section_h2]:font-medium ${BTN_SKIN}`}>{children}</main>
      <div className="h-px w-full bg-t-primary/60" aria-hidden="true" />
      <SiteFooter ctx={ctx} variant="dark" className="[&_h3]:text-t-primary" />
      <WhatsAppFloat ctx={ctx} />
    </div>
  );
}

/* ---------- Hero: full-bleed resort photo ---------- */
function Hero({ ctx }: TemplatePageProps) {
  const h = section(ctx, heroSection);
  if (!h) return null;
  const lang = ctx.lang;
  return (
    <section className="relative flex min-h-[88vh] items-center overflow-hidden bg-t-dark">
      <Img src={h.image} loading="eager" fetchPriority="high" alt="" className="absolute inset-0 h-full w-full object-cover" fallback={<Sparkles className="size-24 opacity-20" aria-hidden="true" />} />
      {/* darker scrim: the 12px gold eyebrow sat at ~3.8:1 on the turquoise lagoon photo; 60–75% keeps it AA */}
      <div className="absolute inset-0 bg-gradient-to-t from-t-bg via-t-bg/75 to-t-bg/60" aria-hidden="true" />
      <Container className="relative py-24 text-center">
        {/* 0.2em on phones: at 0.4em "TAILOR-MADE" split at its hyphen onto a second line at 390 */}
        {t(h.eyebrow, lang) ? <p className="text-xs font-semibold uppercase tracking-[0.2em] text-t-primary text-balance sm:tracking-[0.4em] rtl:text-sm rtl:tracking-normal">{t(h.eyebrow, lang)}</p> : null}
        <div className="mx-auto mt-6 h-px w-16 bg-t-primary" aria-hidden="true" />
        <h1 className="font-heading mx-auto mt-6 max-w-4xl text-5xl font-medium leading-[1.05] text-balance sm:text-6xl lg:text-7xl">{t(h.title, lang)}</h1>
        {/* Urdu: leading-8 at text-lg made the Nastaliq lines collide */}
        <p className="mx-auto mt-6 max-w-2xl text-lg leading-8 text-t-fg/85 rtl:leading-[2.1]">{t(h.subtitle, lang)}</p>
        <div className="mt-10 flex flex-wrap justify-center gap-4">
          <CtaButton value={h.primaryCta} ctx={ctx} className="t-btn t-btn-primary uppercase tracking-[0.25em] text-xs rtl:tracking-normal rtl:text-sm" icon={<ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />} />
          <CtaButton value={h.secondaryCta} ctx={ctx} className="t-btn t-btn-outline text-xs uppercase tracking-[0.25em] text-t-fg rtl:tracking-normal rtl:text-sm" />
        </div>
        {h.badges?.length ? (
          <ul className="mt-12 flex flex-wrap justify-center gap-x-10 gap-y-3 text-[11px] uppercase tracking-[0.3em] text-t-fg/75 rtl:text-sm rtl:tracking-normal">
            {h.badges.map((b, i) => (
              <li key={i}>
                <bdi>{badgeLabel(b.text, lang)}</bdi>
              </li>
            ))}
          </ul>
        ) : null}
      </Container>
    </section>
  );
}

/* ---------- Signature: editorial package cards ---------- */
function EditorialCard({ pkg, ctx, flip }: { pkg: TravelPackage; ctx: TemplatePageProps["ctx"]; flip?: boolean }) {
  const lang = ctx.lang;
  const title = t(pkg.title as LocalizedString, lang);
  // the dash stays with the word before it: balanced lines started with "– 14 Days" on phones and tablets
  const displayTitle = title.replace(/ ([–—-]) /g, " $1 ");
  return (
    <article className={`group grid gap-0 border border-t-border md:grid-cols-2 ${flip ? "md:[&>*:first-child]:order-2" : ""}`}>
      {/* the image fills the row instead of setting its height: a portrait photo at lg:aspect-auto made
          the first card ~1,300px tall with the text floating at the bottom of an empty half.
          Side by side from md: stacked 4:3 cards were ~840px each on tablets */}
      <div className="relative aspect-[4/3] overflow-hidden md:aspect-auto md:min-h-[22rem] lg:min-h-[26rem]">
        <Img src={pkg.images[0]} alt={title} sizes={EDITORIAL_SIZES} className="absolute inset-0 h-full w-full object-cover transition duration-700 group-hover:scale-105" fallback={<Sparkles className="size-12 opacity-30" aria-hidden="true" />} />
      </div>
      <div className="flex flex-col justify-center p-8 md:p-10 lg:p-12">
        <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-t-primary rtl:text-xs rtl:leading-7 rtl:tracking-normal">
          {kindLabel(pkg.kind, lang)} · <bdi>{packageDestination(pkg, lang)}</bdi>
        </p>
        {/* text-balance: "Umrah Economy – 14 / Days" left a one-word last line on phones */}
        <h3 className="font-heading mt-4 text-3xl font-medium leading-tight text-balance sm:text-4xl md:text-3xl lg:text-4xl">
          <Link href={`/packages/${pkg.slug}`} className="hover:text-t-primary">
            {displayTitle}
          </Link>
        </h3>
        <div className="my-6 h-px w-12 bg-t-primary" aria-hidden="true" />
        {/* Urdu: text-sm's 20px line box clipped Nastaliq descenders */}
        <p className="text-sm text-t-muted-fg rtl:leading-7">{durationText(pkg, lang)}</p>
        <p className="mt-2 text-sm text-t-muted-fg rtl:leading-8">
          {/* Urdu "سے شروع" is a postposition: it follows the price (as in the shared PackageCard) */}
          {lang === "ur" ? null : <>{t(travelStrings.from, lang)} </>}
          <span className="font-heading whitespace-nowrap text-2xl text-t-fg">{formatPKR(pkg.price)}</span>
          {lang === "ur" ? <> {t(travelStrings.from, lang)}</> : null} {localizedText(pkg.priceNote, lang) ? <span>· <bdi>{localizedText(pkg.priceNote, lang)}</bdi></span> : null}
        </p>
        {/* every card had an identical "View package" link; name it after the package for screen readers */}
        <Link href={`/packages/${pkg.slug}`} className="mt-8 inline-flex items-center gap-2 self-start whitespace-nowrap text-[11px] font-bold uppercase tracking-[0.3em] text-t-primary rtl:text-sm rtl:font-normal rtl:tracking-normal" aria-label={`${t(travelStrings.viewPackage, lang)}: ${title}`}>
          {t(travelStrings.viewPackage, lang)} <ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />
        </Link>
      </div>
    </article>
  );
}

async function Packages({ ctx }: TemplatePageProps) {
  const fp = section(ctx, featuredPackagesSection);
  if (!fp) return null;
  // Four editorial cards at most: six near-full-screen cards made the home page ~2,700px of
  // packages on desktop (~4,000px on phones) before any other section. "View all" lists the rest.
  const items = await getFeaturedPackages(ctx.tenant.id, Math.min(fp.count || 4, 4));
  if (!items.length) return null;
  return (
    <section id="packages" className="py-20 sm:py-28">
      <Container>
        <SectionHeading eyebrow={fp.eyebrow} title={fp.title} lang={ctx.lang} />
        <div className="space-y-8">
          {items.map((p, i) => (
            <EditorialCard key={p.id} pkg={p} ctx={ctx} flip={i % 2 === 1} />
          ))}
        </div>
        <div className="mt-12 text-center">
          <CtaButton value={fp.cta} ctx={ctx} className="t-btn t-btn-outline text-xs uppercase tracking-[0.25em] text-t-fg rtl:tracking-normal rtl:text-sm" />
        </div>
      </Container>
    </section>
  );
}

/* ---------- Signature: gold-framed destinations ---------- */
function Destinations({ ctx }: TemplatePageProps) {
  const d = section(ctx, destinationsSection);
  if (!d || !d.items?.length) return null;
  return (
    <section id="destinations" className="border-y border-t-primary/30 bg-t-muted py-20 sm:py-28">
      <Container>
        <SectionHeading eyebrow={d.eyebrow} title={d.title} lang={ctx.lang} />
        {/* two per row on phones (four stacked 3:4 tiles were ~2,300px of scrolling) and centred wrapping rows,
            so an odd count never leaves an orphan tile at the start of a row */}
        <ul className="flex flex-wrap justify-center gap-x-4 gap-y-8 sm:gap-8">
          {d.items.map((it, i) => (
            <li key={i} className="w-[calc(50%-0.5rem)] sm:w-[calc(50%-1rem)] lg:w-[calc(25%-1.5rem)]">
              <SmartLink href={it.href || "/packages"} ctx={ctx} className="group block">
                <div className="border border-t-primary p-1.5 transition group-hover:bg-t-primary/10 sm:p-2">
                  <div className="overflow-hidden border border-t-primary/40">
                    <Img src={it.image} alt="" sizes={DESTINATION_SIZES} crop={3 / 4} className="aspect-[3/4] w-full object-cover transition duration-700 group-hover:scale-105" />
                  </div>
                </div>
                <h3 className="font-heading mt-3 text-center text-xl font-normal sm:mt-4 sm:text-2xl">{t(it.name, ctx.lang)}</h3>
                {t(it.note, ctx.lang) ? <p className="mt-1 text-center text-[10px] uppercase tracking-[0.15em] text-t-primary sm:text-[11px] sm:tracking-[0.25em] rtl:text-xs rtl:tracking-normal">{t(it.note, ctx.lang)}</p> : null}
              </SmartLink>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}

/* ---------- Umrah: gold-ruled feature ---------- */
function Umrah({ ctx }: TemplatePageProps) {
  const u = section(ctx, umrahSection);
  if (!u) return null;
  const lang = ctx.lang;
  return (
    <section id="umrah" className="py-20 sm:py-28">
      <Container className="grid items-center gap-12 lg:grid-cols-2">
        {/* 4:3 while the photo is stacked above the copy (phones and tablets: at 768 the full-width 4:5 frame was
            ~900px of photo before the Umrah text); 4:5 beside the copy from lg */}
        <div className="border border-t-primary p-2">
          <Img src={u.image} alt="" sizes={UMRAH_SIZES} className="aspect-[4/3] w-full object-cover lg:aspect-[4/5]" fallback={<Sparkles className="size-14 opacity-30" aria-hidden="true" />} />
        </div>
        <div>
          {/* Urdu: a readable eyebrow, and more room above the heading (Nastaliq ascenders ran into the eyebrow) */}
          <span className="text-xs font-semibold uppercase tracking-[0.4em] text-t-primary rtl:text-sm rtl:tracking-normal">{lang === "ur" ? "مقدس سفر" : "Sacred journeys"}</span>
          <h2 className="font-heading mt-4 text-4xl font-medium leading-tight text-balance sm:text-5xl rtl:mt-6">{t(u.title, lang)}</h2>
          <div className="my-6 h-px w-16 bg-t-primary" aria-hidden="true" />
          <p className="text-lg text-t-muted-fg rtl:leading-[2.1]">{t(u.text, lang)}</p>
          {u.points?.length ? (
            <ul className="mt-6 space-y-3">
              {u.points.map((p, i) => (
                <li key={i} className="flex items-start gap-3 text-sm rtl:leading-7">
                  {/* Urdu: a 28px line box for Nastaliq, the check moved down to its first line */}
                  <Check className="mt-0.5 size-4 shrink-0 text-t-primary rtl:mt-1.5" aria-hidden="true" /> {t(p.text, lang)}
                </li>
              ))}
            </ul>
          ) : null}
          <div className="mt-10">
            <CtaButton value={u.cta} ctx={ctx} className="t-btn t-btn-primary text-xs uppercase tracking-[0.25em] rtl:tracking-normal rtl:text-sm" />
          </div>
        </div>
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
        featuredPackages: () => <Packages ctx={ctx} />,
        destinations: () => <Destinations ctx={ctx} />,
        umrah: () => <Umrah ctx={ctx} />,
        services: () => <ServicesBlock ctx={ctx} variant="list" className="border-t border-t-primary/30" />,
        features: () => <FeaturesBlock ctx={ctx} variant="grid" columns={4} className="bg-t-muted [&_li]:border-t-primary/30" />,
        process: () => <ProcessBlock ctx={ctx} variant="timeline" />,
        stats: () => <StatsBlock ctx={ctx} variant="row" className="border-y border-t-primary/30 bg-t-bg [&_dd]:font-medium" />,
        about: () => <AboutBlock ctx={ctx} variant="split" />,
        gallery: () => <GalleryBlock ctx={ctx} variant="masonry" columns={3} className="bg-t-muted" />,
        testimonials: () => <TestimonialsBlock ctx={ctx} variant="single" />,
        faq: () => <FaqBlock ctx={ctx} variant="accordion" className="bg-t-muted" />,
        // a neutral black wash framed by gold rules: the default dark+gold mix tinted the skyline photo olive
        // text-balance: the Urdu title left "ہیں؟" alone on the second line at 390
        cta: () => <CtaBlock ctx={ctx} variant="banner" overlayClassName="bg-black/75" className="border-y border-t-primary/40 [&_h2]:text-balance" />,
        // the split layout's map is lg:h-full and stretched down to the footer; keep it a 16:9 box
        contact: () => (
          <ContactBlock
            ctx={ctx}
            layout="split"
            formKey="contact"
            subjectOptions={SUBJECTS[ctx.lang === "ur" ? "ur" : "en"]}
            className="lg:[&_div:has(>iframe)]:aspect-video! lg:[&_div:has(>iframe)]:h-auto!"
          />
        ),
      })}
    </>
  );
}

export const components: TemplateComponents = { Layout, Home };
