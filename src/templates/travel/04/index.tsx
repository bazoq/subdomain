/**
 * travel-04 "JetSet" (#804)
 * Modern ticketing & visa, purple. White header with purple logo, pill nav and "Get a quote".
 * Gradient hero with a ticket-shaped search card (perforated edges via CSS mask) and a
 * badge/airline strip. Services as ticket-stub cards; packages as a snap carousel.
 * Rounded-xl, gradients, ticket motifs.
 */
import * as React from "react";
import Link from "next/link";
import { ArrowRight, Check, MapPin, Plane, Ticket } from "lucide-react";
import type { Service } from "@/generated/prisma/client";
import type { TemplateComponents, TemplateLayoutProps, TemplatePageProps } from "@/templates/types";
import { section } from "@/templates/types";
import { heroSection } from "@/templates/shared/sections";
import { destinationsSection, featuredPackagesSection, umrahSection } from "@/templates/shared/packs";
import { renderOrdered } from "@/templates/shared/render";
import { badgeLabel, Container, CtaButton, Icon, Img, SectionHeading, SmartLink, WhatsAppFloat } from "@/templates/ui";
import { t, ui, type LocalizedString } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { getServices } from "@/modules/shared/queries";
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
  SiteFooter,
  SiteHeader,
  StatsBlock,
  TestimonialsBlock,
  hasServicePrice,
  ServicePrice,
} from "@/modules/shared/ui";
import { PackageCard, PackageSearch, UmrahHighlights } from "@/modules/travel/ui";
import { getDestinations, getFeaturedPackages } from "@/modules/travel/queries";
import { SnapRow } from "./snap-row";

/**
 * Header overrides (the shared light header is kept):
 * - the header is opaque;
 * - the unlayered `.t-btn` beats `hidden md:inline-flex`, so "Get a Quote" leaked onto phones, wrapped onto
 *   2 lines and cut the brand to "JetSet Travel & To…"; it is hidden below md (the drawer has its own CTA);
 * - CTA and nav links never wrap.
 */
const HEADER_CLS =
  "bg-t-bg [&_a>span.font-heading]:text-t-primary [&_nav>a]:rounded-full [&_nav>a]:px-4 [&_nav>a]:whitespace-nowrap [&_nav>a[aria-current=page]]:bg-t-muted [&_a.t-btn]:rounded-full max-md:[&>div>div>.t-btn]:hidden! [&>div>div>.t-btn]:shrink-0 [&>div>div>.t-btn]:whitespace-nowrap";

/**
 * Contact-form subjects, localized (they were English in Urdu mode). Ticketing and visa lead (the brand), and Umrah
 * is listed because the hero and the Umrah band lead with it (the old list had only a generic "Package").
 */
const SUBJECTS = {
  en: ["Air ticket", "Visa", "Umrah / Hajj package", "Tour booking", "Hotel booking", "Other"],
  ur: ["ایئر ٹکٹ", "ویزا", "عمرہ / حج پیکج", "ٹور بکنگ", "ہوٹل بکنگ", "دیگر"],
};

/* ---------- Layout ---------- */
function Layout({ ctx, children }: TemplateLayoutProps) {
  return (
    <div className="flex min-h-screen flex-col bg-t-bg">
      <AnnouncementBar ctx={ctx} variant="primary" />
      <SiteHeader
        ctx={ctx}
        variant="light"
        cta={{ label: ui.getQuote, href: "/contact" }}
        className={HEADER_CLS}
      />
      <main id="main" className="flex-1">{children}</main>
      <SiteFooter ctx={ctx} variant="dark" />
      <WhatsAppFloat ctx={ctx} />
    </div>
  );
}

/* ---------- Ticket shell: perforated edges via CSS mask ---------- */
/**
 * The notches sit at `--notch-y` (default: the vertical middle). When a ticket stacks on small screens its callers set
 * `--notch-y` to the dashed divider between stub and body, so the notches mark the tear line instead of biting into
 * the body text or the inputs.
 */
