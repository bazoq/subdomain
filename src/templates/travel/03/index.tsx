/**
 * travel-03 "North Trails" (#803)
 * Adventure tours, mountains, green. Transparent header over a full-screen mountain hero
 * (solid on scroll), huge headline, departure-dates chip. Packages as tall image cards with
 * day-count badge; destinations as a horizontal scroll strip. Photo-led, green CTAs, wide sections.
 */
import * as React from "react";
import Link from "next/link";
import { ArrowRight, CalendarDays, ChevronDown, MapPin, Mountain, Check } from "lucide-react";
import type { TravelPackage } from "@/generated/prisma/client";
import type { TemplateComponents, TemplateLayoutProps, TemplatePageProps } from "@/templates/types";
import { section } from "@/templates/types";
import { heroSection } from "@/templates/shared/sections";
import { destinationsSection, featuredPackagesSection, umrahSection } from "@/templates/shared/packs";
import { renderOrdered } from "@/templates/shared/render";
import { Container, CtaButton, Img, SectionHeading, SmartLink, WhatsAppFloat } from "@/templates/ui";
import { t, type LocalizedString } from "@/lib/i18n";
import { cn, formatPKR } from "@/lib/utils";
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
  SiteHeader,
  StatsBlock,
  TestimonialsBlock,
} from "@/modules/shared/ui";
import { kindLabel, packageDestination, parseDepartures, travelStrings } from "@/modules/travel/ui";
import { getFeaturedPackages } from "@/modules/travel/queries";
import { getGallery } from "@/modules/shared/queries";

/**
 * Header overrides (the shared transparent header is kept; it now handles the active-link colour on the dark
 * bar, the blur-free drawer containing block and the out-of-flow pinned state itself):
 * - the unlayered `.t-btn` beats `hidden md:inline-flex`, so the header CTA leaked onto phones next to the
 *   hamburger; the drawer keeps its own full-width CTA;
 * - CTA and nav labels never wrap.
 * The round-1 amber active-link override was removed: the shared header no longer uses `text-t-primary` on the
 * transparent bar, so the selector only matched the drawer's active link (amber on the light drawer, ~2:1).
 */
const HEADER_CLS =
  "max-md:[&>div>div>.t-btn]:hidden! [&>div>div>.t-btn]:shrink-0 [&>div>div>.t-btn]:whitespace-nowrap [&>div>nav_a]:whitespace-nowrap";

/** Contact-form subjects, localized (they were English in Urdu mode). */
const SUBJECTS = {
  en: ["Hunza", "Skardu", "Swat", "Naran", "Custom tour", "Other"],
  ur: ["ہنزہ", "سکردو", "سوات", "ناران", "اپنی مرضی کا ٹور", "دیگر"],
};

/**
 * Text panel over a photo (tall package cards, destination tiles): near-solid dark behind the text and a 4rem fade
 * above it, sized by the text block itself. The old card-wide `via-t-dark/30` wash left the small amber eyebrow and
 * the price at 2.1–3.4:1 over bright skies (Makkah, Istanbul) while dimming the whole photo; now the text always
 * sits on ≥ 90% dark and the upper photo stays clear.
 */
const PHOTO_TEXT_PANEL =
  "bg-[linear-gradient(to_top,var(--t-dark)_0,color-mix(in_srgb,var(--t-dark)_90%,transparent)_calc(100%_-_4rem),transparent)] pt-16";

/**
 * Full-bleed photo bands (hero, Umrah): on a portrait phone the band is taller than wide, so `object-cover` scales
 * the photo by the band's height; 75vh / 150vw ask the CDN for that width instead of the 1600px desktop file.
 */
const HERO_SIZES = "(orientation: portrait) 75vh, 100vw";
const BAND_SIZES = "(max-width: 639px) 150vw, 100vw";
/** Destination tiles: w-72 / sm:w-80, then 4 across the strip's content box (100vw minus --strip-pad on each side). */
const DEST_SIZES = "(min-width: 1280px) 289px, (min-width: 1024px) calc((100vw - 124px) / 4), (min-width: 640px) 320px, 288px";

