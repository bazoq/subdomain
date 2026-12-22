/**
 * realestate-02 "Urban Nest" (#1602)
 * Modern minimal black & white with a green accent for apartments and rentals.
 * Minimal header with a Buy/Rent toggle and search icon, search-first centred hero with
 * a small headline and key stats, large-photo minimal property cards, areas as a text
 * list with counts. Rounded-lg, generous whitespace.
 */
import * as React from "react";
import Link from "next/link";
import { ArrowUpRight, MapPin, Search } from "lucide-react";
import type { TemplateComponents, TemplateLayoutProps, TemplatePageProps } from "@/templates/types";
import { section } from "@/templates/types";
import { heroSection, statsSection } from "@/templates/shared/sections";
import { areasSection, featuredPropertiesSection, servicesSection } from "@/templates/shared/packs";
import { renderOrdered } from "@/templates/shared/render";
import { Container, CtaButton, Img, SectionHeading, SmartLink, WhatsAppFloat } from "@/templates/ui";
import { ls, t, type Lang, type LocalizedString } from "@/lib/i18n";
import { gridSizes } from "@/lib/responsive-image";
import type { Property } from "@/generated/prisma/client";
import { StatValue } from "@/modules/shared/ui/section-blocks";
import { cn } from "@/lib/utils";
import {
  AboutBlock,
  AnnouncementBar,
  ContactBlock,
  CtaBlock,
  FaqBlock,
  FeaturesBlock,
  ProcessBlock,
  ServicesBlock,
  SiteFooter,
  SiteHeader,
  StatsBlock,
  TeamBlock,
  TestimonialsBlock,
  sectionData,
} from "@/modules/shared/ui";
import type { HeadingData, LinkData, StatsData } from "@/modules/shared/ui/section-types";
import { PropertySearch, areaText, propertyLocation, propertyPrice, purposeLabel, realestateStrings as rs, typeLabel } from "@/modules/realestate/ui";
import { foundLabel } from "@/modules/realestate/strings";
import { getFeaturedProperties, getProperties, getPropertyCities } from "@/modules/realestate/queries";
import { getTeam, getTestimonials } from "@/modules/shared/queries";
import { PurposeToggle } from "./islands";

/**
 * Fallback contact-form subjects (the catalog contact.subjects override wins, on /contact too). Kept in step with
 * that list, so "Get free valuation" finds a matching subject even when a tenant empties it.
 */
const SUBJECTS = {
  en: ["Rent a property", "Buy a property", "List my property", "Free valuation", "Other"],
  ur: ["پراپرٹی کرائے پر لینا", "پراپرٹی خریدنا", "اپنی پراپرٹی لسٹ کروانا", "مفت تخمینہ", "دیگر"],
};

/** Hero photo: the full container width at every breakpoint. */
const HERO_SIZES = gridSizes({ base: 1 });
/** Featured cards: 1 column on phones, 2 from sm, 3 from lg, `gap-8` (32px) throughout. */
const CARD_SIZES = gridSizes({ base: 1, sm: 2, lg: 3, gap: 32, gapSm: 32 });

const BED = { one: ls("bed", "بیڈ"), many: ls("beds", "بیڈ") };
const BATH = { one: ls("bath", "باتھ"), many: ls("baths", "باتھ") };

/** One line of facts for a featured card: "2 beds · 2 baths · 1,100 sq ft"; the type when a listing has none. */
function cardFacts(p: Pick<Property, "bedrooms" | "bathrooms" | "areaValue" | "areaUnit" | "type">, lang: Lang): string {
  const facts: string[] = [];
  if (p.bedrooms) facts.push(`${p.bedrooms} ${t(p.bedrooms === 1 ? BED.one : BED.many, lang)}`);
  if (p.bathrooms) facts.push(`${p.bathrooms} ${t(p.bathrooms === 1 ? BATH.one : BATH.many, lang)}`);
  const area = areaText(p, lang);
  if (area) facts.push(area);
  return facts.length ? facts.join(" · ") : typeLabel(p.type, lang);
}