const TICKET_MASK =
  "radial-gradient(circle at 0 var(--notch-y, 50%), transparent 13px, #000 14px), radial-gradient(circle at 100% var(--notch-y, 50%), transparent 13px, #000 14px)";

function TicketShell({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={cn("bg-t-card text-t-fg shadow-2xl", className)} style={{ WebkitMaskImage: TICKET_MASK, maskImage: TICKET_MASK, WebkitMaskComposite: "source-in", maskComposite: "intersect" }}>
      {children}
    </div>
  );
}

/* ---------- Hero ---------- */
async function Hero({ ctx }: TemplatePageProps) {
  const h = section(ctx, heroSection);
  if (!h) return null;
  const lang = ctx.lang;
  const dests = await getDestinations(ctx.tenant.id);
  return (
    <section className="relative overflow-hidden bg-gradient-to-br from-t-primary via-t-primary to-t-secondary text-t-primary-fg">
      <div className="pointer-events-none absolute -end-24 -top-24 size-96 rounded-full bg-t-accent/30 blur-3xl" aria-hidden="true" />
      <div className="pointer-events-none absolute -start-24 bottom-0 size-80 rounded-full bg-t-primary-fg/10 blur-3xl" aria-hidden="true" />
      {/* tighter on phones: 80px above the copy and 80px between the photo and the search ticket kept the ticket
          below the fold at 390 */}
      <Container className="relative grid items-center gap-10 pb-10 pt-14 sm:gap-12 sm:py-20 lg:grid-cols-[1.1fr_1fr] lg:py-28">
        <div className="t-fade-up">
          {t(h.eyebrow, lang) ? (
            <span className="inline-flex items-center gap-2 rounded-full bg-t-primary-fg/15 px-3 py-1 text-xs font-bold uppercase tracking-widest backdrop-blur rtl:tracking-normal">
              <Plane className="size-3.5" aria-hidden="true" /> {t(h.eyebrow, lang)}
            </span>
          ) : null}
          <h1 className="font-heading mt-5 text-balance text-4xl font-extrabold leading-[1.05] tracking-tight sm:text-5xl lg:text-6xl">{t(h.title, lang)}</h1>
          <p className="mt-5 max-w-xl text-lg leading-8 text-t-primary-fg/85">{t(h.subtitle, lang)}</p>
          {/* px-5 on phones: at 390 the two pills were 4px too wide for one row and "Get a quote" dropped onto its own line */}
          <div className="mt-8 flex flex-wrap gap-3">
            <CtaButton value={h.primaryCta} ctx={ctx} className="t-btn t-btn-accent rounded-full max-sm:px-5" icon={<ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />} />
            <CtaButton value={h.secondaryCta} ctx={ctx} className="t-btn t-btn-outline rounded-full text-t-primary-fg max-sm:px-5" />
          </div>
        </div>
        <div className="relative">
          {/* 2:1 on tablets: a full-width 4:3 photo was 540px tall at 768 and pushed the search ticket below the fold;
              16:10 on phones for the same reason (the boarding-pass search is the hero's job) */}
          <Img src={h.image} loading="eager" fetchPriority="high" alt="" className="aspect-[16/10] w-full rounded-[var(--t-radius)] object-cover shadow-2xl ring-4 ring-t-primary-fg/20 sm:aspect-[2/1] lg:aspect-[4/3]" fallback={<Plane className="size-16 opacity-40" />} />
        </div>
      </Container>
      {/* ticket-shaped search card: side by side only from lg (at 768 the stub squeezed the destination input to
          "Any destir"); stacked, the notches sit on the dashed tear line under the 72px stub */}
      <Container className="relative pb-6">
        <TicketShell className="flex flex-col max-lg:[--notch-y:72px] lg:flex-row">
          <div className="flex h-[72px] items-center gap-3 border-b border-dashed border-t-border px-6 lg:h-auto lg:w-auto lg:shrink-0 lg:border-b-0 lg:border-e lg:py-4">
            <TicketIcon />
            <div className="whitespace-nowrap text-xs font-bold uppercase tracking-widest text-t-muted-fg rtl:tracking-normal">
              <span className="block text-t-primary">{lang === "ur" ? "بورڈنگ پاس" : "Boarding pass"}</span>
              {t(ui.search, lang)}
            </div>
          </div>
          <div className="flex-1 p-4">
            <PackageSearch ctx={ctx} destinations={dests} variant="plain" className="max-w-none [&_button]:rounded-full" />
          </div>
        </TicketShell>
      </Container>
      {/* badge / airline strip */}
      {h.badges?.length ? (
        <div className="relative border-t border-t-primary-fg/15 bg-t-secondary/40 backdrop-blur">
          <Container className="flex flex-wrap items-center justify-center gap-x-8 gap-y-2 py-3 text-sm font-semibold uppercase tracking-widest text-t-primary-fg/85 rtl:tracking-normal">
            {h.badges.map((b, i) => (
              <span key={i} className="flex items-center gap-2">
                <Icon name={b.icon} className="size-4 text-t-accent" /> <bdi>{badgeLabel(b.text, lang)}</bdi>
              </span>
            ))}
          </Container>
        </div>
      ) : null}
    </section>
  );
}

