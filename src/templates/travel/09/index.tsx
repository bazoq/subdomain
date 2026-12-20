/**
 * travel-09 "Wanderly" (#809)
 * Instagram-style travel, magazine grid. Minimal header with wordmark, tiny nav and Instagram
 * icon (client dropdown, see header.tsx). Masonry hero of 5 photos with a headline overlay card. Gallery
 * block is central; packages as photo cards with minimal captions. Black/white, rose accent.
 */
import * as React from "react";
import Link from "next/link";
import { ArrowUpRight, Camera } from "lucide-react";
import type { TravelPackage } from "@/generated/prisma/client";
import type { TemplateComponents, TemplateLayoutProps, TemplatePageProps } from "@/templates/types";
import { section } from "@/templates/types";
import { heroSection } from "@/templates/shared/sections";
import { destinationsSection, featuredPackagesSection, umrahSection } from "@/templates/shared/packs";
import { renderOrdered } from "@/templates/shared/render";
import { badgeLabel, Container, CtaButton, Img, SectionHeading, SmartLink, WhatsAppFloat } from "@/templates/ui";
import { t, type LocalizedString } from "@/lib/i18n";
import { cn, formatPKR } from "@/lib/utils";
import { getGallery } from "@/modules/shared/queries";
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
import { kindLabel } from "@/modules/travel/ui";
import { getFeaturedPackages } from "@/modules/travel/queries";
import { WanderlyHeader } from "./islands";
import { headerCtx } from "@/templates/client-ctx";

/**
 * Rose accent darkened for small text on white/muted: the raw accent (#f43f5e) is only ~3.7:1 on white, below
 * WCAG AA for 11-14px kickers, prices and eyebrows. Mixing 20% black gives ~5.4:1 and follows any tenant accent.
 */
const ACCENT_TEXT = "text-[color-mix(in_srgb,var(--t-accent)_80%,black)]";

/** Small uppercase kicker; Urdu drops the letter-spacing (it pulls Nastaliq glyphs apart) and gets a readable size. */
// Phones use 0.2em: at 0.3em the hero kicker "ROAD TRIPS · GROUP TOURS · UMRAH" left "UMRAH" alone on a second line.
const KICKER = "text-[11px] font-bold uppercase tracking-[0.2em] sm:tracking-[0.3em] rtl:text-base rtl:font-normal rtl:tracking-normal";

/**
 * Site-wide Layout rules:
 * - every section eyebrow uses the (darkened) rose accent, so the magazine kickers read as one system (only some
 *   sections set it before, the rest were black);
 * - rose buttons (Umrah CTA, CTA banner) get the same darkened fill, so their white 12-14px labels pass AA;
 * - the rose "Featured" pills of the shared package/service cards get it too (white 11-12px text on the raw
 *   #f43f5e is ~3.7:1);
 * - the footer wordmark matches the header's uppercase, letter-spaced WANDERLY (it was a mixed-case "Wanderly");
 *   Urdu names keep normal tracking.
 * (Urdu form controls get their Naskh stack from globals.css.)
 */
const LAYOUT_FX = cn(
  "[&_.t-eyebrow]:text-[color-mix(in_srgb,var(--t-accent)_80%,black)]",
  "[&_.t-btn-accent]:bg-[color-mix(in_srgb,var(--t-accent)_80%,black)]!",
  "[&_main_span.bg-t-accent]:bg-[color-mix(in_srgb,var(--t-accent)_80%,black)]",
  "[&_footer_span.font-heading]:text-xl [&_footer_span.font-heading]:uppercase [&_footer_span.font-heading]:tracking-[0.2em] rtl:[&_footer_span.font-heading]:tracking-normal",
);

/** Desktop columns that leave no half-empty last row for small counts (2 → 2 cols, 3/6/9 → 3 cols, else 4). */
function lgCols(n: number) {
  if (n === 1) return "lg:grid-cols-1";
  if (n === 2) return "lg:grid-cols-2";
  if (n % 3 === 0 && n % 4 !== 0) return "lg:grid-cols-3";
  return "lg:grid-cols-4";
}

