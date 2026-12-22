/**
 * travel-07 "Desert Rose" (#807)
 * Dubai & Gulf getaways, sand & sunset. Sand header with terracotta logo. Sunset-gradient hero
 * with a skyline silhouette, headline and package-kind tabs. Packages as postcard cards;
 * destinations strip with sunset overlays. Warm gradients, rounded-lg, postcard motifs.
 */
import * as React from "react";
import Link from "next/link";
import { ArrowRight, Check, MapPin, Stamp, Sunset } from "lucide-react";
import type { TravelPackage } from "@/generated/prisma/client";
import type { TemplateComponents, TemplateLayoutProps, TemplatePageProps } from "@/templates/types";
import { section } from "@/templates/types";
import { heroSection } from "@/templates/shared/sections";
import { destinationsSection, featuredPackagesSection, umrahSection } from "@/templates/shared/packs";
import { renderOrdered } from "@/templates/shared/render";
import { Container, CtaButton, Icon, Img, SectionHeading, SmartLink, WhatsAppFloat } from "@/templates/ui";
import { t, type LocalizedString } from "@/lib/i18n";
import { gridSizes } from "@/lib/responsive-image";
import { cn, formatPKR } from "@/lib/utils";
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
  SiteHeader,
  StatsBlock,
  TestimonialsBlock,
} from "@/modules/shared/ui";
import { PackageTabs, durationText, kindLabel, packageDestination, travelStrings } from "@/modules/travel/ui";
import { getFeaturedPackages, getPackages } from "@/modules/travel/queries";
import { getServices } from "@/modules/shared/queries";

/**
 * Sand header overrides (the shared light header is kept):
 * - the header is an opaque sand bar;
 * - the unlayered `.t-btn` beats `hidden md:inline-flex`, so "Explore packages" leaked onto phones, wrapped onto
 *   2 lines and cut the brand to "Desert Rose To…"; it is hidden below md (the drawer has its own CTA);
 * - CTA and nav links never wrap;
 * - the drawer brand is terracotta like the header brand (it was plain ink).
 */
const HEADER_CLS =
  "bg-t-muted [&_a>span.font-heading]:text-t-primary [&_#mobile-nav_span.font-heading]:text-t-primary [&_nav>a]:whitespace-nowrap max-md:[&>div>div>.t-btn]:hidden! [&>div>div>.t-btn]:shrink-0 [&>div>div>.t-btn]:whitespace-nowrap";

const HEADER_CTA = { label: { en: "Explore packages", ur: "پیکجز دیکھیں" }, href: "/packages" };

/** Contact-form subjects, localized (they were English in Urdu mode). */
const SUBJECTS = {
  en: ["Dubai", "Baku", "Istanbul", "Desert safari", "Umrah", "Other"],
  ur: ["دبئی", "باکو", "استنبول", "ڈیزرٹ سفاری", "عمرہ", "دیگر"],
};

const UMRAH_EYEBROW: LocalizedString = { en: "Umrah", ur: "عمرہ" };

/* Image `sizes` (the rendered width at each breakpoint) so the Unsplash photos get right-sized candidates: the
   fixed 800–1600px files were 4–9× the pixels of their boxes on phones and in the 4-up strip. */
// postcards: 1 / 2 / 3 per row, gap-6, inside the card's 12px padding + 1px border
const POSTCARD_SIZES = gridSizes({ base: 1, sm: 2, lg: 3, gap: 24, gapSm: 24, inset: 26 });
// destination tiles: 2 per row, 4 from lg (gap-3 / sm:gap-4)
const DESTINATION_SIZES = gridSizes({ base: 2, lg: 4, gap: 12, gapSm: 16 });
// Umrah photo: full width while stacked, half of the 2-column row from lg (gap-10), inside the 12px framed card
const UMRAH_SIZES = gridSizes({ base: 1, lg: 2, gap: 40, gapSm: 40, inset: 26 });