function TicketIcon() {
  return (
    <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-t-primary/10 text-t-primary">
      <Ticket className="size-5" aria-hidden="true" />
    </span>
  );
}

/* ---------- Signature: services as ticket stubs ---------- */
function StubCard({ s, ctx }: { s: Service; ctx: TemplatePageProps["ctx"] }) {
  const lang = ctx.lang;
  const feats = asLocalizedList(s.features).slice(0, 3);
  return (
    <Link href={`/services/${s.slug}`} className="group block h-full">
      {/* stacked on phones: the notches sit on the stub/body tear line (60px stub + 1px border) */}
      <TicketShell className="flex h-full flex-col border border-t-border transition max-sm:[--notch-y:61px] group-hover:shadow-xl sm:flex-row">
        <div className="flex h-[60px] items-center justify-center bg-t-primary text-t-primary-fg sm:h-auto sm:w-20 sm:shrink-0 sm:p-4 [&_svg]:size-7">
          <Icon name={s.icon ?? undefined} />
        </div>
        <div className="flex flex-1 flex-col border-t border-dashed border-t-border p-5 sm:border-s sm:border-t-0">
          <h3 className="font-heading text-lg font-bold group-hover:text-t-primary">{t(s.name as LocalizedString, lang)}</h3>
          <p className="mt-1 line-clamp-2 text-sm text-t-muted-fg">{t(s.summary as LocalizedString, lang)}</p>
          {feats.length ? (
            <ul className="mt-3 space-y-1 text-xs text-t-muted-fg">
              {feats.map((f, i) => (
                <li key={i} className="flex items-center gap-1.5">
                  <Check className="size-3 shrink-0 text-t-accent" aria-hidden="true" /> {t(f, lang)}
                </li>
              ))}
            </ul>
          ) : null}
          <div className="mt-auto flex items-center justify-between gap-3 pt-4 text-sm font-semibold text-t-primary">
            {/* ServicePrice: the note sits on its own line (a long "From Rs 5,000 · service fee, excl. embassy fee" wrapped
                a lone "fee" on phones) and amount and note are bidi-isolated in Urdu */}
            {hasServicePrice(s) ? <ServicePrice service={s} lang={lang} stacked className="min-w-0" /> : <span className="min-w-0">{t(ui.readMore, lang)}</span>}
            <ArrowRight className="size-4 shrink-0 transition group-hover:translate-x-1 rtl:rotate-180 rtl:group-hover:-translate-x-1" aria-hidden="true" />
          </div>
        </div>
      </TicketShell>
    </Link>
  );
}