/* ---------- Layout: transparent header over hero, dark band on inner pages ---------- */
function Layout({ ctx, children }: TemplateLayoutProps) {
  return (
    <div className="flex min-h-screen flex-col bg-t-bg">
      <AnnouncementBar ctx={ctx} variant="dark" />
      <div className="relative flex flex-1 flex-col">
        {/* dark band sits behind the transparent header on inner pages; the home hero slides under it */}
        <div className="h-16 w-full bg-t-dark lg:h-20" aria-hidden="true" />
        <SiteHeader ctx={ctx} variant="transparent" className={HEADER_CLS} cta={{ label: { en: "Explore tours", ur: "ٹور دیکھیں" }, href: "/packages" }} />
        <main id="main" className="flex-1">{children}</main>
      </div>
      <SiteFooter ctx={ctx} variant="dark" />
      <WhatsAppFloat ctx={ctx} />
    </div>
  );
}

/* ---------- Hero: full-screen mountain image ---------- */
async function Hero({ ctx }: TemplatePageProps) {
  const h = section(ctx, heroSection);
  if (!h) return null;
  const lang = ctx.lang;
  const pkgs = await getFeaturedPackages(ctx.tenant.id, 8);
  // up to 4 distinct upcoming dates across the featured packages (taking only each package's first date
  // collapsed to a single chip, because packages usually share departure dates)
  const next = Array.from(new Set(pkgs.flatMap((p) => parseDepartures(p.departures, true)))).sort().slice(0, 4);
  return (
    <section className="relative -mt-16 flex min-h-[92vh] items-end overflow-hidden bg-t-dark text-t-dark-fg lg:-mt-20">
      <Img src={h.image} priority sizes={HERO_SIZES} alt="" className="absolute inset-0 h-full w-full object-cover" fallback={<Mountain className="size-28 opacity-20" />} />
      <div className="absolute inset-0 bg-gradient-to-t from-t-dark via-t-dark/40 to-t-dark/30" aria-hidden="true" />
      {/* start-side scrim: on the bright valley photo the amber eyebrow and the white subtitle fell below AA */}
      <div className="absolute inset-0 bg-gradient-to-r from-t-dark/70 via-t-dark/25 to-transparent rtl:bg-gradient-to-l" aria-hidden="true" />
      <Container className="relative pb-20 pt-40 lg:pb-28">
        <div className="max-w-4xl t-fade-up">
          {t(h.eyebrow, lang) ? (
            <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.15em] text-t-accent sm:text-sm sm:tracking-[0.25em] rtl:text-sm rtl:tracking-normal">
              <MapPin className="size-4" aria-hidden="true" /> {t(h.eyebrow, lang)}
            </span>
          ) : null}
          {/* Urdu: the global RTL heading rule forces line-height 1.9 unless an `rtl:leading-*` utility is present, which
              turned the 8xl Nastaliq headline into 4 lines taller than the viewport; smaller size, own leading */}
          <h1
            className={cn(
              "font-heading mt-4 font-extrabold tracking-tight",
              lang === "ur" ? "text-4xl rtl:leading-[1.75] rtl:tracking-normal sm:text-5xl lg:text-7xl" : "text-5xl leading-[0.95] sm:text-6xl lg:text-8xl",
            )}
          >{t(h.title, lang)}</h1>
          {/* Urdu: the Nastaliq headline's descenders reach ~20px below its line box, so the subtitle sits a step lower */}
          <p className="mt-6 max-w-xl text-lg leading-8 text-t-dark-fg/85 rtl:mt-9">{t(h.subtitle, lang)}</p>
          {/* phones: the two CTAs do not fit one row at 390, so they stack at equal full width instead of a ragged pair */}
          <div className="mt-8 flex flex-wrap items-center gap-3 max-sm:[&>a]:w-full max-sm:[&>a]:justify-center">
            <CtaButton value={h.primaryCta} ctx={ctx} className="t-btn t-btn-primary" icon={<ArrowRight className="size-4 rtl:rotate-180" />} />
            <CtaButton value={h.secondaryCta} ctx={ctx} className="t-btn t-btn-outline text-t-dark-fg" />
          </div>
          {next.length ? (
            <div className="mt-10 inline-flex flex-wrap items-center gap-3 rounded-3xl border sm:rounded-full border-t-dark-fg/20 bg-t-dark-fg/10 px-4 py-2 text-sm backdrop-blur">
              {/* phones: the label takes its own row, so the dates share one row instead of leaving the last date alone */}
              <span className="flex items-center gap-2 font-semibold text-t-accent max-sm:w-full">
                <CalendarDays className="size-4" aria-hidden="true" /> {lang === "ur" ? "اگلی روانگیاں" : "Next departures"}
              </span>
              {next.map((d) => (
                <span key={d} className="rounded-full bg-t-dark-fg/15 px-2.5 py-0.5">
                  {new Date(`${d}T00:00:00Z`).toLocaleDateString(lang === "ur" ? "ur-PK" : "en-PK", { day: "numeric", month: "short", timeZone: "UTC" })}
                </span>
              ))}
            </div>
          ) : null}
        </div>
        <ChevronDown className="absolute bottom-6 end-6 size-8 animate-bounce text-t-dark-fg/60 motion-reduce:animate-none" aria-hidden="true" />
      </Container>
    </section>
  );
}

