/**
 * travel-01 "Horizon Travels" (#801)
 * Classic sky-blue agency. White header with blue top bar (IATA, phone), photo hero
 * with PackageSearch card, destinations as image tiles with "from Rs" notes, Umrah block
 * with Kaaba image. Friendly grid, blue/orange, rounded cards.
 */
import * as React from "react";
import { ArrowRight, Check, MapPin, Phone, Mail, Plane } from "lucide-react";
import type { TemplateComponents, TemplateLayoutProps, TemplatePageProps } from "@/templates/types";
import { section } from "@/templates/types";
import { heroSection } from "@/templates/shared/sections";
import { destinationsSection, featuredPackagesSection, umrahSection } from "@/templates/shared/packs";
import { renderOrdered } from "@/templates/shared/render";
import { badgeLabel, Container, CtaButton, Icon, Img, SectionHeading, SmartLink, WhatsAppFloat } from "@/templates/ui";
import { t, ui, type LocalizedString } from "@/lib/i18n";
import { cn, formatPkPhone, whatsappLink } from "@/lib/utils";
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
import { FeaturedPackages, PackageSearch } from "@/modules/travel/ui";
import { getDestinations } from "@/modules/travel/queries";
import { getServices } from "@/modules/shared/queries";

/* ---------- Copy ---------- */
const UMRAH_HAJJ: LocalizedString = { en: "Umrah · Hajj", ur: "عمرہ · حج" };
const UMRAH: LocalizedString = { en: "Umrah", ur: "عمرہ" };
/** Contact-form subject choices per language (the chosen label is what the agency receives). */
const SUBJECTS: Record<"en" | "ur", string[]> = {
  en: ["Umrah", "Tour", "Visa", "Tickets", "Other"],
  ur: ["عمرہ", "ٹور", "ویزا", "ٹکٹ", "دیگر"],
};

/** How many hero badges the blue top bar shows (from sm). */
const TOP_BAR_BADGES = 2;

/* Literal class map so Tailwind sees every class it has to generate. */
const LG_SPAN = { 1: "lg:col-span-1", 2: "lg:col-span-2", 4: "lg:col-span-4" } as const;

const DEST_SIZES = gridSizes({ base: 1, sm: 2, lg: 4 });
const DEST_BIG_SIZES = gridSizes({ base: 1, lg: 2 });
const UMRAH_SIZES = gridSizes({ base: 1, lg: 2, gap: 40, gapSm: 40 });

/**
 * Destination tile spans. The old mosaic (first tile 2x2 on a 4-column grid) left holes for most counts
 * (4 destinations -> an empty cell beside "Turkey"). Here every row is filled: on the 2-column grid an odd
 * count lets the first tile span both columns; on lg the tiles after the big one fill the 2x2 block
 * beside it, and a short last row is stretched with wider tiles.
 */
function destinationTile(i: number, n: number): string {
  const sm = n % 2 === 1 && n > 1 && i === 0 ? "sm:col-span-2" : "";
  if (n < 3) return sm;
  if (i === 0) return cn(sm, "lg:col-span-2 lg:row-span-2");
  const rest = n - 1;
  const j = i - 1;
  let span: 1 | 2 | 4 = 1;
  if (j < 4) {
    const block = Math.min(rest, 4);
    if (block === 2 || (block === 3 && j === 2)) span = 2;
  } else {
    const extra = rest - 4;
    const k = extra % 4;
    const jj = j - 4;
    if (k && jj >= extra - k) span = k === 1 ? 4 : k === 2 || jj === extra - 1 ? 2 : 1;
  }
  return cn(sm, LG_SPAN[span]);
}

