/**
 * travel-02 "Noor Umrah" (#802)
 * Umrah & Hajj specialist, emerald & gold. Emerald header with gold serif logo, Haram photo
 * hero with dark gradient, gold headline, tier chips and group departure dates strip.
 * Geometric pattern dividers (CSS), Umrah highlights icon list, pilgrim testimonials.
 */
import * as React from "react";
import Link from "next/link";
import { ArrowRight, CalendarDays, Check, Moon } from "lucide-react";
import type { TemplateComponents, TemplateLayoutProps, TemplatePageProps } from "@/templates/types";
import { section } from "@/templates/types";
import { heroSection } from "@/templates/shared/sections";
import { destinationsSection, featuredPackagesSection, umrahSection } from "@/templates/shared/packs";
import { renderOrdered } from "@/templates/shared/render";
import { badgeLabel, Container, CtaButton, Icon, Img, SectionHeading, SmartLink, WhatsAppFloat } from "@/templates/ui";
import { t, type LocalizedString } from "@/lib/i18n";
import { cn } from "@/lib/utils";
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
import { FeaturedPackages, UmrahHighlights, parseDepartures } from "@/modules/travel/ui";
import { getFeaturedPackages } from "@/modules/travel/queries";
import { getGallery, getTestimonials } from "@/modules/shared/queries";

/* ---------- Copy ---------- */
const TIERS: { key: string; label: LocalizedString }[] = [
  { key: "economy", label: { en: "Economy", ur: "اکانومی" } },
  { key: "standard", label: { en: "Standard", ur: "اسٹینڈرڈ" } },
  { key: "premium", label: { en: "Premium", ur: "پریمیم" } },
];
/**
 * The global focus ring is var(--t-primary) (emerald), and accent buttons switch it to --t-fg (near black):
 * both vanish on the emerald header/footer and the dark hero/CTA bands. Gold stays visible on all of them.
 */
const DARK_FOCUS = "[&_:is(a,button,select):focus-visible]:outline-t-accent!";
const GROUP_DEPARTURES: LocalizedString = { en: "Group departures", ur: "گروپ روانگیاں" };
const UMRAH_HAJJ: LocalizedString = { en: "Umrah · Hajj", ur: "عمرہ · حج" };
const PILGRIMS: LocalizedString = { en: "Pilgrims", ur: "زائرین" };
const HEADER_CTA: LocalizedString = { en: "Umrah packages", ur: "عمرہ پیکجز" };
/** Contact-form subject choices per language (the chosen label is what the agency receives). */
const SUBJECTS: Record<"en" | "ur", string[]> = {
  en: ["Umrah", "Hajj", "Ziyarat", "Other"],
  ur: ["عمرہ", "حج", "زیارات", "دیگر"],
};

/**
 * How many cards to show and in how many columns so the last row is never half empty
 * (5 testimonials in 3 columns left 2 cards and a hole; 8 gallery photos left 2 in the last row).
 */
function fullRows(n: number, allowFour: boolean): { take: number; columns: 2 | 3 | 4 } {
  // one or two items in a 3-column grid left an empty third column
  if (n < 3) return { take: n, columns: 2 };
  if (n % 3 === 0) return { take: n, columns: 3 };
  if (allowFour && n % 4 === 0) return { take: n, columns: 4 };
  if (n === 4) return { take: 4, columns: 2 };
  return { take: n - (n % 3), columns: 3 };
}

/**
 * The gallery grid is 2 columns below md, so an odd count (3 photos) left the last one alone on its row: the first
 * photo spans both columns as a wide lead tile instead.
 */
const GALLERY_ODD = "max-md:[&_.grid>button:first-child]:col-span-2 max-md:[&_.grid>button:first-child]:aspect-[2/1]";