/* ---------- Signature: tall image package cards ---------- */
function TallCard({ pkg, ctx, className, sizes }: { pkg: TravelPackage; ctx: TemplatePageProps["ctx"]; className?: string; sizes: string }) {
  const lang = ctx.lang;
  const title = t(pkg.title as LocalizedString, lang);
  // keep the dash with the word before it, so a wrapped title never starts a line with "– 10 Days (5★)"
  const shownTitle = title.replace(/ ([–—-]) /g, " $1 ");
  return (
    // Keyboard focus: the title link is stretched over the card, so the whole card gets a ring as well; the link keeps
    // the global focus outline (white on this dark surface) around the title, so the focused element itself shows it.
    <article
      className={cn(
        "group relative aspect-[3/4] overflow-hidden rounded-[var(--t-radius)] bg-t-dark text-t-dark-fg shadow-md has-[a:focus-visible]:ring-2 has-[a:focus-visible]:ring-t-primary has-[a:focus-visible]:ring-offset-2 has-[a:focus-visible]:ring-offset-t-bg",
        className,
      )}
    >
      <Img src={pkg.images[0]} alt={title} sizes={sizes} crop={3 / 4} className="absolute inset-0 h-full w-full object-cover transition duration-700 group-hover:scale-105" fallback={<Mountain className="size-12 opacity-30" />} />
      <span className="absolute start-4 top-4 rounded-full bg-t-accent px-3 py-1 text-xs font-extrabold uppercase tracking-wide text-t-accent-fg rtl:text-sm rtl:tracking-normal">
        {pkg.days} {lang === "ur" ? "دن" : `Day${pkg.days === 1 ? "" : "s"}`}
      </span>
      <div className={cn("absolute inset-x-0 bottom-0 p-5", PHOTO_TEXT_PANEL)}>
        <p className="text-xs font-semibold uppercase tracking-widest text-t-accent rtl:text-sm rtl:tracking-normal">{kindLabel(pkg.kind, lang)} · <bdi>{packageDestination(pkg, lang)}</bdi></p>
        <h3 className="font-heading mt-1 text-balance text-2xl font-bold leading-tight">
          <Link href={`/packages/${pkg.slug}`} className="after:absolute after:inset-0">
            {shownTitle}
          </Link>
        </h3>
        {/* Urdu reads "38,000 روپے سے شروع" (amount first, in rupees, like the destination notes); English "From Rs 38,000" */}
        <p className="mt-2 text-sm text-t-dark-fg/80">
          {lang === "ur" ? null : <>{t(travelStrings.from, lang)} </>}
          <bdi className="font-bold text-t-dark-fg">{formatPKR(pkg.price, { lang })}</bdi>
          {lang === "ur" ? <> {t(travelStrings.from, lang)}</> : null}
        </p>
      </div>
    </article>
  );
}

