/**
 * travel-10 "Corporate Travel Co." (#810)
 * Business travel, grey & blue, formal. Grey header with blue logo and "Request corporate
 * account". Split hero with headline, stats row and a "trusted by" badge strip. Services as
 * formal table-like cards; contact CTA for corporate accounts. Formal grid, restrained
 * colour, sharp corners.
 */
import * as React from "react";
import Link from "next/link";
import { ArrowRight, Briefcase, Building2, Check } from "lucide-react";
import type { Service } from "@/generated/prisma/client";
import type { TemplateComponents, TemplateLayoutProps, TemplatePageProps } from "@/templates/types";
import { section } from "@/templates/types";
import { heroSection } from "@/templates/shared/sections";
import { destinationsSection, featuredPackagesSection, umrahSection } from "@/templates/shared/packs";
import { renderOrdered } from "@/templates/shared/render";
import { badgeLabel, Container, CtaButton, Icon, Img, SectionHeading, SmartLink, WhatsAppFloat } from "@/templates/ui";
import { t, ui, type LocalizedString } from "@/lib/i18n";
import { getGallery, getServices } from "@/modules/shared/queries";
import { asLocalizedList } from "@/modules/shared/content-types";
import type { HeadingData } from "@/modules/shared/ui/section-types";
import {
  AboutBlock,
  AnnouncementBar,
  ContactBlock,
  CtaBlock,
  FaqBlock,
  FeaturesBlock,
  GalleryBlock,
  ProcessBlock,
  ServicePrice,
  SiteFooter,
  SiteHeader,
  StatsBlock,
  TestimonialsBlock,
  hasServicePrice,
} from "@/modules/shared/ui";
import { FeaturedPackages, UmrahHighlights, travelStrings } from "@/modules/travel/ui";
import { clientsSection } from "./meta";

/**
 * Header overrides (the shared light header is kept, grey with the blue logo):
 * - the header is opaque grey;
 * - the unlayered `.t-btn` beats `hidden md:inline-flex`, so "Request corporate account" leaked onto phones,
 *   wrapped onto 2 lines and cut the brand to "Corporate Tr…"; it is hidden below md (the drawer has its own CTA);
 * - the brand is its own bidi paragraph, so Urdu shows "Corporate Travel Co." and not ".Corporate Travel Co";
 * - CTA and nav links never wrap.
 */
const HEADER_CLS =
  "bg-t-muted [&_a>span.font-heading]:text-t-primary [&_a>span.font-heading]:[unicode-bidi:plaintext] [&_nav>a]:whitespace-nowrap max-md:[&>div>div>.t-btn]:hidden! [&>div>div>.t-btn]:shrink-0 [&>div>div>.t-btn]:whitespace-nowrap";

/** Same bidi fix for the footer brand (".Corporate Travel Co" in Urdu). */
const FOOTER_CLS = "[&_a>span.font-heading]:[unicode-bidi:plaintext]";

/** Contact-form subjects, localized (they were English in Urdu mode). */
const SUBJECTS = {
  en: ["Corporate account", "Group booking", "MICE / events", "Ticketing", "Hotels", "Other"],
  ur: ["کارپوریٹ اکاؤنٹ", "گروپ بکنگ", "کانفرنس / ایونٹس", "ٹکٹنگ", "ہوٹل", "دیگر"],
};

/**
 * Hero stats row (start-aligned values, the shared row's dividers and row-end resets):
 * - every cell has end padding, so a long label ("Group trips managed") no longer runs into the divider after it;
 * - from lg to xl the hero text column is only ~456px wide: four 102px cells let "25,000+" run 10px across the next
 *   divider, so the row is 2 + 2 there (with the 2nd divider reset), and 4 across again from xl;
 * - Urdu values keep the Latin line height (the Nastaliq leading pushed them 24px away from the hairline).
 */
const HERO_STATS_CLS =
  "mt-12 border-t border-t-border pt-8 [&_dd]:text-2xl sm:[&_dd]:text-3xl rtl:[&_dd]:leading-[1.2] [&_dl]:gap-x-4 [&_dl]:gap-y-6 [&_dl>div]:pe-4 [&_dl>div]:text-start lg:max-xl:[&_dl]:grid-cols-2 lg:max-xl:[&_dl>div:nth-child(2n)]:border-e-0";