const SUBJECTS: Record<"en" | "ur", string[]> = {
  en: ["Group trip", "Custom trip", "Collab", "Other"],
  ur: ["گروپ ٹرپ", "کسٹم ٹرپ", "کولیب / اشتراک", "دیگر"],
};

/* ---------- Layout ---------- */
function Layout({ ctx, children }: TemplateLayoutProps) {
  return (
    <div className={cn("flex min-h-screen flex-col bg-t-bg", LAYOUT_FX)}>
      <AnnouncementBar ctx={ctx} variant="dark" />
      <WanderlyHeader ctx={headerCtx(ctx)} />
      <main id="main" className="flex-1">{children}</main>
      <SiteFooter ctx={ctx} variant="light" />
      <WhatsAppFloat ctx={ctx} />
    </div>
  );
}

/* ---------- Hero: masonry of 5 photos + overlay card ---------- */
async function Hero({ ctx }: TemplatePageProps) {
  const h = section(ctx, heroSection);
  if (!h) return null;
  const lang = ctx.lang;
  let pics = [h.image, ...(h.slides ?? [])].filter(Boolean);
  if (pics.length < 5) {
    const g = await getGallery(ctx.tenant.id, "all", 8);
    pics = [...pics, ...g.map((r) => r.imageUrl)].filter(Boolean);
  }
  // no photo twice in the mosaic
  pics = Array.from(new Set(pics)).slice(0, 5);
  while (pics.length < 5) pics.push("");
  const cell = "h-full min-h-0 w-full object-cover";
  const small = <Camera className="size-8 opacity-30" aria-hidden="true" />;
  return (
    <section className="relative">
      {/* Below lg the mosaic stays visible and the card overlaps its bottom edge: as an overlay it covered ~80% of
          the photos on phones and ~70% at 768px. From lg up it is the overlay card over the big tile. Phones show
          the big tile and two photos (2fr / 1fr rows): with all five, the card left only ~30px slivers of the
          bottom pair. The rows are minmax(0, …) and the photos min-h-0: with plain 2fr/1fr tracks the big photo's
          intrinsic height overflowed the grid (585px in a 523px box at 390) and pushed the pair under the card. */}
      <div className="grid h-[62vh] min-h-[26rem] grid-cols-2 grid-rows-[minmax(0,2fr)_minmax(0,1fr)] gap-1 md:grid-cols-4 md:grid-rows-2 lg:h-[80vh] lg:min-h-[35rem]">
        <Img src={pics[0]} alt="" priority className={`${cell} col-span-2 md:row-span-2`} fallback={<Camera className="size-12 opacity-30" aria-hidden="true" />} />
        <Img src={pics[1]} alt="" className={cell} fallback={small} />
        <Img src={pics[2]} alt="" className={cell} fallback={small} />
        <Img src={pics[3]} alt="" className={`${cell} hidden md:block`} fallback={small} />
        <Img src={pics[4]} alt="" className={`${cell} hidden md:block`} fallback={small} />
      </div>
      {/* phones overlap the mosaic by 48px only, so the bottom photo pair stays visible above the card */}
      <div className="relative -mt-12 px-4 sm:-mt-24 sm:px-6 lg:pointer-events-none lg:absolute lg:inset-0 lg:mt-0 lg:flex lg:items-center lg:justify-start lg:p-10">
        <div className="max-w-lg bg-t-bg p-6 shadow-2xl sm:p-10 lg:pointer-events-auto t-fade-up">
          {t(h.eyebrow, lang) ? <span className={cn(KICKER, ACCENT_TEXT)}>{t(h.eyebrow, lang)}</span> : null}
          <h1 className="font-heading mt-3 text-3xl font-extrabold leading-[1.05] tracking-tight sm:text-5xl">{t(h.title, lang)}</h1>
          <p className="mt-4 text-sm leading-relaxed text-t-muted-fg sm:text-base">{t(h.subtitle, lang)}</p>
          {/* phones: two equal full-width buttons (they wrapped into a ragged pair of different widths) */}
          <div className="mt-6 grid gap-3 sm:flex sm:flex-wrap">
            <CtaButton value={h.primaryCta} ctx={ctx} className="t-btn t-btn-primary justify-center whitespace-nowrap text-xs uppercase tracking-widest rtl:text-sm rtl:tracking-normal" icon={<ArrowUpRight className="size-4 rtl:-scale-x-100" aria-hidden="true" />} />
            <CtaButton value={h.secondaryCta} ctx={ctx} className="t-btn t-btn-outline justify-center whitespace-nowrap text-xs uppercase tracking-widest text-t-fg rtl:text-sm rtl:tracking-normal" />
          </div>
          {/* each badge stays on one line, so a wrap falls between badges ("IATA / ACCREDITED" was split at 1440) */}
          {h.badges?.length ? (
            <p className="mt-6 text-[11px] uppercase tracking-[0.2em] text-t-muted-fg rtl:text-xs rtl:tracking-normal">
              {h.badges.map((b, i) => (
                <React.Fragment key={i}>
                  {i ? " · " : null}
                  <bdi className="whitespace-nowrap">{badgeLabel(b.text, lang)}</bdi>
                </React.Fragment>
              ))}
            </p>
          ) : null}
        </div>
      </div>
    </section>
  );
}