type FeaturedData = HeadingData & { count?: number; cta?: LinkData };
type AreasData = HeadingData & { items: { name: LocalizedString | string; image: string; href: string; note: LocalizedString }[] };
type ServicesHeading = HeadingData & { count?: number };

/* ---------- Layout: minimal header with Rent / Buy toggle + search icon ---------- */
function Layout({ ctx, children }: TemplateLayoutProps) {
  const lang = ctx.lang;
  const toggle = (
    <div className="flex items-center gap-2">
      <PurposeToggle label={t(rs.purpose, lang)} buy={t(rs.buy, lang)} rent={t(rs.rent, lang)} />
      {/* Below 360px the search icon squeezed the wordmark to "Urban Nest R…"; Properties stays in the drawer */}
      <Link href="/properties" aria-label={t(rs.search, lang)} className="flex size-10 items-center justify-center rounded-full transition hover:bg-t-muted max-[359px]:hidden">
        <Search className="size-5" />
      </Link>
    </div>
  );
  return (
    // overflow-x-clip: a guard against anything off-canvas widening the page on phones (clip keeps the sticky header)
    <div className="flex min-h-screen flex-col overflow-x-clip">
      <AnnouncementBar ctx={ctx} variant="accent" />
      {/* Below lg an opaque bar. Tight wordmark tracking is for the Latin font only; in Urdu it ran the brand words
          together. (The closed drawer's shadow is the shared header's own fix now.) */}
      <SiteHeader
        ctx={ctx}
        variant="light"
        cta={null}
        rightSlot={toggle}
        className="border-b-0 max-lg:bg-t-bg [&>div>a>span]:tracking-tighter rtl:[&>div>a>span]:tracking-normal"
      />
      <main id="main" className="flex-1">{children}</main>
      <SiteFooter ctx={ctx} variant="light" />
      <WhatsAppFloat ctx={ctx} />
    </div>
  );
}

/* ---------- Hero: search-first, small headline, key stats ---------- */
async function Hero({ ctx }: TemplatePageProps) {
  const h = section(ctx, heroSection);
  if (!h) return null;
  const lang = ctx.lang;
  const cities = await getPropertyCities(ctx.tenant.id);
  const stats = sectionData<StatsData>(ctx, statsSection);
  return (
    <section className="relative overflow-hidden bg-t-bg">
      <Container className="pb-8 pt-10 sm:pt-16 lg:pb-10">
        <div className="t-fade-up mx-auto max-w-2xl text-center">
          {t(h.eyebrow, lang) ? <span className="inline-flex items-center gap-2 rounded-full bg-t-muted px-3 py-1 text-xs font-semibold text-t-muted-fg">{t(h.eyebrow, lang)}</span> : null}
          {/* balance: on phones the headline otherwise left one word ("live") alone on the second line */}
          <h1 className="font-heading mt-4 text-balance text-3xl font-extrabold tracking-tight text-t-fg sm:text-4xl">{t(h.title, lang)}</h1>
          <p className="mt-3 text-pretty text-base text-t-muted-fg sm:text-lg">{t(h.subtitle, lang)}</p>
        </div>
        <div className="t-fade-up mx-auto mt-8 max-w-5xl [animation-delay:120ms]">
          {/* an apartments-and-rentals brand: the search opens on Rent (and its monthly price steps), not Buy */}
          <PropertySearch ctx={{ lang: ctx.lang }} cities={cities} defaultPurpose="RENT" className="rounded-[var(--t-radius)] shadow-xl shadow-t-fg/5" />
        </div>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <CtaButton value={h.primaryCta} ctx={ctx} className="t-btn t-btn-primary" />
          <CtaButton value={h.secondaryCta} ctx={ctx} className="t-btn t-btn-ghost text-t-fg" icon={<ArrowUpRight className="size-4 rtl:-scale-x-100" />} />
        </div>
        {stats?.items?.length ? (
          <dl className="mx-auto mt-12 grid max-w-3xl grid-cols-2 gap-6 text-center sm:grid-cols-4">
            {stats.items.slice(0, 4).map((s, i) => (
              // dt must precede dd inside a dl group; flex-col-reverse keeps the number on top. justify-end packs
              // from the top in a reversed column, so the numbers stay level when one label wraps to two lines
              <div key={i} className="flex flex-col-reverse justify-end">
                <dt className="mt-1 text-xs font-medium uppercase tracking-wider text-t-muted-fg rtl:tracking-normal">{t(s.label, lang)}</dt>
                <dd className="font-heading text-2xl font-extrabold tracking-tight text-t-fg sm:text-3xl">
                  {/* "1,500+" would flip to "+1,500" in RTL */}
                  <StatValue value={s.value} lang={lang} className="inline-block" />
                </dd>
              </div>
            ))}
          </dl>
        ) : null}
        {h.image ? (
          <div className="mt-12 overflow-hidden rounded-[var(--t-radius)]">
            {/* 21:9 is a thin strip on phones (358 x 153 at 390 px); a taller crop below sm keeps the photo readable.
                sizes: the container width, so phones fetch a ~400px file instead of the 1600px desktop one */}
            <Img src={h.image} priority sizes={HERO_SIZES} alt="" className="aspect-[3/2] w-full object-cover sm:aspect-[21/9]" />
          </div>
        ) : null}
      </Container>
    </section>
  );
}