/** Home sections on the emerald band (they reset the light-surface alternation). */
const DARK_SECTIONS = new Set(["features", "cta"]);
/**
 * Light home sections alternate cream / mint in the tenant's actual order. Fixed surfaces put two mint sections
 * (featured packages + destinations) and two cream ones (testimonials + FAQ) back to back, which doubled the
 * padding into a ~170px blank band with no visual break.
 */
function surfaces(ctx: TemplatePageProps["ctx"], keys: string[]): Record<string, string> {
  const out: Record<string, string> = {};
  let muted = false;
  for (const { key } of ctx.orderedSections) {
    if (!keys.includes(key)) continue;
    if (DARK_SECTIONS.has(key)) {
      // the section after a dark band starts on cream again
      muted = false;
      continue;
    }
    out[key] = muted ? "bg-t-muted" : "bg-t-bg";
    muted = !muted;
  }
  return out;
}

/* ---------- Geometric divider (pure CSS, theme tokens) ---------- */
function GeoDivider({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn("h-3 w-full opacity-70", className)}
      style={{
        backgroundImage:
          "repeating-linear-gradient(45deg, var(--t-accent) 0 2px, transparent 2px 12px), repeating-linear-gradient(-45deg, var(--t-accent) 0 2px, transparent 2px 12px)",
      }}
    />
  );
}

/* ---------- Layout ---------- */
function Layout({ ctx, children }: TemplateLayoutProps) {
  return (
    <div className="flex min-h-screen flex-col bg-t-bg">
      <AnnouncementBar ctx={ctx} variant="accent" />
      <SiteHeader
        ctx={ctx}
        variant="dark"
        cta={{ label: HEADER_CTA, href: "/packages?kind=UMRAH" }}
        className={cn(
          DARK_FOCUS,
          "[&_a>span.font-heading]:text-t-accent",
          // gold header and drawer CTA (the brief), instead of the default emerald `.t-btn-primary`
          "[&_a.t-btn]:bg-t-accent [&_a.t-btn]:text-t-accent-fg",
          // the shared dark bar marks the active link with an underline only; gold ties it to the logo
          "[&>div>nav>a[aria-current=page]]:text-t-accent",
        )}
      />
      <GeoDivider className="bg-t-dark" />
      <main id="main" className="flex-1">{children}</main>
      <GeoDivider className="bg-t-dark" />
      {/* gold column titles and a gold wordmark, matching the header logo */}
      <SiteFooter ctx={ctx} variant="dark" className={cn("[&_h3]:text-t-accent [&_span.font-heading]:text-t-accent", DARK_FOCUS)} />
      <WhatsAppFloat ctx={ctx} />
    </div>
  );
}

