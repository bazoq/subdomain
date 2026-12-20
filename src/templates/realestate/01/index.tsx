/**
 * realestate-01 "Estate Prime" (#1601)
 * Classic navy & gold property agency. White header with gold "List your property",
 * full-bleed skyline hero with a PropertySearch card, featured listings grid with purpose
 * badges, areas as photo tiles, agents row. Serif headings, classic grid.
 */
import * as React from "react";
import { ArrowRight, Building2, MapPin } from "lucide-react";
import type { TemplateComponents, TemplateLayoutProps, TemplatePageProps } from "@/templates/types";
import { section } from "@/templates/types";
import { heroSection } from "@/templates/shared/sections";
import { areasSection, featuredPropertiesSection, servicesSection } from "@/templates/shared/packs";
import { renderOrdered } from "@/templates/shared/render";
import { Container, CtaButton, Icon, Img, SectionHeading, SmartLink, WhatsAppFloat, badgeLabel } from "@/templates/ui";
import { t, type LocalizedString } from "@/lib/i18n";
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
import type { HeadingData, LinkData } from "@/modules/shared/ui/section-types";
import { FeaturedProperties, PropertySearch } from "@/modules/realestate/ui";
import { getPropertyCities } from "@/modules/realestate/queries";
import { getServices, getTeam, getTestimonials } from "@/modules/shared/queries";

type FeaturedData = HeadingData & { count?: number; cta?: LinkData };
type AreasData = HeadingData & { items: { name: LocalizedString | string; image: string; href: string; note: LocalizedString }[] };
type ServicesHeading = HeadingData & { count?: number };

/* ---------- Layout: white header, gold list-your-property, dark footer ---------- */
function Layout({ ctx, children }: TemplateLayoutProps) {
  const hero = section(ctx, heroSection);
  const list = hero?.secondaryCta;
  return (
    // lining figures: Playfair Display defaults to old-style numerals, so prices ("Rs 9.5 Crore"), stats ("1,500+")
    // and titles ("10 Marla House") had dropping 3/5/9 and a "+" that sat above the digits
    <div className="flex min-h-screen flex-col [font-variant-numeric:lining-nums]">
      <AnnouncementBar ctx={ctx} variant="dark" />
      {/* "List your property" is the header CTA (desktop button + bottom of the mobile drawer, so sellers
          on phones reach it too); the header renders it as .t-btn-primary, recoloured gold here */}
      <SiteHeader
        ctx={ctx}
        variant="light"
        cta={list ? { label: list.label, href: list.href || "/contact" } : null}
        className="[&>div>a>span]:text-t-primary [&_.t-btn-primary]:bg-t-accent [&_.t-btn-primary]:text-t-accent-fg"
      />
      <main id="main" className="flex-1">{children}</main>
      <SiteFooter ctx={ctx} variant="dark" />
      <WhatsAppFloat ctx={ctx} />
    </div>
  );
}

/* ---------- Hero: skyline photo + search card ---------- */
async function Hero({ ctx }: TemplatePageProps) {
  const h = section(ctx, heroSection);
  if (!h) return null;
  const lang = ctx.lang;
  // Nastaliq glyphs are much taller: Urdu gets one step smaller type (the global RTL rule sets line-height 2)
  const ur = lang === "ur";
  const cities = await getPropertyCities(ctx.tenant.id);
  return (
    <section className="relative isolate overflow-hidden bg-t-dark text-t-dark-fg">
      {h.image ? (
        <Img src={h.image} alt="" className="absolute inset-0 -z-10 h-full w-full object-cover" loading="eager" fetchPriority="high" />
      ) : null}
      <div className="absolute inset-0 -z-10 bg-gradient-to-b from-t-dark/70 via-t-dark/60 to-t-dark" aria-hidden="true" />
      <div className="absolute inset-x-0 top-0 h-1 bg-t-accent" aria-hidden="true" />
      <Container className="pb-10 pt-20 lg:pt-28">
        <div className="t-fade-up mx-auto max-w-3xl text-center">
          {t(h.eyebrow, lang) ? <span className={cn("inline-block border-b border-t-accent pb-1 font-bold text-t-accent", ur ? "text-sm" : "text-xs uppercase tracking-[0.3em]")}>{t(h.eyebrow, lang)}</span> : null}
          <h1 className={cn("font-heading mt-6 text-balance font-bold leading-[1.1]", ur ? "text-3xl sm:text-4xl lg:text-5xl" : "text-4xl sm:text-5xl lg:text-6xl")}>{t(h.title, lang)}</h1>
          {/* balanced lines: without it the 1440 subtitle split "Bahria / Town" and left a short second line */}
          <p className="mx-auto mt-5 max-w-2xl text-balance text-lg leading-8 text-t-dark-fg/80">{t(h.subtitle, lang)}</p>
          {/* phones: equal full-width buttons (stacked buttons of different widths looked ragged); sm+: side by side */}
          <div className="mx-auto mt-8 flex max-w-xs flex-col gap-3 sm:max-w-none sm:flex-row sm:flex-wrap sm:justify-center">
            <CtaButton value={h.primaryCta} ctx={ctx} className="t-btn t-btn-accent w-full justify-center sm:w-auto" icon={<ArrowRight className="size-4 rtl:rotate-180" />} />
            <CtaButton value={h.secondaryCta} ctx={ctx} className="t-btn t-btn-outline w-full justify-center border-t-dark-fg/40 text-t-dark-fg hover:bg-t-dark-fg/10 sm:w-auto" />
          </div>
        </div>
        <div className="t-fade-up mt-12 text-t-fg [animation-delay:150ms]">
          <PropertySearch ctx={{ lang: ctx.lang }} cities={cities} />
        </div>
        {h.badges?.length ? (
          <ul className="mt-8 flex flex-wrap justify-center gap-x-8 gap-y-3">
            {h.badges.map((b, i) => (
              <li key={i} className="flex items-center gap-2 text-sm font-medium text-t-dark-fg/85">
                <span className="text-t-accent [&_svg]:size-4">
                  <Icon name={b.icon} />
                </span>
                {badgeLabel(b.text, lang)}
              </li>
            ))}
          </ul>
        ) : null}
      </Container>
    </section>
  );
}