/* ---------- Layout ---------- */
function Layout({ ctx, children }: TemplateLayoutProps) {
  const c = ctx.settings.contact;
  const hero = section(ctx, heroSection);
  const wa = c.whatsapp || c.phone;
  return (
    // overflow-x-clip: safety net against sideways scroll on phones (`clip` keeps the sticky header working).
    // Urdu form controls get their Naskh stack from globals.css (`[dir=rtl] :where(select, .t-input)`).
    <div className="flex min-h-screen flex-col overflow-x-clip bg-t-bg">
      <AnnouncementBar ctx={ctx} variant="accent" />
      {/* blue top bar: trust badges + phone — <nav> landmark keeps axe region clean */}
      <nav aria-label={ctx.lang === "ur" ? "فوری رابطہ" : "Quick contact"} className="bg-t-primary text-t-primary-fg">
        <Container className="flex h-9 items-center justify-between gap-4 text-xs">
          <ul className="flex min-w-0 items-center gap-4">
            {hero?.badges?.slice(0, TOP_BAR_BADGES).map((b, i) => (
              <li key={i} className="hidden items-center gap-1.5 font-semibold sm:flex">
                <Icon name={b.icon} className="size-3.5" /> <bdi>{badgeLabel(b.text, ctx.lang)}</bdi>
              </li>
            ))}
          </ul>
          <div className="flex items-center gap-4">
            {c.phone ? (
              <a href={`tel:${c.phone}`} className="flex items-center gap-1.5 font-semibold hover:underline">
                <Phone className="size-3.5" aria-hidden="true" /> <span dir="ltr">{formatPkPhone(c.phone)}</span>
              </a>
            ) : null}
            {c.email ? (
              <a href={`mailto:${c.email}`} className="hidden items-center gap-1.5 hover:underline md:flex">
                <Mail className="size-3.5" aria-hidden="true" /> {c.email}
              </a>
            ) : null}
          </div>
        </Container>
      </nav>
      <SiteHeader
        ctx={ctx}
        variant="light"
        cta={{ label: ui.getQuote, href: "/contact" }}
        rightSlot={
          wa ? (
            <a
              href={whatsappLink(wa)}
              target="_blank"
              rel="noreferrer"
              className="hidden items-center gap-1.5 rounded-full border border-t-border px-3 py-2 text-sm font-semibold text-t-fg transition hover:border-t-primary hover:text-t-primary-ink sm:inline-flex"
            >
              <span className="size-2 rounded-full bg-[#25D366]" aria-hidden="true" /> {t(ui.whatsapp, ctx.lang)}
            </a>
          ) : null
        }
      />
      <main id="main" className="flex-1">{children}</main>
      <SiteFooter ctx={ctx} variant="dark" />
      <WhatsAppFloat ctx={ctx} />
    </div>
  );
}