async function Packages({ ctx }: TemplatePageProps) {
  const fp = section(ctx, featuredPackagesSection);
  if (!fp) return null;
  const items = await getFeaturedPackages(ctx.tenant.id, fp.count || 6);
  if (!items.length) return null;
  const fourUp = items.length % 4 === 0;
  // 1 / 2 / 3-or-4 per row with a 20px gap (gap-5), so phones get a ~360px file instead of the 800px one
  const sizes = gridSizes({ base: 1, sm: 2, lg: fourUp ? 4 : 3, gap: 20, gapSm: 20 });
  return (
    <section id="packages" className="py-16 sm:py-24">
      <Container>
        <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
          <SectionHeading eyebrow={fp.eyebrow} title={fp.title} align="left" lang={ctx.lang} className="mb-0" />
          <CtaButton value={fp.cta} ctx={ctx} className="t-btn t-btn-outline text-t-primary" icon={<ArrowRight className="size-4 rtl:rotate-180" />} />
        </div>
        {/* centred wrapping rows: 4 per row when the count divides by 4, otherwise 3, so the default 6 packages
            no longer leave 2 cards and an empty half row under a row of 4 */}
        <div className="flex flex-wrap justify-center gap-5">
          {items.map((p) => (
            <TallCard key={p.id} pkg={p} ctx={ctx} sizes={sizes} className={cn("w-full sm:w-[calc((100%-1.25rem)/2)]", fourUp ? "lg:w-[calc((100%-3.75rem)/4)]" : "lg:w-[calc((100%-2.5rem)/3)]")} />
          ))}
        </div>
      </Container>
    </section>
  );
}

/* ---------- Signature: horizontal destinations strip ---------- */
function Destinations({ ctx }: TemplatePageProps) {
  const d = section(ctx, destinationsSection);
  if (!d || !d.items?.length) return null;
  return (
    <section id="destinations" className="overflow-hidden bg-t-muted py-16 sm:py-24">
      <Container>
        <SectionHeading eyebrow={d.eyebrow} title={d.title} align="left" lang={ctx.lang} />
      </Container>
      {/* scroll-padding equals the inline padding: with snap-mandatory the browser otherwise snapped the first
          card flush to the viewport edge (x = 0, or the right edge in Urdu) instead of the container line.
          lg: 4 cards fill the container width exactly (before, the 4th card was cut 12px short at 1440 and the
          strip scrolled by a few pixels only); more items peek past the container edge. pt-1.5 (offset by -mt-1.5) leaves room for the tiles' focus outline, which
          the scroll container otherwise clipped along the top edge. A thin scrollbar stays
          wherever the strip actually scrolls, so mouse users without a trackpad can still reach every card. */}
      <div
        className={cn(
          "-mt-1.5 flex snap-x snap-mandatory gap-5 overflow-x-auto px-(--strip-pad) pb-4 pt-1.5 scroll-px-(--strip-pad) [scrollbar-width:thin] [--strip-pad:1rem] sm:[--strip-pad:1.5rem] lg:[--strip-pad:max(2rem,calc((100vw-80rem)/2+2rem))]",
          d.items.length <= 4 && "lg:[scrollbar-width:none]",
        )}
      >
        {d.items.map((it, i) => (
          <SmartLink key={i} href={it.href || "/packages"} ctx={ctx} className="group relative w-72 shrink-0 snap-start overflow-hidden rounded-[var(--t-radius)] bg-t-dark sm:w-80 lg:w-[calc((100%-3.75rem)/4)]">
            <Img src={it.image} alt={t(it.name, ctx.lang)} sizes={DEST_SIZES} crop={4 / 5} className="aspect-[4/5] w-full object-cover transition duration-500 group-hover:scale-105" fallback={<Mountain className="size-10 opacity-30" />} />
            <div className={cn("absolute inset-x-0 bottom-0 p-5 text-t-dark-fg", PHOTO_TEXT_PANEL)}>
              <p className="font-heading text-2xl font-bold">{t(it.name, ctx.lang)}</p>
              {t(it.note, ctx.lang) ? <p className="mt-1 text-sm text-t-accent">{t(it.note, ctx.lang)}</p> : null}
            </div>
          </SmartLink>
        ))}
      </div>
    </section>
  );
}