/* ---------- Signature: areas as photo tiles ---------- */
function AreaTiles({ ctx }: TemplatePageProps) {
  const d = sectionData<AreasData>(ctx, areasSection);
  if (!d || !d.items?.length) return null;
  const n = d.items.length;
  // Count-aware grid so rows always fill: 5 -> big 2x2 tile + four small; 3/6/9 -> three columns; else four.
  const mosaic = n === 5;
  const lgCols = mosaic || n % 3 !== 0 ? "lg:grid-cols-4" : "lg:grid-cols-3";
  // odd counts on the 2-column (sm/md) grid: the first tile spans both columns instead of leaving an orphan
  const spanFirstSm = n % 2 === 1 && n > 1;
  return (
    <section id="areas" className="bg-t-muted py-16 sm:py-20">
      <Container>
        <SectionHeading eyebrow={d.eyebrow} title={d.title} subtitle={d.subtitle} lang={ctx.lang} />
        <ul className={cn("grid gap-5 sm:grid-cols-2", lgCols)}>
          {d.items.map((a, i) => (
            <li key={i} className={cn(i === 0 && spanFirstSm && "sm:col-span-2", i === 0 && (mosaic ? "lg:col-span-2 lg:row-span-2" : "lg:col-span-1"))}>
              <SmartLink href={a.href || "/properties"} ctx={ctx} className="group relative block h-full overflow-hidden rounded-[var(--t-radius)] bg-t-dark text-t-dark-fg shadow-sm">
                <Img
                  src={a.image}
                  // decorative: the tile's heading already names the area, so the link is not read twice
                  alt=""
                  className={cn(
                    // phones: a wider crop so four stacked tiles do not take ~1100px of scroll
                    "aspect-[16/10] h-full w-full object-cover sm:aspect-[4/3] opacity-90 transition duration-500 group-hover:scale-105",
                    i === 0 && spanFirstSm && "sm:aspect-[8/3]",
                    i === 0 && (mosaic ? "lg:aspect-auto" : "lg:aspect-[4/3]"),
                  )}
                  fallback={<Building2 className="size-12 opacity-30" />}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-t-dark/90 via-t-dark/30 to-transparent" aria-hidden="true" />
                <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-5">
                  <div>
                    <h3 className="font-heading text-xl font-bold">{t(a.name, ctx.lang)}</h3>
                    {t(a.note, ctx.lang) ? (
                      <p className="mt-1 flex items-center gap-1 text-sm text-t-dark-fg/75">
                        <MapPin className="size-3.5 shrink-0 text-t-accent" aria-hidden="true" /> {t(a.note, ctx.lang)}
                      </p>
                    ) : null}
                  </div>
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-t-accent text-t-accent-fg transition group-hover:translate-x-1 rtl:group-hover:-translate-x-1">
                    <ArrowRight className="size-4 rtl:rotate-180" />
                  </span>
                </div>
              </SmartLink>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}

/* ---------- Agents row: columns follow the agent count so the row never has an empty slot ---------- */
async function AgentsRow({ ctx }: TemplatePageProps) {
  const n = (await getTeam(ctx.tenant.id, 8)).length;
  const columns = n % 4 === 0 ? 4 : n % 3 === 0 || n === 5 ? 3 : n <= 2 ? 2 : 4;
  // three agents: the block's 2-column tablet grid would leave the third alone on a second row
  return <TeamBlock ctx={ctx} variant="circle" columns={columns} take={8} showSpecialties={false} className={cn(n === 3 && "sm:[&>div>.grid]:grid-cols-3")} />;
}

/* ---------- Services: columns follow the count (4 services in 3 columns left one orphan card) ---------- */
async function HomeServices({ ctx, heading }: TemplatePageProps & { heading: ServicesHeading }) {
  const take = heading.count ?? 6;
  const n = (await getServices(ctx.tenant.id, { take })).length;
  const columns = n === 2 || n === 4 ? 2 : n % 4 === 0 ? 4 : 3;
  return <ServicesBlock ctx={ctx} variant="icon" columns={columns} take={take} heading={heading} showPrice={false} />;
}

/* ---------- Reviews: show whole rows of three (5 reviews would leave a half-empty second row) ---------- */
async function Reviews({ ctx }: TemplatePageProps) {
  const n = (await getTestimonials(ctx.tenant.id, 12)).length;
  const take = n > 3 ? n - (n % 3) : n;
  // take is a multiple of 3 here: the tablet (md) grid goes to 3 columns too instead of 2 + a lone card. This
  // className turns off the block's own orphan handling, so sm–md (still 2 columns) centres an odd last card at
  // column width itself (it was 2 + a lone left-aligned card at 640-767px). Literal class strings: Tailwind
  // only generates classes it finds written out in the source.
  const rows =
    take % 3 === 0 &&
    cn(
      "md:[&>div>.grid]:grid-cols-3",
      "sm:max-md:[&>div>.grid>:last-child:nth-child(odd)]:col-span-2 sm:max-md:[&>div>.grid>:last-child:nth-child(odd)]:mx-auto",
      "sm:max-md:[&>div>.grid>:last-child:nth-child(odd)]:w-[calc((100%-1.25rem)/2)]",
    );
  return <TestimonialsBlock ctx={ctx} variant="grid" columns={take === 2 ? 2 : 3} take={take} className={cn("bg-t-muted", rows)} />;
}

// Fallback only: the catalog seeds the same list into contact.data.subjects, which ContactBlock prefers
// (so the home form and /contact offer the same choices, including the valuation the CTA banner promises).
const SUBJECTS = {
  en: ["Buy a property", "Rent a property", "Sell / list my property", "Free valuation", "Transfer & documents", "Other"],
  ur: ["پراپرٹی خریدنا", "پراپرٹی کرائے پر لینا", "اپنی پراپرٹی بیچنا / لسٹ کروانا", "مفت تخمینہ", "ٹرانسفر اور دستاویزات", "دیگر"],
};

/* ---------- Home ---------- */
function Home({ ctx }: TemplatePageProps) {
  const featured = sectionData<FeaturedData>(ctx, featuredPropertiesSection);
  const services = sectionData<ServicesHeading>(ctx, servicesSection);
  return (
    <>
      <Hero ctx={ctx} />
      {renderOrdered(ctx, {
        featuredProperties: () =>
          featured ? <FeaturedProperties ctx={ctx} take={featured.count ?? 6} eyebrow={t(featured.eyebrow, ctx.lang)} title={featured.title} subtitle={featured.subtitle} className="bg-t-bg" /> : null,
        areas: () => <AreaTiles ctx={ctx} />,
        services: () => (services ? <HomeServices ctx={ctx} heading={services} /> : null),
        // muted band: on phones/tablets both blocks are the same 2-column white cards, so a white band read as one section
        features: () => <FeaturesBlock ctx={ctx} variant="grid" columns={4} className="bg-t-muted" />,
        stats: () => <StatsBlock ctx={ctx} variant="row" light className="border-t-4 border-t-accent" />,
        process: () => <ProcessBlock ctx={ctx} variant="steps" />,
        about: () => <AboutBlock ctx={ctx} variant="image-left" className="bg-t-muted" />,
        team: () => <AgentsRow ctx={ctx} />,
        testimonials: () => <Reviews ctx={ctx} />,
        faq: () => <FaqBlock ctx={ctx} variant="accordion" />,
        cta: () => <CtaBlock ctx={ctx} variant="banner" />,
        contact: () => <ContactBlock ctx={ctx} layout="split" formKey="contact" subjectOptions={ctx.lang === "ur" ? SUBJECTS.ur : SUBJECTS.en} />,
      })}
    </>
  );
}

export const components: TemplateComponents = { Layout, Home };