/** Testimonials as centred wrapping rows instead of the fixed grid (5 reviews in 3 columns left an empty slot). */
const REVIEW_ROWS =
  "sm:[&_div.grid]:flex sm:[&_div.grid]:flex-wrap sm:[&_div.grid]:justify-center sm:[&_div.grid>*]:w-[calc((100%-1.25rem)/2)] lg:[&_div.grid>*]:w-[calc((100%-2.5rem)/3)]";

/**
 * Sharp corners (brief) for the shared pill chips inside <main> that still hard-code `rounded-full` (the package
 * gallery's "1 / 2" counter, the service-detail markers). Package badges, departure chips, kind tabs, the hours
 * "Open now"/"Today" chips and the social icons are square through the shared theme-radius rule on this radius-none
 * theme, so they need nothing here. Empty spans (status dots), avatars and the photo arrows keep their circles.
 */
const MAIN_CLS = "flex-1 [&_span.rounded-full:not(:empty)]:rounded-none";

/** "+923041234567" → "0304 1234567" for display (the tel: link keeps the raw number). */
function displayPhone(raw: string): string {
  const m = /^\+92(\d{3})(\d{7})$/.exec(raw.replace(/[\s-]/g, ""));
  return m ? `0${m[1]} ${m[2]}` : raw;
}

/* ---------- Layout: grey header, blue logo ---------- */
function Layout({ ctx, children }: TemplateLayoutProps) {
  return (
    // data-page-hero="muted": the shared inner pages (/services, /gallery, /contact, details) hard-code a saturated
    // primary-gradient band, which broke the brief's restrained grey-and-blue palette and differed from /packages (no
    // band); the PageHero hook turns it into the quiet grey band with a hairline, like the header.
    <div data-page-hero="muted" className="flex min-h-screen flex-col bg-t-bg">
      <AnnouncementBar ctx={ctx} variant="dark" />
      <SiteHeader
        ctx={ctx}
        variant="light"
        cta={{ label: { en: "Request corporate account", ur: "کارپوریٹ اکاؤنٹ کی درخواست" }, href: "/contact" }}
        className={HEADER_CLS}
      />
      <main id="main" className={MAIN_CLS}>{children}</main>
      <SiteFooter ctx={ctx} variant="dark" className={FOOTER_CLS} />
      <WhatsAppFloat ctx={ctx} />
    </div>
  );
}