/* ---------- Layout: sand header ---------- */
function Layout({ ctx, children }: TemplateLayoutProps) {
  return (
    // Marcellus ships one weight: without font-synthesis:none every bold heading got a smeared faux-bold
    // Urdu: the Nastaliq ascenders of section titles touched the small eyebrow above them (8px gap); give them room
    <div className="flex min-h-screen flex-col bg-t-bg [font-synthesis:none] rtl:[&_.t-eyebrow+h2]:mt-4">
      <AnnouncementBar ctx={ctx} variant="dark" />
      <SiteHeader ctx={ctx} variant="light" cta={HEADER_CTA} className={HEADER_CLS} />
      <main id="main" className="flex-1">{children}</main>
      <SiteFooter ctx={ctx} variant="dark" />
      <WhatsAppFloat ctx={ctx} />
    </div>
  );
}

/* ---------- Skyline silhouette (inline SVG, currentColor) ---------- */
function Skyline({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 1200 160" preserveAspectRatio="none" className={className} aria-hidden="true" fill="currentColor">
      <path d="M0 160V120h40V90h20v30h30V70h15v50h25V100h20v20h30V40l12-20 12 20v80h25V85h20v35h30V60h18v60h30V95h25v25h20V50l10-30 10 30v70h30V80h25v40h30V30l15-25 15 25v90h20V70h20v50h35V100h25v20h30V55h20v65h30V90h25v30h40V60h15v60h30V95h25v25h30V45l14-25 14 25v75h20V80h25v40h30V100h20v20h40V70h20v50h35V90h25v30h40V60l12-20 12 20v60h30V85h25v35h30V30l15-25 15 25v90h20v40z" />
    </svg>
  );
}

/* ---------- Hero: sunset gradient + skyline + tabs ---------- */
async function Hero({ ctx }: TemplatePageProps) {
  const h = section(ctx, heroSection);
  if (!h) return null;
  const lang = ctx.lang;
  // Kind counts, so the tabs only offer kinds that have packages ("Hajj", "Corporate" and "Visa services"
  // opened "No packages match your search" with showEmpty).
  const { kinds } = await getPackages(ctx.tenant.id, { take: 1 });
  return (
    // The amber glow is a band at the top (terracotta from 25% down): with the terracotta stop at 50%, the white
    // headline sat on amber-orange (2.9–3.2:1 measured at 390) and the 85% white subtitle under 4.5:1.
    <section className="relative overflow-hidden bg-gradient-to-b from-t-accent via-t-primary via-25% to-t-secondary text-t-primary-fg">
      {h.image ? <Img src={h.image} priority sizes="100vw" alt="" className="absolute inset-0 h-full w-full object-cover opacity-30 mix-blend-multiply" /> : null}
      {/* The setting sun sits on the skyline; it used to hang behind the eyebrow and headline, putting white
          text on bright yellow. */}
      <div className="pointer-events-none absolute -bottom-10 start-1/2 size-40 -translate-x-1/2 rounded-full bg-t-accent shadow-[0_0_120px_40px_rgba(251,191,36,0.35)] rtl:translate-x-1/2 sm:-bottom-16 sm:size-56" aria-hidden="true" />
      <Container className="relative pb-40 pt-24 text-center lg:pt-32">
        {t(h.eyebrow, lang) ? (
          <span className={cn("inline-flex items-center gap-2 rounded-full bg-t-secondary/40 px-4 py-1.5 text-xs font-bold backdrop-blur", lang === "ur" ? "text-sm" : "uppercase tracking-[0.3em]")}>
            <Sunset className="size-4 shrink-0" aria-hidden="true" /> {t(h.eyebrow, lang)}
          </span>
        ) : null}
        <h1 className="font-heading mx-auto mt-6 max-w-4xl text-4xl leading-[1.1] sm:text-5xl lg:text-6xl">{t(h.title, lang)}</h1>
        <p className="mx-auto mt-5 max-w-2xl text-lg leading-8 text-balance text-t-primary-fg rtl:leading-10">{t(h.subtitle, lang)}</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <CtaButton value={h.primaryCta} ctx={ctx} className="t-btn bg-t-secondary text-t-secondary-fg hover:brightness-110" icon={<ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />} />
          <CtaButton value={h.secondaryCta} ctx={ctx} className="t-btn t-btn-outline text-t-primary-fg" />
        </div>
        <div className="mt-10 flex justify-center">
          {/* Hero chips wrap and stay centred: the shared phone scroll mask faded "Honeymoon" at 390 although
              nothing overflowed, and with the blurred chips the masked row sometimes painted without "All" in Urdu.
              The "All" chip is hidden here: it repeated the "Explore packages" button right above it (both open
              /packages), and as the active tab it told screen readers the home page was the packages page
              (aria-current="page"). The row now reads as quick links to the package types. */}
          <PackageTabs
            ctx={{ lang: ctx.lang }}
            counts={kinds}
            className="mx-0! flex-wrap! justify-center overflow-visible! px-0! [mask-image:none]! [&_a>span]:hidden [&>a:first-child]:hidden! [&_a]:border-t-primary-fg/30 [&_a]:bg-t-primary-fg/10 [&_a]:text-t-primary-fg [&_a]:backdrop-blur [&_a:hover]:bg-t-primary-fg/25 [&_a:hover]:text-t-primary-fg"
          />
        </div>
      </Container>
      <Skyline className="absolute inset-x-0 bottom-0 h-24 w-full text-t-secondary sm:h-32" />
    </section>
  );
}