/* ---------- Hero ---------- */
async function Hero({ ctx }: TemplatePageProps) {
  const h = section(ctx, heroSection);
  if (!h) return null;
  const lang = ctx.lang;
  const umrah = await getFeaturedPackages(ctx.tenant.id, 12, "UMRAH");
  const departures = Array.from(new Set(umrah.flatMap((p) => parseDepartures(p.departures, true).slice(0, 2)))).sort().slice(0, 6);
  // Only offer tier chips that lead somewhere: "Standard" opened "No packages match your search" because the
  // agency has no such package. Mirrors the /packages `q` filter (slug, English title, destination).
  const tiers = TIERS.filter((tier) =>
    umrah.some((p) => p.slug.includes(tier.key) || t(p.title as LocalizedString, "en").includes(tier.key) || p.destination.toLowerCase().includes(tier.key)),
  );
  const dateFmt = new Intl.DateTimeFormat(lang === "ur" ? "ur-PK" : "en-PK", { day: "numeric", month: "short", timeZone: "UTC" });
  return (
    <section className={cn("relative overflow-hidden bg-t-dark text-t-dark-fg", DARK_FOCUS)}>
      <Img src={h.image} loading="eager" fetchPriority="high" alt="" className="absolute inset-0 h-full w-full object-cover" fallback={<Moon className="size-24 opacity-20" aria-hidden="true" />} />
      {/* The Haram photo is mostly white marble and ihram: at 70/60% the gold headline measured ~2.4:1 behind its
          letters (390px). 85/80% keeps the large gold text above 3:1 and the subtitle above 4.5:1. */}
      <div className="absolute inset-0 bg-gradient-to-b from-t-dark/85 via-t-dark/80 to-t-dark" aria-hidden="true" />
      <Container className="relative py-24 text-center lg:py-32">
        {/* Small gold text needs the solid emerald behind it (4.6:1); over the washed photo it was ~2-3:1. */}
        {t(h.eyebrow, lang) ? (
          <span className={cn("inline-block text-balance border-y border-t-accent/60 bg-t-dark px-4 py-1 font-bold text-t-accent", lang === "ur" ? "text-sm" : "text-xs uppercase tracking-[0.2em] sm:tracking-[0.3em]")}>{t(h.eyebrow, lang)}</span>
        ) : null}
        <h1 className="font-heading mx-auto mt-6 max-w-4xl text-balance text-4xl font-bold leading-tight text-t-accent sm:text-5xl lg:text-6xl">{t(h.title, lang)}</h1>
        {/* Nastaliq needs more room than leading-8 (1.8): the Urdu lines nearly touched */}
        <p className="mx-auto mt-5 max-w-2xl text-balance text-lg leading-8 text-t-dark-fg/90 rtl:leading-10">{t(h.subtitle, lang)}</p>
        {/* tier chips */}
        {tiers.length ? (
          <ul className="mt-8 flex flex-wrap justify-center gap-2 sm:gap-3">
            {tiers.map((tier) => (
              <li key={tier.key}>
                <Link href={`/packages?kind=UMRAH&q=${tier.key}`} className={cn(
                    "inline-flex items-center gap-2 border border-t-accent/60 bg-t-dark px-4 py-2 text-sm font-semibold text-t-accent transition hover:bg-t-accent hover:text-t-accent-fg sm:px-5",
                    // letter-spacing breaks Nastaliq joining ("پریمیم" rendered as "پر یمیم")
                    lang === "ur" ? "text-base" : "uppercase tracking-wider sm:tracking-widest",
                  )}
                >
                  {t(tier.label, lang)}
                </Link>
              </li>
            ))}
          </ul>
        ) : null}
        {/* phones: the two buttons do not fit side by side, so they stack at one width instead of 230px over 130px */}
        <div className="mx-auto mt-8 flex max-w-xs flex-col items-stretch gap-3 sm:max-w-none sm:flex-row sm:flex-wrap sm:justify-center">
          <CtaButton value={h.primaryCta} ctx={ctx} className="t-btn t-btn-accent" icon={<ArrowRight className="size-4 rtl:rotate-180" />} />
          <CtaButton value={h.secondaryCta} ctx={ctx} className="t-btn t-btn-outline text-t-dark-fg" />
        </div>
        {h.badges?.length ? (
          <ul className="mt-10 flex flex-wrap justify-center gap-6 text-sm text-t-dark-fg/80">
            {h.badges.map((b, i) => (
              <li key={i} className="flex items-center gap-2">
                <Icon name={b.icon} className="size-4 text-t-accent" aria-hidden="true" /> <bdi>{badgeLabel(b.text, lang)}</bdi>
              </li>
            ))}
          </ul>
        ) : null}
      </Container>
      {/* group departure dates strip */}
      {departures.length ? (
        <div className="relative border-t border-t-accent/30 bg-t-dark/80 backdrop-blur">
          {/* phones: the label takes its own line, so the dates share one row instead of splitting 2 + 2 under it */}
          <Container className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 py-3 text-sm sm:gap-x-6">
            <span className={cn("flex items-center gap-2 font-semibold text-t-accent max-sm:w-full max-sm:justify-center", lang === "ur" ? "text-base" : "uppercase tracking-widest")}>
              <CalendarDays className="size-4" aria-hidden="true" /> {t(GROUP_DEPARTURES, lang)}
            </span>
            {departures.map((d) => (
              // dir="auto": in Urdu the English-order "28 Oct" was flipped to "Oct 28" by the RTL bidi algorithm
              <time key={d} dateTime={d} dir="auto" className="text-t-dark-fg/90">
                {dateFmt.format(new Date(d))}
              </time>
            ))}
          </Container>
        </div>
      ) : null}
    </section>
  );
}