/* ---------- Hero: photo + search card ---------- */
async function Hero({ ctx }: TemplatePageProps) {
  const h = section(ctx, heroSection);
  if (!h) return null;
  const lang = ctx.lang;
  // Nastaliq is much taller: Urdu gets one step smaller type (at text-6xl the headline broke onto 3 lines
  // with "جگہ" alone) and no uppercase/letter-spacing on the eyebrow.
  const ur = lang === "ur";
  const dests = await getDestinations(ctx.tenant.id);
  return (
    <section className="relative overflow-hidden bg-t-dark text-t-dark-fg">
      <Img src={h.image} loading="eager" fetchPriority="high" alt="" className="absolute inset-0 h-full w-full object-cover" fallback={<Plane className="size-20 opacity-20" />} />
      <div className="absolute inset-0 bg-gradient-to-r from-t-dark/90 via-t-dark/60 to-t-dark/20 rtl:bg-gradient-to-l" aria-hidden="true" />
      <Container className="relative py-20 lg:py-28">
        <div className="max-w-2xl t-fade-up">
          {t(h.eyebrow, lang) ? <span className={cn("inline-flex items-center gap-2 rounded-full bg-t-accent px-3 py-1 font-bold text-t-accent-fg", ur ? "text-sm" : "text-xs uppercase tracking-widest")}>{t(h.eyebrow, lang)}</span> : null}
          {/* text-balance: at 390px the Urdu headline left "جگہ" alone on its last line */}
          <h1 className={cn("font-heading mt-5 font-bold leading-[1.1] tracking-tight text-balance", ur ? "text-3xl sm:text-4xl lg:text-5xl" : "text-4xl sm:text-5xl lg:text-6xl")}>{t(h.title, lang)}</h1>
          <p className="mt-5 max-w-xl text-lg leading-8 text-pretty text-t-dark-fg/85">{t(h.subtitle, lang)}</p>
        </div>
        <div className="mt-8 text-t-fg">
          <PackageSearch ctx={ctx} destinations={dests} variant="card" className="rounded-[var(--t-radius)]" />
        </div>
        {/* max-sm:grow: at 390 the English pair wraps; each button then fills its row instead of leaving two
            ragged widths (the shorter Urdu pair still shares one row) */}
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <CtaButton value={h.primaryCta} ctx={ctx} className="t-btn t-btn-accent max-sm:grow" icon={<ArrowRight className="size-4 rtl:rotate-180" />} />
          <CtaButton value={h.secondaryCta} ctx={ctx} className="t-btn t-btn-outline text-t-dark-fg max-sm:grow" />
        </div>
        {/* From sm the blue top bar already shows the first two badges, so they are not repeated here (the home
            page read "IATA accredited · 24/7 support" twice in one screen); phones hide the top-bar badges. */}
        {h.badges?.length ? (
          <ul className={cn("mt-8 flex flex-wrap gap-x-6 gap-y-2", h.badges.length <= TOP_BAR_BADGES && "sm:hidden")}>
            {h.badges.map((b, i) => (
              <li key={i} className={cn("flex items-center gap-2 text-sm font-medium text-t-dark-fg/90", i < TOP_BAR_BADGES && "sm:hidden")}>
                <span className="flex size-7 items-center justify-center rounded-full bg-t-dark-fg/15 [&_svg]:size-3.5" aria-hidden="true">
                  <Icon name={b.icon} />
                </span>
                {/* bdi: an English badge such as "24/7 support" read "support 24/7" inside the RTL page */}
                <bdi>{badgeLabel(b.text, lang)}</bdi>
              </li>
            ))}
          </ul>
        ) : null}
      </Container>
    </section>
  );
}