/* ---------- Signature: postcard package cards ---------- */
function Postcard({ pkg, ctx }: { pkg: TravelPackage; ctx: TemplatePageProps["ctx"] }) {
  const lang = ctx.lang;
  const title = t(pkg.title as LocalizedString, lang);
  // postcard stamp: "5D / 4N" stayed English in Urdu
  const stamp = lang === "ur" ? [`${pkg.days} دن`, `${pkg.nights} رات`] : [`${pkg.days}D`, `${pkg.nights}N`];
  // Urdu amounts read "245,000 روپے" like the package page and the destination tiles (was "Rs 245,000")
  const price = formatPKR(pkg.price, { lang });
  return (
    <article className="group relative flex flex-col overflow-hidden rounded-[var(--t-radius)] border border-t-border bg-t-card p-3 shadow-sm transition hover:-translate-y-1 hover:shadow-xl">
      <div className="relative overflow-hidden rounded-[calc(var(--t-radius)-4px)]">
        <Img src={pkg.images[0]} alt={title} sizes={POSTCARD_SIZES} crop={4 / 3} className="aspect-[4/3] w-full object-cover transition duration-500 group-hover:scale-105" fallback={<Sunset className="size-10 opacity-30" aria-hidden="true" />} />
        <div className="absolute inset-0 bg-gradient-to-t from-t-primary/60 to-transparent" aria-hidden="true" />
        <span className={cn("absolute end-3 top-3 flex min-h-14 min-w-14 rotate-6 flex-col items-center justify-center rounded-sm border-2 border-dashed border-t-accent-fg/80 bg-t-accent/90 px-1.5 font-extrabold text-t-accent-fg", lang === "ur" ? "text-xs leading-normal" : "text-[10px] uppercase leading-tight")} aria-hidden="true">
          <span>{stamp[0]}</span>
          <span>{stamp[1]}</span>
        </span>
        {/* Urdu: 12px Nastaliq place names were hard to read on the photo */}
        <span className={cn("absolute bottom-3 start-3 end-3 flex items-center gap-1 font-semibold text-t-primary-fg", lang === "ur" ? "text-sm" : "text-xs")}>
          <MapPin className="size-3.5 shrink-0" aria-hidden="true" /> <bdi className="truncate">{packageDestination(pkg, lang)}</bdi>
        </span>
      </div>
      <div className="flex flex-1 flex-col gap-2 px-2 pb-2 pt-4">
        {/* Urdu: no uppercase/letter-spacing (it breaks Nastaliq joining) and a readable size */}
        <p className={cn("font-bold text-t-primary", lang === "ur" ? "text-sm" : "text-[11px] uppercase tracking-widest")}>{kindLabel(pkg.kind, lang)}</p>
        <h3 className="font-heading text-xl leading-snug">
          <Link href={`/packages/${pkg.slug}`} className="after:absolute after:inset-0 hover:text-t-primary">
            {title}
          </Link>
        </h3>
        <p className="text-sm text-t-muted-fg">{durationText(pkg, lang)}</p>
        <div className="mt-auto flex items-end justify-between border-t border-dashed border-t-border pt-3">
          {/* Urdu puts the label after the amount ("38,000 روپے سے شروع"); the label first read backwards */}
          <p className="text-sm text-t-muted-fg">
            {lang === "ur" ? null : <>{t(travelStrings.from, lang)} </>}
            <bdi className="font-heading text-xl text-t-primary">{price}</bdi>
            {lang === "ur" ? <> {t(travelStrings.from, lang)}</> : null}
          </p>
          <Stamp className="size-5 text-t-accent" aria-hidden="true" />
        </div>
      </div>
    </article>
  );
}