/* ---------- Hero: split with stats row + trusted-by strip ---------- */
function Hero({ ctx }: TemplatePageProps) {
  const h = section(ctx, heroSection);
  if (!h) return null;
  const lang = ctx.lang;
  return (
    <section className="border-b border-t-border bg-t-bg">
      <Container className="grid items-center gap-12 py-16 lg:grid-cols-2 lg:py-24">
        <div className="t-fade-up">
          {t(h.eyebrow, lang) ? (
            <span className="inline-flex items-center gap-2 border-s-4 border-t-primary ps-3 text-xs font-bold uppercase tracking-[0.2em] text-t-primary">
              <Briefcase className="size-4" aria-hidden="true" /> {t(h.eyebrow, lang)}
            </span>
          ) : null}
          <h1 className="font-heading mt-6 text-4xl font-semibold leading-[1.1] tracking-tight text-t-fg sm:text-5xl lg:text-6xl">{t(h.title, lang)}</h1>
          <p className="mt-5 max-w-xl text-lg leading-8 text-t-muted-fg">{t(h.subtitle, lang)}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <CtaButton value={h.primaryCta} ctx={ctx} className="t-btn t-btn-primary" icon={<ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />} />
            <CtaButton value={h.secondaryCta} ctx={ctx} className="t-btn t-btn-outline text-t-fg" />
          </div>
          <StatsBlock ctx={ctx} variant="row" bare className={HERO_STATS_CLS} />
        </div>
        <div className="relative">
          <Img src={h.image} loading="eager" fetchPriority="high" alt="" className="aspect-[4/3] w-full object-cover" fallback={<Building2 className="size-16 opacity-30" aria-hidden="true" />} />
          <div className="absolute -bottom-6 -start-6 hidden border border-t-border bg-t-card p-5 shadow-lg md:block">
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-t-muted-fg rtl:text-xs rtl:tracking-normal">{lang === "ur" ? "کارپوریٹ ڈیسک" : "Corporate desk"}</p>
            {ctx.settings.contact.phone ? (
              <a href={`tel:${ctx.settings.contact.phone}`} dir="ltr" className="font-heading mt-1 block text-lg font-semibold text-t-primary">
                {displayPhone(ctx.settings.contact.phone)}
              </a>
            ) : ctx.settings.contact.email ? (
              <a href={`mailto:${ctx.settings.contact.email}`} className="font-heading mt-1 block text-lg font-semibold text-t-primary">
                {ctx.settings.contact.email}
              </a>
            ) : null}
          </div>
        </div>
      </Container>
      {h.badges?.length ? (
        <div className="border-t border-t-border bg-t-muted">
          <Container className="flex flex-wrap items-center justify-center gap-x-10 gap-y-2 py-4 text-xs font-semibold uppercase tracking-[0.2em] text-t-muted-fg rtl:text-sm rtl:tracking-normal">
            {h.badges.map((b, i) => (
              <span key={i} className="flex items-center gap-2">
                <Icon name={b.icon} className="size-4 text-t-primary" /> <bdi>{badgeLabel(b.text, lang)}</bdi>
              </span>
            ))}
          </Container>
        </div>
      ) : null}
    </section>
  );
}

const CLIENTS_LABEL: LocalizedString = { en: "Our clients", ur: "ہمارے کلائنٹس" };

/* ---------- Client logos: a formal grid of logo cells under the hero ---------- */
type ClientsData = { title?: LocalizedString; logos?: { name: string; image: string }[] };