/* ---------- Signature: photo package cards with minimal captions ---------- */
function PhotoCard({ pkg, ctx }: { pkg: TravelPackage; ctx: TemplatePageProps["ctx"] }) {
  const lang = ctx.lang;
  const title = t(pkg.title as LocalizedString, lang);
  return (
    <article className="group relative">
      <div className="overflow-hidden">
        <Img src={pkg.images[0]} alt={title} className="aspect-[4/5] w-full object-cover transition duration-700 group-focus-within:scale-105 group-hover:scale-105" fallback={<Camera className="size-10 opacity-30" aria-hidden="true" />} />
      </div>
      {/* Stacked caption: the title used to share a row with the price and was cut to "Umrah …" / "Hunza V…". */}
      <p className="mt-3 text-[11px] uppercase tracking-[0.2em] text-t-muted-fg rtl:text-sm rtl:tracking-normal">
        {kindLabel(pkg.kind, lang)} · {lang === "ur" ? `${pkg.days} دن` : `${pkg.days}D`}
      </p>
      {/* two phone columns are ~170px wide: a smaller size and 3 lines keep "Istanbul & Cappadocia – 7 Days" whole */}
      <h3 className="font-heading mt-1 line-clamp-3 text-sm font-bold sm:line-clamp-2 sm:text-base">
        <Link href={`/packages/${pkg.slug}`} className="after:absolute after:inset-0">
          {title}
        </Link>
      </h3>
      <p className={cn("mt-1 text-sm font-semibold", ACCENT_TEXT)}>{formatPKR(pkg.price, { compact: true, lang })}</p>
    </article>
  );
}

async function Packages({ ctx }: TemplatePageProps) {
  const fp = section(ctx, featuredPackagesSection);
  if (!fp) return null;
  const items = await getFeaturedPackages(ctx.tenant.id, fp.count || 8);
  if (!items.length) return null;
  const arrow = <ArrowUpRight className="size-4 rtl:-scale-x-100" aria-hidden="true" />;
  return (
    <section id="packages" className="py-16 sm:py-20">
      <Container>
        <div className="mb-8 flex items-end justify-between gap-4 border-b border-t-fg pb-4">
          <SectionHeading eyebrow={fp.eyebrow} title={fp.title} align="left" lang={ctx.lang} className="mb-0 [&_h2]:text-2xl sm:[&_h2]:text-3xl" />
          <CtaButton value={fp.cta} ctx={ctx} className="hidden shrink-0 whitespace-nowrap text-xs font-bold uppercase tracking-widest underline-offset-4 hover:underline sm:inline-flex rtl:text-sm rtl:tracking-normal" icon={arrow} />
        </div>
        <div className={`grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-6 ${lgCols(items.length)}`}>
          {items.map((p) => (
            <PhotoCard key={p.id} pkg={p} ctx={ctx} />
          ))}
        </div>
        <div className="mt-8 sm:hidden">
          <CtaButton value={fp.cta} ctx={ctx} className="t-btn t-btn-outline w-full text-xs uppercase tracking-widest text-t-fg rtl:text-sm rtl:tracking-normal" icon={arrow} />
        </div>
      </Container>
    </section>
  );
}