async function Packages({ ctx }: TemplatePageProps) {
  const fp = section(ctx, featuredPackagesSection);
  if (!fp) return null;
  const items = await getFeaturedPackages(ctx.tenant.id, fp.count || 6);
  if (!items.length) return null;
  return (
    <section id="packages" className="py-16 sm:py-20">
      <Container>
        <SectionHeading eyebrow={fp.eyebrow} title={fp.title} lang={ctx.lang} />
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((p) => (
            <Postcard key={p.id} pkg={p} ctx={ctx} />
          ))}
        </div>
        <div className="mt-10 text-center">
          <CtaButton value={fp.cta} ctx={ctx} className="t-btn t-btn-outline text-t-primary" icon={<ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />} />
        </div>
      </Container>
    </section>
  );
}

/* ---------- Signature: destinations strip with sunset overlays ---------- */
function Destinations({ ctx }: TemplatePageProps) {
  const d = section(ctx, destinationsSection);
  if (!d || !d.items?.length) return null;
  return (
    <section id="destinations" className="bg-t-muted py-16 sm:py-20">
      <Container>
        <SectionHeading eyebrow={d.eyebrow} title={d.title} lang={ctx.lang} />
        {/* 2 per row on phones: 4 full-width 3:4 tiles were about 2,000px of scrolling. Tablets (2 per row, 350px
            wide) use landscape tiles: 3:4 made the strip about 950px tall at 768. */}
        <ul className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {d.items.map((it, i) => (
            <li key={i}>
              <SmartLink href={it.href || "/packages"} ctx={ctx} className="group relative block aspect-[3/4] overflow-hidden sm:aspect-[4/3] lg:aspect-[3/4] rounded-[var(--t-radius)] bg-t-secondary">
                <Img src={it.image} alt="" sizes={DESTINATION_SIZES} className="absolute inset-0 h-full w-full object-cover transition duration-700 group-hover:scale-105" fallback={<Sunset className="size-10 opacity-30" aria-hidden="true" />} />
                <div className="absolute inset-0 bg-gradient-to-t from-t-secondary via-t-primary/50 to-t-accent/10 opacity-90 transition group-hover:opacity-75" aria-hidden="true" />
                <div className="absolute inset-x-0 bottom-0 p-3 text-t-primary-fg sm:p-5">
                  <p className="font-heading text-lg leading-snug sm:text-2xl rtl:leading-relaxed">{t(it.name, ctx.lang)}</p>
                  {t(it.note, ctx.lang) ? <p className="mt-1 text-xs text-t-accent sm:text-sm">{t(it.note, ctx.lang)}</p> : null}
                </div>
              </SmartLink>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}

/* ---------- Umrah ---------- */
function Umrah({ ctx }: TemplatePageProps) {
  const u = section(ctx, umrahSection);
  if (!u) return null;
  const lang = ctx.lang;
  return (
    <section id="umrah" className="py-16 sm:py-20">
      <Container className="grid items-center gap-10 lg:grid-cols-2">
        <div className="order-2 lg:order-1">
          <span className="t-eyebrow">{t(UMRAH_EYEBROW, lang)}</span>
          <h2 className="font-heading mt-2 text-3xl sm:text-4xl">{t(u.title, lang)}</h2>
          <p className="mt-4 text-lg text-t-muted-fg">{t(u.text, lang)}</p>
          {u.points?.length ? (
            // an odd last point spans both columns (3 points left a lone half-width pill under the pair)
            <ul className="mt-6 grid gap-2 sm:grid-cols-2">
              {u.points.map((p, i) => (
                <li key={i} className="flex items-center gap-2 rounded-[var(--t-radius)] bg-t-muted px-3 py-2 text-sm font-medium sm:last:odd:col-span-2">
                  <Check className="size-4 shrink-0 text-t-primary" aria-hidden="true" /> {t(p.text, lang)}
                </li>
              ))}
            </ul>
          ) : null}
          <div className="mt-8">
            <CtaButton value={u.cta} ctx={ctx} className="t-btn t-btn-primary" />
          </div>
        </div>
        <div className="order-1 rotate-1 rounded-[var(--t-radius)] border border-t-border bg-t-card p-3 shadow-lg lg:order-2">
          {/* 16:9 while stacked: a full-width 4:3 photo was about 540px tall at 768 */}
          <Img src={u.image} alt="" sizes={UMRAH_SIZES} className="aspect-video w-full lg:aspect-[4/3] rounded-[calc(var(--t-radius)-4px)] object-cover" fallback={<Icon name="Moon" className="size-14 opacity-30" />} />
        </div>
      </Container>
    </section>
  );
}

/* ---------- Home ---------- */
async function Home({ ctx }: TemplatePageProps) {
  // Pick the services grid width from the count so no card sits alone on a row (4 services in 3 columns
  // left "Travel Insurance" orphaned). Same `take` as ServicesBlock's default.
  const serviceCount = (await getServices(ctx.tenant.id, { take: 9 })).length;
  const serviceColumns: 2 | 3 | 4 = serviceCount <= 2 ? 2 : serviceCount % 3 !== 0 && serviceCount % 4 === 0 ? 4 : 3;
  return (
    <>
      <Hero ctx={ctx} />
      {renderOrdered(ctx, {
        featuredPackages: () => <Packages ctx={ctx} />,
        destinations: () => <Destinations ctx={ctx} />,
        umrah: () => <Umrah ctx={ctx} />,
        // (the Urdu summary leading is now handled by ServicesBlock itself)
        services: () => <ServicesBlock ctx={ctx} variant="icon" columns={serviceColumns} className="bg-t-muted" />,
        // Icon + text list, 2 per row from md: the zig-zag cards set every other reason right-aligned in English and
        // stacked four one-line reasons into an ~800px band; the list reads straight down at about half the height.
        features: () => <FeaturesBlock ctx={ctx} variant="list" />,
        process: () => <ProcessBlock ctx={ctx} variant="steps" className="bg-t-muted" />,
        stats: () => <StatsBlock ctx={ctx} variant="row" light className="bg-gradient-to-r from-t-secondary to-t-primary" />,
        about: () => <AboutBlock ctx={ctx} variant="split" />,
        gallery: () => <GalleryBlock ctx={ctx} variant="strip" className="bg-t-muted" />,
        testimonials: () => <TestimonialsBlock ctx={ctx} variant="carousel" />,
        faq: () => <FaqBlock ctx={ctx} variant="accordion" className="bg-t-muted" />,
        cta: () => <CtaBlock ctx={ctx} variant="banner" className="bg-gradient-to-r from-t-accent via-t-primary to-t-secondary" />,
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