/* ---------- Signature: large-photo minimal property cards ---------- */
async function MinimalListings({ ctx }: TemplatePageProps) {
  const d = sectionData<FeaturedData>(ctx, featuredPropertiesSection);
  if (!d) return null;
  const items = await getFeaturedProperties(ctx.tenant.id, d.count ?? 6);
  if (!items.length) return null;
  const lang = ctx.lang;
  // Listings that share a cover photo showed the same picture twice in this photo-led grid: a later card takes its
  // first photo not already used above it (and keeps its own cover when every photo is taken).
  const used = new Set<string>();
  const covers = items.map((p) => {
    const cover = p.images.find((src) => !used.has(src)) ?? p.images[0];
    if (cover) used.add(cover);
    return cover;
  });
  return (
    <section id="properties" className="py-16 sm:py-20">
      <Container>
        <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
          <SectionHeading eyebrow={d.eyebrow} title={d.title} subtitle={d.subtitle} align="left" lang={lang} className="mb-0" />
          <CtaButton value={d.cta} ctx={ctx} className="inline-flex items-center gap-1 text-sm font-semibold text-t-fg underline-offset-4 hover:text-t-accent hover:underline" icon={<ArrowUpRight className="size-4 rtl:-scale-x-100" />} />
        </div>
        <ul className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((p, i) => {
            const title = t(p.title as LocalizedString, lang);
            // the shared label: Urdu location on Urdu pages, and the city is not repeated when the location names it
            const place = propertyLocation(p, lang);
            return (
              // min-w-0: without it the single-column grid item grows to the untruncated title and the card
              // (and its price) ran off the right edge on phones
              <li key={p.id} className="min-w-0">
                {/* The whole card is one link, so the global focus outline rings the card itself (a stretched title
                    link drew its ring on a ::after box, and the link element showed no indicator of its own). The
                    photo has alt="": the title inside the same link names it. The ring sits 6px out, clear of the
                    card's edge-to-edge text (`!`: the global focus rule is unlayered). */}
                <Link href={`/properties/${p.slug}`} className="group block rounded-[var(--t-radius)] focus-visible:outline-offset-[6px]!">
                  <div className="relative overflow-hidden rounded-[var(--t-radius)] bg-t-muted">
                    <Img src={covers[i]} alt="" sizes={CARD_SIZES} crop={4 / 3} className="aspect-[4/3] w-full object-cover transition duration-700 group-hover:scale-[1.03]" />
                    {/* Urdu: 13px without caps/tracking (11px Nastaliq was unreadable, letter-spacing breaks its joins) */}
                    <span className={cn("absolute start-3 top-3 rounded-full px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide rtl:text-xs rtl:normal-case rtl:tracking-normal", p.purpose === "RENT" ? "bg-t-accent text-t-accent-fg" : "bg-t-primary text-t-primary-fg")}>{purposeLabel(p.purpose, lang)}</span>
                  </div>
                  <div className="mt-4 min-w-0">
                    {/* Two lines, not one: at 768-1024 a one-line title cut every listing ("2-Bed Apartment for Rent – Cli…").
                        From sm up the cards sit in rows, so two lines are reserved and the meta below stays level. */}
                    <h3 className="font-heading line-clamp-2 text-lg font-bold text-t-fg transition group-hover:text-t-accent-ink sm:min-h-[2lh]" title={title}>
                      {title}
                    </h3>
                    <p className="mt-0.5 flex min-w-0 items-center gap-1 text-sm text-t-muted-fg" title={place}>
                      <MapPin className="size-3.5 shrink-0" aria-hidden="true" />
                      <span className="truncate">{place}</span>
                    </p>
                    {/* one line of facts (beds, baths, size) that helps the choice; the type alone repeated the title
                        ("2-Bed Apartment …" / "Apartment"). Its own line: beside the price it wrapped under it in some
                        cards of a 1024px row and not in others. */}
                    <p className="mt-0.5 text-sm text-t-muted-fg">{cardFacts(p, lang)}</p>
                    <p className="font-heading mt-2 text-base font-extrabold text-t-fg">
                      <bdi>{propertyPrice(p, lang)}</bdi>
                    </p>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      </Container>
    </section>
  );
}

/* ---------- Signature: areas as a text list with counts ---------- */
async function AreaList({ ctx }: TemplatePageProps) {
  const d = sectionData<AreasData>(ctx, areasSection);
  if (!d || !d.items?.length) return null;
  // Count what each row's own link actually lists (its /properties filters), not a whole-city total:
  // matching area names against cities gave "DHA Lahore" every Lahore listing and the other areas nothing.
  const counts = await Promise.all(
    d.items.map(async (a) => {
      const href = a.href || "/properties";
      if (!href.startsWith("/properties")) return 0;
      const q = new URL(href, "http://x").searchParams;
      const res = await getProperties(ctx.tenant.id, { purpose: q.get("purpose") ?? undefined, type: q.get("type") ?? undefined, city: q.get("city") ?? undefined, q: q.get("q") ?? undefined, take: 1 });
      return res.total;
    }),
  );
  // A row whose link lists nothing sends visitors to an empty results page: drop it, unless every row is
  // empty (new agency without listings yet), where the owner still needs to see the section they configured.
  const rows = d.items.map((a, i) => ({ a, n: counts[i] })).filter((r, _, all) => r.n > 0 || all.every((x) => !x.n));
  return (
    <section id="areas" className="border-t border-t-border py-16 sm:py-20">
      <Container className="grid gap-10 lg:grid-cols-3">
        <SectionHeading eyebrow={d.eyebrow} title={d.title} subtitle={d.subtitle} align="left" lang={ctx.lang} className="mb-0" />
        <ul className="divide-y divide-t-border lg:col-span-2">
          {rows.map(({ a, n }, i) => {
            return (
              <li key={i}>
                <SmartLink href={a.href || "/properties"} ctx={ctx} className="group flex items-center gap-4 py-4 transition hover:text-t-accent">
                  <span className="font-heading w-8 text-sm font-bold text-t-muted-fg">{String(i + 1).padStart(2, "0")}</span>
                  <span className="font-heading flex-1 text-xl font-bold">{t(a.name, ctx.lang)}</span>
                  {t(a.note, ctx.lang) ? <span className="hidden text-sm text-t-muted-fg sm:block">{t(a.note, ctx.lang)}</span> : null}
                  {n ? (
                    // a hairline border: the muted fill alone (#f9fafb on white) left the count floating without a pill
                    <span className="rounded-full border border-t-border bg-t-muted px-2.5 py-0.5 text-xs font-semibold text-t-fg tabular-nums" title={`${n} ${foundLabel(n, ctx.lang)}`}>
                      {n}
                      <span className="sr-only"> {foundLabel(n, ctx.lang)}</span>
                    </span>
                  ) : null}
                  <ArrowUpRight className="size-5 shrink-0 text-t-muted-fg transition group-hover:text-t-accent rtl:-scale-x-100" aria-hidden="true" />
                </SmartLink>
              </li>
            );
          })}
        </ul>
      </Container>
    </section>
  );
}

/* ---------- Agents: columns follow the agent count so the row never has an empty slot ---------- */
async function Agents({ ctx }: TemplatePageProps) {
  const n = (await getTeam(ctx.tenant.id, 8)).length;
  const columns = n % 4 === 0 ? 4 : n % 3 === 0 || n === 5 ? 3 : n <= 2 ? 2 : 4;
  // three agents: keep them on one row from sm up instead of 2 + an orphan on tablets. (The Urdu role-line gap under
  // the name is the shared circle card's own now.)
  return <TeamBlock ctx={ctx} variant="circle" columns={columns} take={8} showSpecialties={false} className={cn("bg-t-muted", n === 3 && "sm:[&_.grid]:grid-cols-3")} />;
}

/* ---------- Reviews: two-column masonry needs an even count, or one column ends a card short ---------- */
async function Reviews({ ctx }: TemplatePageProps) {
  const n = (await getTestimonials(ctx.tenant.id, 12)).length;
  const take = n > 2 && n % 2 ? n - 1 : n;
  return <TestimonialsBlock ctx={ctx} variant="masonry" columns={2} take={take} />;
}

/* ---------- Home ---------- */
function Home({ ctx }: TemplatePageProps) {
  const services = sectionData<ServicesHeading>(ctx, servicesSection);
  // the hero already shows the stats row; a second stats band further down repeated the same four numbers
  const heroShowsStats = !!section(ctx, heroSection);
  return (
    <>
      <Hero ctx={ctx} />
      {renderOrdered(ctx, {
        featuredProperties: () => <MinimalListings ctx={ctx} />,
        areas: () => <AreaList ctx={ctx} />,
        services: () => (services ? <ServicesBlock ctx={ctx} variant="list" take={services.count ?? 6} heading={services} showPrice={false} className="bg-t-muted" /> : null),
        // list items are short, so a single centred column left the right half empty: 2 columns from sm up
        features: () => <FeaturesBlock ctx={ctx} variant="list" className="[&_ul]:grid [&_ul]:gap-8 [&_ul]:space-y-0 sm:[&_ul]:grid-cols-2" />,
        stats: () => (heroShowsStats ? null : <StatsBlock ctx={ctx} variant="cards" className="bg-t-bg" />),
        process: () => <ProcessBlock ctx={ctx} variant="steps" className="bg-t-muted" />,
        about: () => <AboutBlock ctx={ctx} variant="split" />,
        team: () => <Agents ctx={ctx} />,
        testimonials: () => <Reviews ctx={ctx} />,
        faq: () => <FaqBlock ctx={ctx} variant="accordion" className="bg-t-muted" />,
        cta: () => <CtaBlock ctx={ctx} variant="card" />,
        contact: () => <ContactBlock ctx={ctx} layout="split" formKey="contact" subjectOptions={ctx.lang === "ur" ? SUBJECTS.ur : SUBJECTS.en} showHours={false} />,
      })}
    </>
  );
}

export const components: TemplateComponents = { Layout, Home };