/* ---------- Destinations: magazine strip ---------- */
function Destinations({ ctx }: TemplatePageProps) {
  const d = section(ctx, destinationsSection);
  if (!d || !d.items?.length) return null;
  return (
    <section id="destinations" className="bg-t-muted py-16 sm:py-20">
      <Container>
        <SectionHeading eyebrow={d.eyebrow} title={d.title} align="left" lang={ctx.lang} />
        <ul className={`grid grid-cols-2 gap-x-4 gap-y-8 ${lgCols(d.items.length)}`}>
          {d.items.map((it, i) => (
            <li key={i}>
              <SmartLink href={it.href || "/packages"} ctx={ctx} className="group block">
                {/* keyboard focus reveals the colour photo like hover does */}
                <div className="overflow-hidden">
                  <Img src={it.image} alt="" className="aspect-square w-full object-cover grayscale transition duration-700 group-hover:scale-105 group-hover:grayscale-0 group-focus-visible:scale-105 group-focus-visible:grayscale-0" fallback={<Camera className="size-10 opacity-30" aria-hidden="true" />} />
                </div>
                <p className="font-heading mt-3 text-lg font-bold leading-snug">{t(it.name, ctx.lang)}</p>
                {t(it.note, ctx.lang) ? <p className="mt-1 text-xs uppercase tracking-wider text-t-muted-fg sm:tracking-widest rtl:text-sm rtl:tracking-normal">{t(it.note, ctx.lang)}</p> : null}
              </SmartLink>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}

/* ---------- Umrah: full-width photo statement ---------- */
function Umrah({ ctx }: TemplatePageProps) {
  const u = section(ctx, umrahSection);
  if (!u) return null;
  const lang = ctx.lang;
  return (
    <section id="umrah" className="grid lg:grid-cols-2">
      {/* The photo fills its half absolutely: as an in-flow lg:h-full image its intrinsic (portrait) height set the
          row, so the band grew to ~1500px with the text floating in an empty dark half. */}
      <div className="relative aspect-[4/3] lg:aspect-auto lg:min-h-[34rem]">
        <Img src={u.image} alt="" className="absolute inset-0 h-full w-full object-cover" fallback={<Camera className="size-14 opacity-30" aria-hidden="true" />} />
      </div>
      <div className="flex flex-col justify-center bg-t-dark p-8 text-t-dark-fg sm:p-16 lg:p-12 xl:p-16">
        <span className={cn(KICKER, "text-t-accent")}>{lang === "ur" ? "عمرہ" : "Umrah"}</span>
        {/* Urdu: the tall Nastaliq ascenders of the heading reach ~30px above its line box and covered the kicker.
            At lg the half-width column is ~380px wide: one step smaller there (the wide Syne title ran to 6 lines),
            and on phones too (6 lines at 390). */}
        <h2 className="font-heading mt-3 text-2xl font-extrabold min-[360px]:text-[1.625rem] sm:text-4xl lg:text-3xl xl:text-4xl rtl:mt-10">{t(u.title, lang)}</h2>
        <p className="mt-4 text-t-dark-fg/75">{t(u.text, lang)}</p>
        {u.points?.length ? (
          <ul className="mt-6 space-y-1 text-sm uppercase tracking-wider text-t-dark-fg/80 sm:tracking-widest rtl:text-base rtl:tracking-normal">
            {/* hanging dash: a wrapped point ("…WALKING DISTANCE / OF HARAM") lines up under its text, not the dash */}
            {u.points.map((p, i) => (
              <li key={i} className="flex gap-2">
                <span aria-hidden="true">—</span>
                <span>{t(p.text, lang)}</span>
              </li>
            ))}
          </ul>
        ) : null}
        <div className="mt-8">
          <CtaButton value={u.cta} ctx={ctx} className="t-btn t-btn-accent text-xs uppercase tracking-widest rtl:text-sm rtl:tracking-normal" />
        </div>
      </div>
    </section>
  );
}

/* ---------- Gallery: Instagram-style square grid ---------- */
async function Gallery({ ctx }: TemplatePageProps) {
  // The 4-column masonry of mixed aspect ratios ended in ragged columns (one ~260px short of the others). Square
  // tiles in complete rows instead: count the photos the block will show (same album lookup as GalleryBlock) and
  // take a multiple of 4, so 2 phone columns and 4 desktop columns both end on a full row.
  const album = (ctx.sections.gallery?.data as { album?: string } | undefined)?.album ?? "general";
  let n = (await getGallery(ctx.tenant.id, album, 12)).length;
  if (!n && album !== "all") n = (await getGallery(ctx.tenant.id, "all", 12)).length;
  const columns = n >= 4 ? 4 : n === 3 ? 3 : 2;
  const take = n >= 4 ? n - (n % 4) : 12;
  // `square`: flat, square-cornered tiles like every other photo of the magazine grid (shared prop; it replaces a
  // `[&_.grid>button]:rounded-none` override)
  return <GalleryBlock ctx={ctx} variant="grid" columns={columns} take={take} square className="[&_.grid]:gap-1.5 sm:[&_.grid]:gap-2" />;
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
        services: () => <ServicesBlock ctx={ctx} variant="list" />,
        // Borderless feature items on the muted band (the unlayered .t-card beats plain utilities, hence the "!"). Without a
        // card frame the p-6 inset only misaligned them with the container edge; phones get 2 columns instead of four
        // ~190px-tall single rows.
        features: () => (
          <FeaturesBlock
            ctx={ctx}
            variant="grid"
            columns={4}
            className="bg-t-muted [&_li]:border-0! [&_li]:bg-transparent! [&_li]:p-0 [&_li]:shadow-none! [&_ul]:grid-cols-2 [&_ul]:gap-x-5 [&_ul]:gap-y-10 lg:[&_ul]:grid-cols-4 lg:[&_ul]:gap-x-8"
          />
        ),
        process: () => <ProcessBlock ctx={ctx} variant="steps" />,
        // phones: one step smaller values (the extended Syne "25,000+" filled its whole ~180px column)
        stats: () => <StatsBlock ctx={ctx} variant="row" className="border-y border-t-fg bg-t-bg max-sm:[&_dd]:text-[1.625rem]" />,
        // square-cornered, flat photo like every other image of the magazine grid (it was the only rounded and
        // shadowed one)
        about: () => <AboutBlock ctx={ctx} variant="centered" className="[&_img]:rounded-none [&_img]:shadow-none" />,
        gallery: () => <Gallery ctx={ctx} />,
        testimonials: () => <TestimonialsBlock ctx={ctx} variant="masonry" className="bg-t-muted" />,
        faq: () => <FaqBlock ctx={ctx} variant="accordion" />,
        cta: () => <CtaBlock ctx={ctx} variant="banner" />,
        contact: () => <ContactBlock ctx={ctx} layout="stacked" formKey="contact" subjectOptions={SUBJECTS[ctx.lang === "ur" ? "ur" : "en"]} />,
      })}
    </>
  );
}

export const components: TemplateComponents = { Layout, Home };