/* ---------- Umrah highlight (photo band) ---------- */
function Umrah({ ctx }: TemplatePageProps) {
  const u = section(ctx, umrahSection);
  if (!u) return null;
  const lang = ctx.lang;
  return (
    <section id="umrah" className="relative overflow-hidden bg-t-dark text-t-dark-fg">
      <Img src={u.image} alt="" sizes={BAND_SIZES} className="absolute inset-0 h-full w-full object-cover opacity-40" fallback={<span />} />
      <Container className="relative grid gap-8 py-16 sm:py-24 lg:grid-cols-[1fr_auto] lg:items-center">
        <div className="max-w-2xl">
          <h2 className="font-heading text-3xl font-bold sm:text-5xl">{t(u.title, lang)}</h2>
          <p className="mt-4 text-lg text-t-dark-fg/85">{t(u.text, lang)}</p>
          {u.points?.length ? (
            <ul className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sm rtl:text-base">
              {u.points.map((p, i) => (
                <li key={i} className="flex items-center gap-2">
                  <Check className="size-4 shrink-0 text-t-accent" aria-hidden="true" /> {t(p.text, lang)}
                </li>
              ))}
            </ul>
          ) : null}
        </div>
        <CtaButton value={u.cta} ctx={ctx} className="t-btn t-btn-accent" icon={<ArrowRight className="size-4 rtl:rotate-180" />} />
      </Container>
    </section>
  );
}

/* ---------- Gallery: masonry with a column count that fits the photo count ---------- */
async function Gallery({ ctx }: TemplatePageProps) {
  // The shared masonry stretches the last tile of every short column to the tallest column. With the 8 demo photos
  // in 3 columns (3 + 3 + 2) the lone short column ended in a ~900px sliver of sky; pick a count that divides the
  // photos evenly when one does (same cached query and fallback as GalleryBlock, so no extra round trip).
  const album = (ctx.sections.gallery?.data as { album?: string } | undefined)?.album ?? "general";
  let rows = await getGallery(ctx.tenant.id, album, 12);
  if (!rows.length && album !== "all") rows = await getGallery(ctx.tenant.id, "all", 12);
  const n = rows.length;
  const columns = n % 3 === 0 ? 3 : n % 4 === 0 ? 4 : 3;
  return <GalleryBlock ctx={ctx} variant="masonry" columns={columns} className="bg-t-muted" />;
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
        // 4 columns: the 4 default services left an orphan card under a row of 3. (The round-1 footer override for
        // long prices is gone: the shared image card now stacks the price above a one-line "View details".)
        services: () => <ServicesBlock ctx={ctx} variant="image" columns={4} />,
        features: () => <FeaturesBlock ctx={ctx} variant="grid" columns={4} className="bg-t-muted" />,
        process: () => <ProcessBlock ctx={ctx} variant="steps" />,
        stats: () => <StatsBlock ctx={ctx} variant="row" light />,
        about: () => <AboutBlock ctx={ctx} variant="image-left" />,
        gallery: () => <Gallery ctx={ctx} />,
        testimonials: () => <TestimonialsBlock ctx={ctx} variant="masonry" />,
        faq: () => <FaqBlock ctx={ctx} variant="accordion" className="bg-t-muted" />,
        cta: () => <CtaBlock ctx={ctx} variant="banner" />,
        // (The round-1 16:9 map override is gone: the shared split layout now gives the map only the height left
        // under the form, so it no longer spills over the footer, and the columns end level as on /contact.)
        contact: () => <ContactBlock ctx={ctx} layout="split" formKey="contact" subjectOptions={SUBJECTS[ctx.lang === "ur" ? "ur" : "en"]} />,
      })}
    </>
  );
}

export const components: TemplateComponents = { Layout, Home };