function Clients({ ctx, data }: TemplatePageProps & { data?: ClientsData }) {
  const d: ClientsData | null = data ?? section(ctx, clientsSection);
  const logos = (d?.logos ?? []).filter((l) => l.name || l.image);
  if (!d || !logos.length) return null;
  const title = t(d.title, ctx.lang);
  return (
    <section aria-labelledby={title ? "clients-title" : undefined} aria-label={title ? undefined : t(CLIENTS_LABEL, ctx.lang)} className="border-b border-t-border bg-t-bg py-10">
      <Container className="flex flex-col gap-5 lg:flex-row lg:items-center lg:gap-10">
        {title ? (
          <h2 id="clients-title" className="shrink-0 text-xs font-bold uppercase tracking-[0.2em] text-t-muted-fg rtl:text-sm rtl:leading-loose rtl:tracking-normal lg:max-w-48">
            {title}
          </h2>
        ) : null}
        <ul className="grid flex-1 grid-cols-2 gap-px border border-t-border bg-t-border sm:grid-cols-3 lg:grid-cols-6">
          {logos.map((l, i) => (
            <li key={i} className="flex h-16 items-center justify-center bg-t-card px-3 text-center">
              {l.image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={l.image} alt={l.name} loading="lazy" className="max-h-8 max-w-full object-contain opacity-70 grayscale" />
              ) : (
                <span dir="auto" className="font-heading text-sm font-semibold uppercase leading-tight tracking-wide text-t-muted-fg">
                  {l.name}
                </span>
              )}
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}

/* ---------- Signature: services as table-like cards ---------- */
/**
 * Fixed column tracks shared by the header row and every service row. With `auto` for the price column each row
 * sized its own grid, so the "Scope" column started at a different x on every row (546 / 622 / 648 / 637px).
 * The table starts at lg: at md (768) the 13rem price column squeezed "Scope" to ~200px and the Urdu price wrapped
 * onto 3 lines; below lg every row is a stacked card.
 */
const SERVICE_COLS = "lg:grid-cols-[3rem_minmax(0,1fr)_minmax(0,1.4fr)_13rem]";

const QUOTE_ON_REQUEST: LocalizedString = { en: "Quote on request", ur: "قیمت درخواست پر" };

function ServiceRow({ s, ctx, index }: { s: Service; ctx: TemplatePageProps["ctx"]; index: number }) {
  const lang = ctx.lang;
  const feats = asLocalizedList(s.features).slice(0, 4);
  return (
    <Link href={`/services/${s.slug}`} className={`group grid grid-cols-[2.5rem_minmax(0,1fr)] items-center gap-4 border-b border-t-border p-6 transition last:border-b-0 hover:bg-t-muted ${SERVICE_COLS}`}>
      {/* stacked below lg: the number sits beside the title (it took a row of its own), scope and price span both columns */}
      <span className="font-heading text-sm font-semibold text-t-muted-fg">{String(index + 1).padStart(2, "0")}</span>
      <div className="flex items-center gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center bg-t-primary/10 text-t-primary [&_svg]:size-5">
          <Icon name={s.icon ?? undefined} />
        </span>
        <h3 className="font-heading font-semibold group-hover:text-t-primary">{t(s.name as LocalizedString, lang)}</h3>
      </div>
      <div className="col-span-2 text-sm text-t-muted-fg lg:col-span-1">
        {/* one summary for every width: phones showed it twice (a clamped copy under the title, and this one,
            because `line-clamp-2` set a display that beat `hidden`) */}
        <p className="line-clamp-3 rtl:leading-loose lg:line-clamp-2">{t(s.summary as LocalizedString, lang)}</p>
        {feats.length ? (
          <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs rtl:text-[13px] rtl:leading-loose">
            {feats.map((f, i) => (
              <li key={i} className="flex items-center gap-1">
                <Check className="size-3 shrink-0 text-t-accent" aria-hidden="true" /> {t(f, lang)}
              </li>
            ))}
          </ul>
        ) : null}
      </div>
      {/* the amount on its own line with the note muted under it ("From Rs 5,000 · service" | "fee, excl. embassy
          fee" broke mid-note); a service without a price says so instead of "Read more" in the Pricing column */}
      <span className="col-span-2 flex items-center justify-between gap-4 text-sm font-semibold text-t-primary rtl:leading-loose lg:col-span-1 lg:justify-end">
        {hasServicePrice(s) ? (
          <ServicePrice service={s} lang={lang} stacked noteClassName="mt-0.5 text-xs font-normal text-t-muted-fg" className="lg:text-end" />
        ) : (
          <span className="lg:text-end">{t(QUOTE_ON_REQUEST, lang)}</span>
        )}
        <ArrowRight className="size-4 shrink-0 transition group-hover:translate-x-1 rtl:rotate-180 rtl:group-hover:-translate-x-1" aria-hidden="true" />
      </span>
    </Link>
  );
}

async function Services({ ctx }: TemplatePageProps) {
  const h = ctx.sections.services?.data as (HeadingData & { count?: number }) | undefined;
  const rows = await getServices(ctx.tenant.id, { take: h?.count || 9 });
  if (!rows.length) return null;
  return (
    <section id="services" className="py-16 sm:py-20">
      <Container>
        <SectionHeading eyebrow={h?.eyebrow} title={h?.title ?? ui.services} subtitle={h?.subtitle} align="left" lang={ctx.lang} />
        <div className="border border-t-border bg-t-card">
          <div className={`hidden gap-4 border-b border-t-border bg-t-muted px-6 py-3 text-[11px] font-bold uppercase tracking-[0.2em] text-t-muted-fg rtl:text-xs rtl:tracking-normal lg:grid ${SERVICE_COLS}`} aria-hidden="true">
            <span>#</span>
            <span>{t(ui.services, ctx.lang)}</span>
            <span>{ctx.lang === "ur" ? "تفصیل" : "Scope"}</span>
            <span className="text-end">{ctx.lang === "ur" ? "قیمت" : "Pricing"}</span>
          </div>
          {rows.map((s, i) => (
            <ServiceRow key={s.id} s={s} ctx={ctx} index={i} />
          ))}
        </div>
      </Container>
    </section>
  );
}

/* ---------- Featured packages: start-aligned listing heading with the "view all" link beside it ---------- */
/**
 * The shared block centres its heading and puts "View all packages" under the grid, while the listing sections that
 * follow it (destinations, Umrah, services) are start-aligned; this uses the shared grid (`bare`) under a start-aligned
 * heading row, the formal "title | view all" listing pattern.
 */
function Packages({ ctx }: TemplatePageProps) {
  const fp = section(ctx, featuredPackagesSection);
  if (!fp) return null;
  return (
    <section id="packages" className="bg-t-muted py-16 sm:py-20">
      <Container>
        <div className="mb-10 flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
          <SectionHeading eyebrow={t(fp.eyebrow, ctx.lang) || t(travelStrings.packages, ctx.lang)} title={fp.title ?? travelStrings.featuredPackages} align="left" lang={ctx.lang} className="mb-0" />
          <Link href="/packages" className="group inline-flex shrink-0 items-center gap-2 border-b-2 border-t-primary pb-1 text-sm font-semibold text-t-primary hover:text-t-fg">
            {t(travelStrings.viewAll, ctx.lang)}
            <ArrowRight className="size-4 transition group-hover:translate-x-1 rtl:rotate-180 rtl:group-hover:-translate-x-1" aria-hidden="true" />
          </Link>
        </div>
        <FeaturedPackages ctx={ctx} take={fp.count || 6} bare />
      </Container>
    </section>
  );
}

/* ---------- Destinations: compact grid ---------- */
function Destinations({ ctx }: TemplatePageProps) {
  const d = section(ctx, destinationsSection);
  if (!d || !d.items?.length) return null;
  return (
    <section id="destinations" className="py-16 sm:py-20">
      <Container>
        <SectionHeading eyebrow={d.eyebrow} title={d.title} align="left" lang={ctx.lang} />
        {/* 2 columns from phones up (one tile per row made four 290px-tall tiles at 390) */}
        <ul className="grid grid-cols-2 gap-px border border-t-border bg-t-border lg:grid-cols-4">
          {d.items.map((it, i) => (
            <li key={i} className="bg-t-card">
              <SmartLink href={it.href || "/packages"} ctx={ctx} className="group block h-full p-3 transition hover:bg-t-muted sm:p-4">
                <Img src={it.image} alt="" className="aspect-[16/10] w-full object-cover" />
                <p className="font-heading mt-3 font-semibold group-hover:text-t-primary">{t(it.name, ctx.lang)}</p>
                {t(it.note, ctx.lang) ? <p className="text-xs text-t-muted-fg">{t(it.note, ctx.lang)}</p> : null}
              </SmartLink>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}

/* ---------- Umrah ---------- */
const UMRAH_EYEBROW: LocalizedString = { en: "Umrah", ur: "عمرہ" };

function Umrah({ ctx }: TemplatePageProps) {
  const u = section(ctx, umrahSection);
  if (!u) return null;
  const lang = ctx.lang;
  return (
    // The border sits on an inner panel, not on the Container: on the Container it ran 32px wider than every other
    // section on desktop and touched the screen edges on phones. The band owns id="umrah"; the nested UmrahHighlights
    // gets id={null} so the page has no duplicate id.
    <section id="umrah" aria-labelledby="umrah-band-title" className="bg-t-muted py-16 sm:py-20">
      <Container>
        <div className="grid items-center gap-10 border border-t-border bg-t-card p-6 sm:p-10 lg:grid-cols-2">
          <div>
            {/* the shared SectionHeading, so eyebrow and heading match every other section; in Urdu the hand-rolled copy
                let the Nastaliq ascenders run into a tiny eyebrow */}
            <SectionHeading id="umrah-band-title" eyebrow={UMRAH_EYEBROW} title={u.title} align="left" lang={lang} className="mb-0 rtl:[&_h2]:mt-6" />
            <p className="mt-4 text-t-muted-fg rtl:leading-loose">{t(u.text, lang)}</p>
            {u.points?.length ? (
              <ul className="mt-6 divide-y divide-t-border border-y border-t-border text-sm">
                {u.points.map((p, i) => (
                  <li key={i} className="flex items-center gap-2 py-2.5">
                    <Check className="size-4 shrink-0 text-t-accent" aria-hidden="true" /> {t(p.text, lang)}
                  </li>
                ))}
              </ul>
            ) : null}
            <div className="mt-8">
              <CtaButton value={u.cta} ctx={ctx} className="t-btn t-btn-primary" />
            </div>
          </div>
          <Img src={u.image} alt="" className="aspect-[4/3] w-full object-cover" fallback={<Icon name="Moon" className="size-14 opacity-30" />} />
        </div>
      </Container>
      {/* the highlights' own heading ("Umrah with peace of mind") repeated the band's title right above it, so only its
          cards are shown */}
      <UmrahHighlights ctx={ctx} id={null} showHeading={false} showPackages={false} className="pb-0 pt-10 sm:pb-0 sm:pt-12" />
    </section>
  );
}

/* ---------- Gallery: whole rows only ---------- */
/**
 * The 4-column grid showed the demo's 5 photos as 4 + 1 (2 + 2 + 1 on phones), a lone tile on a formal grid. Home
 * shows whole rows of 4 (up to 12; /gallery has every photo); fewer than 4 photos are shown in one row. The album
 * lookup mirrors GalleryBlock (section album, then "general", then every album).
 */
async function HomeGallery({ ctx }: TemplatePageProps) {
  const album = (ctx.sections.gallery?.data as { album?: string } | undefined)?.album ?? "general";
  let rows = await getGallery(ctx.tenant.id, album, 12);
  if (!rows.length && album !== "all") rows = await getGallery(ctx.tenant.id, "all", 12);
  const n = rows.length;
  if (!n) return null;
  return n < 4 ? <GalleryBlock ctx={ctx} variant="grid" columns={n === 3 ? 3 : 2} take={n} /> : <GalleryBlock ctx={ctx} variant="grid" columns={4} take={n - (n % 4)} />;
}

/* ---------- Home ---------- */
function Home({ ctx }: TemplatePageProps) {
  return (
    <>
      <Hero ctx={ctx} />
      {/* tenants provisioned before the client strip existed have no "brands" row: show the defaults right under the
          hero until the row is created (then the admin's order and on/off toggle apply) */}
      {ctx.sections[clientsSection.key] ? null : <Clients ctx={ctx} data={clientsSection.defaults} />}
      {renderOrdered(ctx, {
        brands: () => <Clients ctx={ctx} />,
        // Bands alternate grey / white (packages + destinations and process + about ran together before).
        featuredPackages: () => <Packages ctx={ctx} />,
        destinations: () => <Destinations ctx={ctx} />,
        umrah: () => <Umrah ctx={ctx} />,
        services: () => <Services ctx={ctx} />,
        features: () => <FeaturesBlock ctx={ctx} variant="grid" columns={4} className="bg-t-muted" />,
        process: () => <ProcessBlock ctx={ctx} variant="timeline" />,
        // the hero already shows the stats row (brief: "split hero, headline, stats row"); a second dark band
        // repeated the same four numbers further down
        stats: () => null,
        about: () => <AboutBlock ctx={ctx} variant="split" className="bg-t-muted" />,
        gallery: () => <HomeGallery ctx={ctx} />,
        testimonials: () => <TestimonialsBlock ctx={ctx} variant="grid" columns={3} className={`bg-t-muted ${REVIEW_ROWS}`} />,
        faq: () => <FaqBlock ctx={ctx} variant="two-column" />,
        cta: () => <CtaBlock ctx={ctx} variant="split" />,
        // the split layout's map is lg:h-full and stretched down to the footer; keep it a 16:9 box
        contact: () => (
          <ContactBlock
            ctx={ctx}
            layout="split"
            formKey="contact"
            subjectOptions={SUBJECTS[ctx.lang === "ur" ? "ur" : "en"]}
            className="bg-t-muted lg:[&_div:has(>iframe)]:aspect-video! lg:[&_div:has(>iframe)]:h-auto!"
          />
        ),
      })}
    </>
  );
}

export const components: TemplateComponents = { Layout, Home };