/* ---------- Signature: destination image tiles ---------- */
function Destinations({ ctx }: TemplatePageProps) {
  const d = section(ctx, destinationsSection);
  if (!d || !d.items?.length) return null;
  const n = d.items.length;
  return (
    <section id="destinations" className="bg-t-muted py-16 sm:py-20">
      <Container>
        <SectionHeading eyebrow={d.eyebrow} title={d.title} lang={ctx.lang} />
        <ul className={cn("grid gap-5 sm:grid-cols-2", n >= 3 && "lg:grid-cols-4")}>
          {d.items.map((it, i) => (
            <li key={i} className={destinationTile(i, n)}>
              <SmartLink href={it.href || "/packages"} ctx={ctx} className="group relative block h-full min-h-56 overflow-hidden rounded-[var(--t-radius)] bg-t-dark shadow-md">
                {/* alt="": the tile's visible name already labels the link (the name was read out twice) */}
                <Img src={it.image} alt="" sizes={i === 0 && n >= 3 ? DEST_BIG_SIZES : DEST_SIZES} className="absolute inset-0 h-full w-full object-cover transition duration-500 group-hover:scale-105" fallback={<MapPin className="size-10 opacity-30" aria-hidden="true" />} />
                <div className="absolute inset-0 bg-gradient-to-t from-t-dark/85 via-t-dark/20 to-transparent" aria-hidden="true" />
                <div className="absolute inset-x-0 bottom-0 flex flex-wrap items-end justify-between gap-x-3 gap-y-2 p-5 text-t-dark-fg">
                  <span className="font-heading text-xl font-bold leading-tight rtl:leading-loose">{t(it.name, ctx.lang)}</span>
                  {t(it.note, ctx.lang) ? <span className="shrink-0 rounded-full bg-t-accent px-2.5 py-1 text-xs font-bold text-t-accent-fg">{t(it.note, ctx.lang)}</span> : null}
                </div>
              </SmartLink>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}

/* ---------- Signature: Umrah block with Kaaba image ---------- */
function Umrah({ ctx }: TemplatePageProps) {
  const u = section(ctx, umrahSection);
  if (!u) return null;
  const lang = ctx.lang;
  return (
    <section id="umrah" className="py-16 sm:py-20">
      <Container className="grid items-center gap-10 lg:grid-cols-2">
        <div className="relative">
          <Img src={u.image} alt="" sizes={UMRAH_SIZES} crop={4 / 3} className="aspect-[4/3] w-full rounded-[var(--t-radius)] object-cover shadow-xl" fallback={<Icon name="Moon" className="size-14 opacity-30" />} />
          <div className="absolute -bottom-4 -end-2 rounded-[var(--t-radius)] bg-t-accent px-4 py-2 text-sm font-bold text-t-accent-fg shadow-lg sm:-end-6">{t(UMRAH_HAJJ, lang)}</div>
        </div>
        <div>
          {/* Urdu: same treatment as SectionHeading. The eyebrow gets a full line box and the heading more top margin;
              otherwise the Nastaliq headline's tall ascenders ran into "عمرہ". */}
          <span className="t-eyebrow rtl:leading-8">{t(UMRAH, lang)}</span>
          <h2 className="font-heading mt-2 text-3xl font-bold tracking-tight text-balance rtl:mt-5 rtl:leading-[1.75] sm:text-4xl">{t(u.title, lang)}</h2>
          <p className="mt-4 text-lg text-pretty text-t-muted-fg rtl:leading-9">{t(u.text, lang)}</p>
          {u.points?.length ? (
            <ul className="mt-6 space-y-3">
              {u.points.map((p, i) => (
                <li key={i} className="flex items-start gap-3">
                  <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-t-primary/10 text-t-primary">
                    <Check className="size-3.5" aria-hidden="true" />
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
      </Container>
    </section>
  );
}

/* ---------- Home ---------- */
async function Home({ ctx }: TemplatePageProps) {
  const fp = section(ctx, featuredPackagesSection);
  // Pick the services grid width from the count so no card sits alone on a row (4 services in 3 columns
  // left "Travel Insurance" orphaned). Same `take` as ServicesBlock's default.
  const serviceCount = (await getServices(ctx.tenant.id, { take: 9 })).length;
  const serviceColumns: 2 | 3 | 4 = serviceCount <= 2 ? 2 : serviceCount % 3 !== 0 && serviceCount % 4 === 0 ? 4 : 3;
  return (
    <>
      <Hero ctx={ctx} />
      {renderOrdered(ctx, {
        featuredPackages: () => (fp ? <FeaturedPackages ctx={ctx} take={fp.count || 6} eyebrow={t(fp.eyebrow, ctx.lang)} title={fp.title} /> : null),
        destinations: () => <Destinations ctx={ctx} />,
        umrah: () => <Umrah ctx={ctx} />,
        services: () => <ServicesBlock ctx={ctx} variant="icon" columns={serviceColumns} className="bg-t-muted" />,
        features: () => <FeaturesBlock ctx={ctx} variant="grid" columns={4} />,
        process: () => <ProcessBlock ctx={ctx} variant="steps" className="bg-t-muted" />,
        stats: () => <StatsBlock ctx={ctx} variant="row" light />,
        about: () => <AboutBlock ctx={ctx} variant="split" />,
        gallery: () => <GalleryBlock ctx={ctx} variant="grid" columns={4} className="bg-t-muted" />,
        testimonials: () => <TestimonialsBlock ctx={ctx} variant="carousel" />,
        faq: () => <FaqBlock ctx={ctx} variant="accordion" className="bg-t-muted" />,
        cta: () => <CtaBlock ctx={ctx} variant="banner" />,
        contact: () => <ContactBlock ctx={ctx} layout="split" formKey="contact" subjectOptions={SUBJECTS[ctx.lang === "ur" ? "ur" : "en"]} />,
      })}
    </>
  );
}

export const components: TemplateComponents = { Layout, Home };