/* ---------- Signature: Umrah highlights (custom split + icon list) ---------- */
function Umrah({ ctx, className }: TemplatePageProps & { className?: string }) {
  const u = section(ctx, umrahSection);
  if (!u) return null;
  const lang = ctx.lang;
  return (
    <section id="umrah" className={cn("py-16 sm:py-20", className)}>
      <Container>
        <div className="grid items-center gap-10 border border-t-accent/40 p-6 sm:p-10 lg:grid-cols-2">
          <div>
            <span className={cn("font-bold text-t-primary", lang === "ur" ? "text-sm" : "text-xs uppercase tracking-[0.3em]")}>{t(UMRAH_HAJJ, lang)}</span>
            <h2 className="font-heading mt-3 text-balance text-3xl font-bold sm:text-4xl">{t(u.title, lang)}</h2>
            <p className="mt-4 text-t-muted-fg">{t(u.text, lang)}</p>
            {u.points?.length ? (
              <ul className="mt-6 divide-y divide-t-border border-y border-t-border">
                {u.points.map((p, i) => (
                  <li key={i} className="flex items-center gap-3 py-3">
                    <span className="flex size-7 shrink-0 items-center justify-center bg-t-accent text-t-accent-fg">
                      <Check className="size-4" aria-hidden="true" />
                    </span>
                    <span className="font-medium">{t(p.text, lang)}</span>
                  </li>
                ))}
              </ul>
            ) : null}
            <div className="mt-8">
              <CtaButton value={u.cta} ctx={ctx} className="t-btn t-btn-primary" icon={<ArrowRight className="size-4 rtl:rotate-180" />} />
            </div>
          </div>
          {/* Square only beside the text (lg). Stacked below it, a full-width square was ~640px of mostly sky at 768,
              so the stacked frame is landscape and keeps the lower part of the photo (domes and minarets). */}
          <div className="relative p-3">
            <div className="absolute inset-0 border-2 border-t-accent" aria-hidden="true" />
            <Img src={u.image} alt="" className="relative aspect-[4/3] w-full object-cover object-[center_70%] sm:aspect-[16/10] lg:aspect-square lg:object-center" fallback={<Moon className="size-16 opacity-30" aria-hidden="true" />} />
          </div>
        </div>
      </Container>
      {/* The highlight cards continue the intro box above, so their own heading ("Umrah" + "Umrah with peace of mind")
          only repeated it: hide it. id={null}: this already sits inside the template's own #umrah section.
          A small top gap keeps the first card row from sitting flush on the box border. */}
      <UmrahHighlights ctx={ctx} id={null} showHeading={false} showPackages={false} className="pb-0 pt-4 sm:pb-0 sm:pt-6" />
    </section>
  );
}