async function Services({ ctx }: TemplatePageProps) {
  const h = ctx.sections.services?.data as (HeadingData & { count?: number }) | undefined;
  const rows = await getServices(ctx.tenant.id, { take: h?.count || 6 });
  if (!rows.length) return null;
  return (
    <section id="services" className="bg-t-muted py-16 sm:py-20">
      <Container>
        <SectionHeading eyebrow={h?.eyebrow} title={h?.title ?? ui.services} subtitle={h?.subtitle} lang={ctx.lang} />
        {/* centred wrapping rows: 4 services in 3 columns left an orphan card, so counts that divide by 2 but not
            by 3 use 2 per row; any other remainder is centred instead of hanging at the start */}
        <div className="flex flex-wrap justify-center gap-5">
          {rows.map((s) => (
            <div key={s.id} className={cn("w-full md:w-[calc(50%-0.625rem)]", rows.length % 3 !== 0 && rows.length % 2 === 0 ? "" : "lg:w-[calc((100%-2.5rem)/3)]")}>
              <StubCard s={s} ctx={ctx} />
            </div>
          ))}
        </div>
      </Container>
    </section>
  );
}

/* ---------- Packages: snap carousel ---------- */
async function Packages({ ctx }: TemplatePageProps) {
  const fp = section(ctx, featuredPackagesSection);
  if (!fp) return null;
  const items = await getFeaturedPackages(ctx.tenant.id, fp.count || 6);
  if (!items.length) return null;
  return (
    <section id="packages" className="overflow-hidden py-16 sm:py-20">
      <Container>
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <SectionHeading eyebrow={fp.eyebrow} title={fp.title} align="left" lang={ctx.lang} className="mb-0" />
          <CtaButton value={fp.cta} ctx={ctx} className="t-btn t-btn-outline rounded-full text-t-primary" icon={<ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />} />
        </div>
        {/* scroll-padding matches the phone bleed padding, or snap-start pinned the first card to the screen edge;
            prev/next buttons make the row usable with a mouse */}
        <SnapRow
          className="no-scrollbar -mx-4 flex snap-x snap-mandatory scroll-px-4 gap-5 overflow-x-auto px-4 pb-4 sm:mx-0 sm:scroll-px-0 sm:px-0"
          prevLabel={ctx.lang === "ur" ? "پچھلے پیکجز" : "Previous packages"}
          nextLabel={ctx.lang === "ur" ? "اگلے پیکجز" : "Next packages"}
          rtl={ctx.lang === "ur"}
        >
          {/* The price line never breaks and the footer row may wrap: on the narrow carousel cards (82% of a phone) the
              fixed-width "View package" squeezed the price into "Rs / 245,000" at 320 and "245,000 روپے / سے شروع" at
              390 Urdu. Now the link drops under the price instead when both do not fit. */}
          {items.map((p) => (
            <PackageCard key={p.id} pkg={p} ctx={ctx} className="w-[82%] shrink-0 snap-start sm:w-80 [&_.justify-between]:flex-wrap [&_.justify-between]:gap-y-1 [&_p.font-heading]:whitespace-nowrap" />
          ))}
        </SnapRow>
      </Container>
    </section>
  );
}

