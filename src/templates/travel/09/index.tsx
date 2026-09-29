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
import { formatPKR } from "@/lib/utils";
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
import { WanderlyHeader } from "./header";

/** Small uppercase kicker; Urdu drops the letter-spacing (it pulls Nastaliq glyphs apart) and gets a readable size. */
const KICKER = "text-[11px] font-bold uppercase tracking-[0.3em] text-t-accent rtl:text-sm rtl:font-normal rtl:tracking-normal";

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
    <div className="flex min-h-screen flex-col bg-t-bg">
      <AnnouncementBar ctx={ctx} variant="dark" />
      <WanderlyHeader ctx={ctx} />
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
  const cell = "h-full w-full object-cover";
  const small = <Camera className="size-8 opacity-30" aria-hidden="true" />;
  return (
    <section className="relative">
      {/* Phones: the mosaic stays visible and the card overlaps its bottom edge (it covered ~80% of the photos). */}
      <div className="grid h-[62vh] min-h-[26rem] grid-cols-2 grid-rows-3 gap-1 sm:h-[80vh] sm:min-h-[35rem] md:grid-cols-4 md:grid-rows-2">
        <Img src={pics[0]} alt="" priority className={`${cell} col-span-2 row-span-2`} fallback={<Camera className="size-12 opacity-30" aria-hidden="true" />} />
        <Img src={pics[1]} alt="" className={cell} fallback={small} />
        <Img src={pics[2]} alt="" className={cell} fallback={small} />
        <Img src={pics[3]} alt="" className={cell} fallback={small} />
        <Img src={pics[4]} alt="" className={cell} fallback={small} />
      </div>
      <div className="relative -mt-24 px-4 sm:pointer-events-none sm:absolute sm:inset-0 sm:mt-0 sm:flex sm:items-center sm:justify-start sm:p-10">
        <div className="max-w-lg bg-t-bg p-6 shadow-2xl sm:pointer-events-auto sm:p-10 t-fade-up">
          {t(h.eyebrow, lang) ? <span className={KICKER}>{t(h.eyebrow, lang)}</span> : null}
          <h1 className="font-heading mt-3 text-3xl font-extrabold leading-[1.05] tracking-tight sm:text-5xl">{t(h.title, lang)}</h1>
          <p className="mt-4 text-sm leading-relaxed text-t-muted-fg sm:text-base">{t(h.subtitle, lang)}</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <CtaButton value={h.primaryCta} ctx={ctx} className="t-btn t-btn-primary whitespace-nowrap text-xs uppercase tracking-widest rtl:text-sm rtl:tracking-normal" icon={<ArrowUpRight className="size-4 rtl:-scale-x-100" aria-hidden="true" />} />
            <CtaButton value={h.secondaryCta} ctx={ctx} className="t-btn t-btn-outline whitespace-nowrap text-xs uppercase tracking-widest text-t-fg rtl:text-sm rtl:tracking-normal" />
          </div>
          {h.badges?.length ? (
            <p className="mt-6 text-[11px] uppercase tracking-[0.2em] text-t-muted-fg rtl:text-xs rtl:tracking-normal">
              {h.badges.map((b, i) => (
                <span key={i}>
                  {i ? " · " : null}
                  <bdi>{badgeLabel(b.text, lang)}</bdi>
                </span>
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
        <Img src={pkg.images[0]} alt={title} className="aspect-[4/5] w-full object-cover transition duration-700 group-hover:scale-105" fallback={<Camera className="size-10 opacity-30" aria-hidden="true" />} />
      </div>
      {/* Stacked caption: the title used to share a row with the price and was cut to "Umrah …" / "Hunza V…". */}
      <p className="mt-3 text-[11px] uppercase tracking-[0.2em] text-t-muted-fg rtl:text-xs rtl:tracking-normal">
        {kindLabel(pkg.kind, lang)} · {lang === "ur" ? `${pkg.days} دن` : `${pkg.days}D`}
      </p>
      <h3 className="font-heading mt-1 line-clamp-2 text-base font-bold">
        <Link href={`/packages/${pkg.slug}`} className="after:absolute after:inset-0">
          {title}
        </Link>
      </h3>
      <p className="mt-1 text-sm font-semibold text-t-accent">{formatPKR(pkg.price, { compact: true, lang })}</p>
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
          <SectionHeading eyebrow={fp.eyebrow} title={fp.title} align="left" lang={ctx.lang} className="mb-0 [&_h2]:text-2xl sm:[&_h2]:text-3xl [&_.t-eyebrow]:text-t-accent" />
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
        <SectionHeading eyebrow={d.eyebrow} title={d.title} align="left" lang={ctx.lang} className="[&_.t-eyebrow]:text-t-accent" />
        <ul className={`grid grid-cols-2 gap-x-4 gap-y-8 ${lgCols(d.items.length)}`}>
          {d.items.map((it, i) => (
            <li key={i}>
              <SmartLink href={it.href || "/packages"} ctx={ctx} className="group block">
                <div className="overflow-hidden">
                  <Img src={it.image} alt="" className="aspect-square w-full object-cover grayscale transition duration-700 group-hover:scale-105 group-hover:grayscale-0" fallback={<Camera className="size-10 opacity-30" aria-hidden="true" />} />
                </div>
                <p className="font-heading mt-3 text-lg font-bold leading-snug">{t(it.name, ctx.lang)}</p>
                {t(it.note, ctx.lang) ? <p className="mt-1 text-xs uppercase tracking-widest text-t-muted-fg rtl:text-sm rtl:tracking-normal">{t(it.note, ctx.lang)}</p> : null}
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
      <Img src={u.image} alt="" className="aspect-[4/3] w-full object-cover lg:aspect-auto lg:h-full" fallback={<Camera className="size-14 opacity-30" aria-hidden="true" />} />
      <div className="flex flex-col justify-center bg-t-dark p-8 text-t-dark-fg sm:p-16">
        <span className={KICKER}>{lang === "ur" ? "عمرہ" : "Umrah"}</span>
        <h2 className="font-heading mt-3 text-3xl font-extrabold sm:text-4xl">{t(u.title, lang)}</h2>
        <p className="mt-4 text-t-dark-fg/75">{t(u.text, lang)}</p>
        {u.points?.length ? (
          <ul className="mt-6 space-y-1 text-sm uppercase tracking-widest text-t-dark-fg/80 rtl:text-base rtl:tracking-normal">
            {u.points.map((p, i) => (
              <li key={i}>— {t(p.text, lang)}</li>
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
        // borderless feature items on the muted band (the unlayered .t-card beats plain utilities, hence the "!")
        features: () => <FeaturesBlock ctx={ctx} variant="grid" columns={4} className="bg-t-muted [&_li]:border-0! [&_li]:bg-transparent! [&_li]:shadow-none!" />,
        process: () => <ProcessBlock ctx={ctx} variant="steps" />,
        stats: () => <StatsBlock ctx={ctx} variant="row" className="border-y border-t-fg bg-t-bg" />,
        about: () => <AboutBlock ctx={ctx} variant="centered" />,
        gallery: () => <GalleryBlock ctx={ctx} variant="masonry" columns={4} take={16} className="[&_.t-eyebrow]:text-t-accent" />,
        testimonials: () => <TestimonialsBlock ctx={ctx} variant="masonry" className="bg-t-muted" />,
        faq: () => <FaqBlock ctx={ctx} variant="accordion" />,
        cta: () => <CtaBlock ctx={ctx} variant="banner" />,
        contact: () => <ContactBlock ctx={ctx} layout="stacked" formKey="contact" subjectOptions={SUBJECTS[ctx.lang === "ur" ? "ur" : "en"]} />,
      })}
    </>
  );
}

export const components: TemplateComponents = { Layout, Home };