/* ---------- Destinations (ornamental list) ---------- */
function Destinations({ ctx, className }: TemplatePageProps & { className?: string }) {
  const d = section(ctx, destinationsSection);
  if (!d || !d.items?.length) return null;
  return (
    <section id="destinations" className={cn("py-16 sm:py-20", className)}>
      <Container>
        <SectionHeading eyebrow={d.eyebrow} title={d.title} lang={ctx.lang} />
        {/* two columns from phone width: four full-width photo tiles made a ~1600px scroll on a 390px screen */}
        <ul className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {d.items.map((it, i) => (
            <li key={i}>
              <SmartLink href={it.href || "/packages"} ctx={ctx} className="group block border border-t-border bg-t-card p-2 transition hover:border-t-accent">
                <Img src={it.image} alt={t(it.name, ctx.lang)} className="aspect-[4/3] w-full object-cover" />
                <div className="px-1 pb-1 pt-2.5 sm:px-2 sm:pb-2 sm:pt-3">
                  <p className={cn("font-heading text-base font-bold group-hover:text-t-primary sm:text-lg", ctx.lang === "ur" ? "leading-relaxed" : "leading-snug")}>{t(it.name, ctx.lang)}</p>
                  {t(it.note, ctx.lang) ? <p className="mt-1 text-sm text-t-muted-fg">{t(it.note, ctx.lang)}</p> : null}
                </div>
              </SmartLink>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}

/* ---------- Home ---------- */
async function Home({ ctx }: TemplatePageProps) {
  const fp = section(ctx, featuredPackagesSection);
  const galleryAlbum = (ctx.sections.gallery?.data as { album?: string } | undefined)?.album ?? "general";
  // same arguments as the blocks' own queries, so these are served from the per-request cache
  const [testimonialRows, albumRows] = await Promise.all([getTestimonials(ctx.tenant.id, 12), getGallery(ctx.tenant.id, galleryAlbum, 12)]);
  // GalleryBlock shows every album when the configured one is empty; count the same rows, or `take` would be 0
  const galleryRows = albumRows.length || galleryAlbum === "all" ? albumRows : await getGallery(ctx.tenant.id, "all", 12);
  const reviews = fullRows(testimonialRows.length, false);
  const photos = fullRows(galleryRows.length, true);
  const bg = surfaces(ctx, ["umrah", "featuredPackages", "destinations", "process", "features", "services", "stats", "about", "gallery", "testimonials", "faq", "cta", "contact"]);
  return (
    <>
      <Hero ctx={ctx} />
      {renderOrdered(ctx, {
        umrah: () => <Umrah ctx={ctx} className={bg.umrah} />,
        featuredPackages: () => (fp ? <FeaturedPackages ctx={ctx} take={fp.count || 6} eyebrow={t(fp.eyebrow, ctx.lang)} title={fp.title} className={bg.featuredPackages} /> : null),
        destinations: () => <Destinations ctx={ctx} className={bg.destinations} />,
        process: () => <ProcessBlock ctx={ctx} variant="timeline" className={bg.process} />,
        features: () => <FeaturesBlock ctx={ctx} variant="grid" columns={4} light />,
        services: () => <ServicesBlock ctx={ctx} variant="list" className={bg.services} />,
        stats: () => <StatsBlock ctx={ctx} variant="cards" className={bg.stats} />,
        about: () => <AboutBlock ctx={ctx} variant="image-left" className={bg.about} />,
        gallery: () => <GalleryBlock ctx={ctx} variant="grid" columns={photos.columns} take={photos.take} className={cn(bg.gallery, photos.take % 2 === 1 && GALLERY_ODD)} />,
        testimonials: () => (
          <TestimonialsBlock
            ctx={ctx}
            variant="grid"
            take={reviews.take}
            columns={reviews.columns}
            heading={{ eyebrow: PILGRIMS, title: (ctx.sections.testimonials?.data as { title?: LocalizedString } | undefined)?.title }}
            className={cn("border-y border-t-accent/40", bg.testimonials)}
          />
        ),
        faq: () => <FaqBlock ctx={ctx} variant="two-column" className={bg.faq} />,
        // Gold title: the default 78% wash is sized for white text, and the gold heading measured ~2.5:1 on the light
        // parts of the Madinah photo; a plain 85% emerald wash keeps it above 3:1 (large text).
        cta: () => <CtaBlock ctx={ctx} variant="banner" overlayClassName="bg-t-dark/85" className={cn("[&_.t-cta-title]:text-t-accent", DARK_FOCUS)} />,
        contact: () => <ContactBlock ctx={ctx} layout="split" formKey="contact" subjectOptions={SUBJECTS[ctx.lang]} className={bg.contact} />,
      })}
    </>
  );
}

export const components: TemplateComponents = { Layout, Home };