/* ---------- Destinations: pill grid ---------- */
function Destinations({ ctx }: TemplatePageProps) {
  const d = section(ctx, destinationsSection);
  if (!d || !d.items?.length) return null;
  return (
    // muted band: packages, destinations and the Umrah section were three white sections in a row, which read as
    // one long stretch with ~250px of blank space between the carousel and this heading
    <section id="destinations" className="bg-t-muted py-16 sm:py-20">
      <Container>
        <SectionHeading eyebrow={d.eyebrow} title={d.title} lang={ctx.lang} />
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {d.items.map((it, i) => (
            <li key={i}>
              <SmartLink href={it.href || "/packages"} ctx={ctx} className="group flex items-center gap-4 rounded-full border border-t-border bg-t-card p-2 pe-5 transition hover:border-t-primary hover:shadow-md">
                <Img src={it.image} alt="" className="size-16 shrink-0 rounded-full object-cover" fallback={<MapPin className="size-6 text-t-primary" aria-hidden="true" />} />
                <span className="min-w-0">
                  <span className="font-heading block truncate font-bold group-hover:text-t-primary">{t(it.name, ctx.lang)}</span>
                  {t(it.note, ctx.lang) ? <span className="block truncate text-xs text-t-muted-fg">{t(it.note, ctx.lang)}</span> : null}
                </span>
              </SmartLink>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}

/* ---------- Umrah: gradient ticket ---------- */
function Umrah({ ctx }: TemplatePageProps) {
  const u = section(ctx, umrahSection);
  if (!u) return null;
  const lang = ctx.lang;
  return (
    <section id="umrah" className="py-16 sm:py-20">
      <Container>
        {/* no grid gap and an h-full image: the image stopped ~20px short of the card bottom, leaving a gradient strip */}
        <div className="grid overflow-hidden rounded-[var(--t-radius)] bg-gradient-to-r from-t-secondary to-t-primary text-t-primary-fg lg:grid-cols-2 rtl:bg-gradient-to-l">
          <div className="p-8 sm:p-12">
            <h2 className="font-heading text-3xl font-bold sm:text-4xl">{t(u.title, lang)}</h2>
            <p className="mt-4 text-t-primary-fg/85">{t(u.text, lang)}</p>
            {u.points?.length ? (
              <ul className="mt-6 space-y-2">
                {u.points.map((p, i) => (
                  <li key={i} className="flex items-center gap-2 text-sm">
                    <Check className="size-4 shrink-0 text-t-accent" aria-hidden="true" /> {t(p.text, lang)}
                  </li>
                ))}
              </ul>
            ) : null}
            <div className="mt-8">
              <CtaButton value={u.cta} ctx={ctx} className="t-btn t-btn-accent rounded-full" />
            </div>
          </div>
          {/* The photo fills its cell instead of sizing it: a portrait photo at its natural ratio made the band ~810px
              tall at 1440 (~440px of empty gradient under the copy) and ~480px tall under the copy on phones. Phones and
              tablets get a fixed landscape box; from lg the row height follows the copy. */}
          <div className="relative aspect-[16/10] sm:aspect-[2/1] lg:aspect-auto lg:min-h-80">
            <Img src={u.image} alt="" className="absolute inset-0 size-full object-cover object-[50%_60%]" fallback={<Icon name="Moon" className="size-14 opacity-40" />} />
          </div>
        </div>
      </Container>
      {/* id={null}: nested inside this section's own #umrah, a second id="umrah" would duplicate it.
          showHeading={false}: the band above is the heading; the shared "Umrah with peace of mind" heading and
          subtitle repeated it word for word right underneath */}
      <UmrahHighlights ctx={ctx} id={null} showHeading={false} showPackages={false} className="pb-0 pt-6 sm:pb-0 sm:pt-8" />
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
        services: () => <Services ctx={ctx} />,
        features: () => <FeaturesBlock ctx={ctx} variant="grid" columns={4} />,
        process: () => <ProcessBlock ctx={ctx} variant="steps" className="bg-t-muted" />,
        // white band: the default muted one merged process, stats and about into one long lavender slab
        stats: () => <StatsBlock ctx={ctx} variant="cards" className="bg-t-bg" />,
        about: () => <AboutBlock ctx={ctx} variant="split" className="bg-t-muted" />,
        gallery: () => <GalleryBlock ctx={ctx} variant="grid" columns={4} />,
        testimonials: () => <TestimonialsBlock ctx={ctx} variant="carousel" className="bg-t-muted" />,
        faq: () => <FaqBlock ctx={ctx} variant="two-column" />,
        cta: () => <CtaBlock ctx={ctx} variant="card" />,
        contact: () => (
          <ContactBlock
            ctx={ctx}
            layout="split"
            formKey="contact"
            subjectOptions={SUBJECTS[ctx.lang === "ur" ? "ur" : "en"]}
            // no map override: the shared split layout now gives the map only the height left under the form, so it
            // lines up with the hours table (the old forced 16:9 box ran ~250px past the left column)
            className="bg-t-muted"
          />
        ),
      })}
    </>
  );
}

export const components: TemplateComponents = { Layout, Home };
