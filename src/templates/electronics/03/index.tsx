/**
 * electronics-03 "HomeVolt" (#1403) — Home appliances, solar and inverters; trust-first.
 * Brief: cream header with a teal logotype, prominent phone button and cart; split hero with the appliance image,
 * an installation badge card and a trust strip underneath; banner pitched as solar & inverter packages with a survey
 * CTA; features as service cards; warm neutral surfaces, teal CTAs, orange highlights.
 */
import * as React from "react";
import { ArrowRight, Phone, Plug, Sun, WashingMachine, Wrench } from "lucide-react";
import type { SiteContext, TemplateComponents, TemplateLayoutProps, TemplatePageProps } from "@/templates/types";
import { section } from "@/templates/types";
import { brandsSection, featuresSection, heroSection } from "@/templates/shared/sections";
import { bannerSection, collectionsSection, featuredProductsSection } from "@/templates/shared/packs";
import { renderOrdered } from "@/templates/shared/render";
import { Container, CtaButton, Icon, Img, SectionHeading, SmartLink, WhatsAppFloat, badgeLabel } from "@/templates/ui";
import { ls, t, ui, type Lang } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { AboutBlock, AnnouncementBar, CtaBlock, FaqBlock, PromoStrip, SiteFooter, SiteHeader, StatsBlock, TestimonialsBlock } from "@/modules/shared/ui";
import { CartButton, CartDrawer, EcommerceProviders, ProductGrid, type ProductDTO } from "@/modules/ecommerce/ui";
import { getProducts } from "@/modules/ecommerce/queries";
import { formatPhone } from "@/modules/shared/ui/contact-info";

async function loadProducts(ctx: SiteContext, mode: string, count: number): Promise<ProductDTO[]> {
  const take = Math.min(16, Math.max(4, Math.floor(Number(count) || 8)));
  if (mode === "newest") return (await getProducts(ctx.tenant.id, { sort: "newest", take })).items;
  // "featured" sort lists flagged products first and tops up with the rest, so the 4-column grid is never
  // left half empty when only a few products are marked featured.
  return (await getProducts(ctx.tenant.id, { sort: "featured", take })).items;
}

/*
 * The home product teaser shows complete rows only: ProductGrid is 2 columns on phones, 3 on tablets and 4 on
 * desktop, so e.g. 8 products leave 2 orphan cards on tablets. Cards past the last full row are hidden per
 * breakpoint ("View all products" sits right below). Class names are listed statically so Tailwind generates them.
 */
const HIDE_FROM_2: Record<number, string> = { 3: "max-sm:[&>*:nth-child(n+3)]:hidden", 5: "max-sm:[&>*:nth-child(n+5)]:hidden", 7: "max-sm:[&>*:nth-child(n+7)]:hidden", 9: "max-sm:[&>*:nth-child(n+9)]:hidden", 11: "max-sm:[&>*:nth-child(n+11)]:hidden", 13: "max-sm:[&>*:nth-child(n+13)]:hidden", 15: "max-sm:[&>*:nth-child(n+15)]:hidden" };
const HIDE_FROM_3: Record<number, string> = { 4: "sm:max-lg:[&>*:nth-child(n+4)]:hidden", 7: "sm:max-lg:[&>*:nth-child(n+7)]:hidden", 10: "sm:max-lg:[&>*:nth-child(n+10)]:hidden", 13: "sm:max-lg:[&>*:nth-child(n+13)]:hidden", 16: "sm:max-lg:[&>*:nth-child(n+16)]:hidden" };
const HIDE_FROM_4: Record<number, string> = { 5: "lg:[&>*:nth-child(n+5)]:hidden", 9: "lg:[&>*:nth-child(n+9)]:hidden", 13: "lg:[&>*:nth-child(n+13)]:hidden" };
function completeRows(n: number): string {
  // first hidden card index = full rows * columns + 1; nothing is hidden when that would empty the grid
  const from = (cols: number) => (n > cols && n % cols ? n - (n % cols) + 1 : 0);
  return cn(HIDE_FROM_2[from(2)], HIDE_FROM_3[from(3)], HIDE_FROM_4[from(4)]);
}

/** Latin "label" styling (uppercase + wide tracking); letter-spacing breaks Urdu Nastaliq joins, so Urdu gets plain text. */
function labelCase(lang: Lang, tracking: string): string {
  return lang === "ur" ? "" : cn("uppercase", tracking);
}

/** The brief's signature hero badge: installation support, the appliance store's key promise. */
const INSTALL_BADGE = ls("Installation included", "انسٹالیشن کی سہولت شامل");

/* ---------- Layout ---------- */
function Layout({ ctx, children }: TemplateLayoutProps) {
  const lc = { lang: ctx.lang };
  const phone = ctx.settings.contact.phone;
  return (
    <EcommerceProviders ctx={ctx}>
      <div className="flex min-h-screen flex-col bg-t-bg text-t-fg">
        <AnnouncementBar ctx={ctx} variant="primary" />
        <SiteHeader
          ctx={ctx}
          variant="light"
          cta={null}
          // Phones: the name wraps onto two tight lines instead of truncating to "HomeVolt Appli…" next to the call/cart/menu buttons.
          className="bg-t-muted/95 [&>div>a>span]:text-t-primary max-sm:[&>div>a>span]:line-clamp-2 max-sm:[&>div>a>span]:whitespace-normal max-sm:[&>div>a>span]:text-base max-sm:[&>div>a>span]:leading-[1.15] [&_nav_a]:font-medium [&_nav_a:hover]:bg-t-primary/10 [&_nav_a:hover]:text-t-primary"
          rightSlot={
            <>
              {phone ? (
                // Mobile: compact icon button, so the phone stays one tap away (brief: phone prominent in the header).
                <a href={`tel:${phone}`} aria-label={`${t(ui.callNow, ctx.lang)} ${formatPhone(phone)}`} className="inline-flex size-10 items-center justify-center rounded-[var(--t-radius)] border border-t-border bg-t-card text-t-primary transition hover:border-t-primary/60 sm:hidden">
                  <Phone className="size-4" aria-hidden="true" />
                </a>
              ) : null}
              {phone ? (
                <a href={`tel:${phone}`} className="hidden items-center gap-2 rounded-[var(--t-radius)] border border-t-border bg-t-card px-3 py-2 transition hover:border-t-primary/60 hover:shadow-sm sm:inline-flex">
                  <Phone className="size-4 text-t-primary" aria-hidden="true" />
                  <span className="leading-tight">
                    <span className={cn("block text-t-muted-fg", ctx.lang === "ur" ? "text-[11px]" : "text-[10px] uppercase tracking-wide")}>{t(ui.callNow, ctx.lang)}</span>
                    <span dir="ltr" className="font-heading block text-sm font-bold">{formatPhone(phone)}</span>
                  </span>
                </a>
              ) : null}
              <CartButton ctx={lc} mode="drawer" className="hover:bg-t-primary/10" />
            </>
          }
        />
        <main id="main" className="flex-1">{children}</main>
        <SiteFooter ctx={ctx} variant="dark" />
        <CartDrawer ctx={lc} />
        <WhatsAppFloat ctx={ctx} />
      </div>
    </EcommerceProviders>
  );
}

/* ---------- Hero: appliance split + trust strip ---------- */
function Hero({ ctx }: TemplatePageProps) {
  const h = section(ctx, heroSection);
  if (!h) return null;
  const lang = ctx.lang;
  const badges = h.badges ?? [];
  return (
    <section className="relative bg-t-muted">
      <Container className="grid items-center gap-12 py-16 lg:grid-cols-2 lg:py-20">
        <div className="t-fade-up">
          {t(h.eyebrow, lang) ? (
            <span className={cn("inline-flex items-center gap-2 rounded-full bg-t-primary/10 px-3.5 py-1.5 font-bold text-t-primary", lang === "ur" ? "text-sm" : "text-xs", labelCase(lang, "tracking-[0.15em]"))}>
              <Wrench className="size-3.5" aria-hidden="true" /> {t(h.eyebrow, lang)}
            </span>
          ) : null}
          <h1 className="font-heading mt-5 text-balance text-4xl font-extrabold leading-[1.08] tracking-tight sm:text-5xl">{t(h.title, lang)}</h1>
          <p className="mt-5 max-w-xl text-lg leading-8 text-t-muted-fg">{t(h.subtitle, lang)}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <CtaButton value={h.primaryCta} ctx={ctx} className="t-btn t-btn-primary" icon={<ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />} />
            <CtaButton value={h.secondaryCta} ctx={ctx} className="t-btn t-btn-outline text-t-primary" />
          </div>
        </div>
        {/*
          Tablets (sm to lg): the photo spans the text column's full width at 2:1 (like the banner), instead of a
          448px 4:3 photo centred under left-aligned copy.
        */}
        <div className="relative mx-auto w-full max-w-md sm:max-w-none">
          <Img src={h.image} alt="" priority className="aspect-[4/3] w-full rounded-[1.5rem] bg-t-card object-cover sm:max-lg:aspect-[2/1]" fallback={<WashingMachine className="size-20 text-t-primary/30" />} />
          {/* Floating installation card (brief signature). It no longer repeats badges[0], which the trust strip below already shows. */}
          <div className="absolute -bottom-5 start-4 flex items-center gap-3 rounded-[var(--t-radius)] bg-t-card p-4 shadow-lg">
            <span className="flex size-10 items-center justify-center rounded-full bg-t-accent text-t-accent-fg">
              <Wrench className="size-5" aria-hidden="true" />
            </span>
            <span className="font-heading text-sm font-bold">{t(INSTALL_BADGE, lang)}</span>
          </div>
        </div>
      </Container>
      {badges.length ? (
        <div className="border-y border-t-border bg-t-card">
          <Container>
            {/* A full 4-up grid only when there are 4+ badges; fewer sit as one centred row instead of leaving empty cells. */}
            <ul className={cn("gap-4 py-5", badges.length >= 4 ? "grid sm:grid-cols-2 lg:grid-cols-4" : "flex flex-col sm:flex-row sm:flex-wrap sm:justify-center sm:gap-x-16")}>
              {badges.map((b, i) => (
                <li key={i} className="flex items-center gap-3 text-sm font-semibold">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-t-primary/10 text-t-primary [&_svg]:size-4">
                    <Icon name={b.icon} />
                  </span>
                  <bdi>{badgeLabel(b.text, lang)}</bdi>
                </li>
              ))}
            </ul>
          </Container>
        </div>
      ) : null}
    </section>
  );
}

/* ---------- Collections: warm category cards ---------- */
function Collections({ ctx }: TemplatePageProps) {
  const d = section(ctx, collectionsSection);
  if (!d || !d.items.length) return null;
  const lang = ctx.lang;
  // 3, 6 or 9 tiles: a 3-up grid from tablets on, so no tile is left alone in a row
  const trio = d.items.length % 3 === 0;
  return (
    <section id="collections" className="py-16 sm:py-20">
      <Container>
        <SectionHeading eyebrow={d.eyebrow} title={d.title} lang={lang} />
        {/*
          Tablets: a 3-tile set sits as one row of stacked cards (photo on top) instead of 2 cards plus a half-empty
          full-width one. Other counts use 2 columns, where an odd last card spans the full row instead of sitting alone.
        */}
        <ul className={cn("grid gap-5", trio ? "sm:grid-cols-3" : "sm:grid-cols-2 sm:max-lg:[&>li:last-child:nth-child(odd)]:col-span-2", d.items.length >= 4 && !trio ? "lg:grid-cols-4" : "lg:grid-cols-3")}>
          {d.items.map((it, i) => {
            const sub = t(it.subtitle, lang);
            return (
              <li key={i}>
                <SmartLink href={it.href || "/shop"} ctx={ctx} className={cn("group flex h-full items-center gap-4 rounded-[var(--t-radius)] border border-t-border bg-t-card p-4 transition hover:border-t-primary hover:shadow-md", trio && "sm:max-lg:flex-col sm:max-lg:items-stretch sm:max-lg:gap-3")}>
                  <Img src={it.image} alt="" className={cn("size-20 shrink-0 rounded-[var(--t-radius)] bg-t-muted object-cover", trio && "sm:max-lg:aspect-[16/10] sm:max-lg:h-auto sm:max-lg:w-full")} fallback={<Plug className="size-7 text-t-primary/40" />} />
                  <div className="min-w-0">
                    <h3 className="font-heading text-base font-bold group-hover:text-t-primary">{t(it.title, lang)}</h3>
                    {sub ? <p className="mt-0.5 text-sm text-t-muted-fg">{sub}</p> : null}
                    <span className="mt-1.5 inline-flex items-center gap-1 text-sm font-semibold text-t-primary">
                      {t(ui.shop, lang)} <ArrowRight className="size-3.5 rtl:rotate-180" aria-hidden="true" />
                    </span>
                  </div>
                </SmartLink>
              </li>
            );
          })}
        </ul>
      </Container>
    </section>
  );
}

/* ---------- Featured products ---------- */
async function Products({ ctx }: TemplatePageProps) {
  const d = section(ctx, featuredProductsSection);
  if (!d) return null;
  const products = await loadProducts(ctx, d.mode, d.count);
  if (!products.length) return null;
  return (
    <section id="products" className="border-y border-t-border bg-t-muted py-16 sm:py-20">
      <Container>
        <SectionHeading eyebrow={d.eyebrow} title={d.title} lang={ctx.lang} />
        <ProductGrid products={products} ctx={ctx} showQuickAdd columns={4} className={completeRows(products.length)} />
        <div className="mt-10 text-center">
          <CtaButton value={d.cta} ctx={ctx} className="t-btn t-btn-primary" icon={<ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />} />
        </div>
      </Container>
    </section>
  );
}

/* ---------- Banner: solar & inverter lead capture ---------- */
function SolarBanner({ ctx }: TemplatePageProps) {
  const d = section(ctx, bannerSection);
  if (!d) return null;
  const lang = ctx.lang;
  const title = t(d.title, lang);
  if (!title) return null;
  const phone = ctx.settings.contact.phone;
  return (
    <section id="banner" className="py-16 sm:py-20">
      <Container>
        <div className={cn("grid items-center overflow-hidden rounded-[1.5rem] bg-t-secondary text-t-secondary-fg lg:grid-cols-[1.05fr_0.95fr]", d.align === "left" && "lg:[&>*:first-child]:order-2")}>
          {/* Below 360px: slimmer padding and button insets, so the Urdu "مفت سروے حاصل کریں" CTA (242px) stays on one line. */}
          <div className="relative overflow-hidden p-8 max-[359px]:p-6 max-[359px]:[&_.t-btn]:px-4 sm:p-12">
            <Sun className="pointer-events-none absolute -end-6 -top-6 size-40 text-t-accent/20" aria-hidden="true" />
            {t(d.eyebrow, lang) ? (
              <span className={cn("relative inline-flex items-center gap-2 rounded-full bg-t-accent px-3 py-1 font-bold text-t-accent-fg", lang === "ur" ? "text-sm" : "text-xs", labelCase(lang, "tracking-[0.18em]"))}>
                <Sun className="size-3.5" aria-hidden="true" /> {t(d.eyebrow, lang)}
              </span>
            ) : null}
            <h2 className="font-heading relative mt-4 text-balance text-3xl font-extrabold tracking-tight sm:text-4xl">{title}</h2>
            <p className="relative mt-4 max-w-lg opacity-85">{t(d.text, lang)}</p>
            <div className="relative mt-7 flex flex-wrap gap-3">
              <CtaButton value={d.cta} ctx={ctx} className="t-btn t-btn-accent font-bold" icon={<ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />} />
              {phone ? (
                <a href={`tel:${phone}`} className="t-btn t-btn-outline border-t-secondary-fg/40 text-t-secondary-fg hover:bg-t-secondary-fg/10">
                  <Phone className="size-4" aria-hidden="true" /> <span dir="ltr">{formatPhone(phone)}</span>
                </a>
              ) : null}
            </div>
          </div>
          <Img src={d.image} alt="" className="aspect-[16/10] h-full w-full object-cover sm:aspect-[2/1] lg:aspect-auto" fallback={<Sun className="size-16 text-t-accent/40" />} />
        </div>
      </Container>
    </section>
  );
}

/* ---------- Features: service cards ---------- */
function ServiceFeatures({ ctx }: TemplatePageProps) {
  const d = section(ctx, featuresSection);
  if (!d || !d.items.length) return null;
  const lang = ctx.lang;
  return (
    <section id="features" className="py-16 sm:py-20">
      <Container>
        <SectionHeading eyebrow={d.eyebrow} title={d.title} subtitle={d.subtitle} lang={lang} />
        <ul className={cn("grid gap-5", d.items.length >= 4 ? "sm:grid-cols-2 lg:grid-cols-4" : "sm:grid-cols-3")}>
          {d.items.map((it, i) => (
            // Phones: icon beside the text (compact service rows); from sm up: the stacked service card.
            <li key={i} className="flex h-full items-start gap-4 rounded-[1.25rem] border border-t-border bg-t-card p-5 transition hover:shadow-md sm:flex-col sm:gap-0 sm:p-6">
              <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-t-primary text-t-primary-fg sm:size-14 [&_svg]:size-5 sm:[&_svg]:size-6">
                <Icon name={it.icon} />
              </span>
              <div className="min-w-0">
                <h3 className="font-heading text-lg font-bold sm:mt-4">{t(it.title, lang)}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-t-muted-fg sm:mt-2">{t(it.text, lang)}</p>
              </div>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}

/* ---------- Brands: quiet name strip ---------- */
function BrandStrip({ ctx }: TemplatePageProps) {
  const d = section(ctx, brandsSection);
  if (!d || !d.logos.length) return null;
  const lang = ctx.lang;
  const title = t(d.title, lang);
  return (
    <section id="brands" className="border-y border-t-border bg-t-muted py-10">
      <Container>
        {/* a small label, but the section's heading (h2) so the strip is reachable by heading navigation */}
        {title ? <h2 className={cn("mb-5 text-center font-bold text-t-muted-fg", lang === "ur" ? "text-sm" : "text-xs", labelCase(lang, "tracking-[0.2em]"))}>{title}</h2> : null}
        <ul className="flex flex-wrap items-center justify-center gap-x-10 gap-y-5">
          {d.logos.map((l, i) => (
            <li key={i} className="flex h-10 items-center">
              {l.image ? (
                <Img src={l.image} alt={l.name} className="max-h-10 max-w-32 object-contain opacity-70 transition hover:opacity-100" />
              ) : (
                <span className="font-heading text-lg font-bold text-t-muted-fg">{l.name}</span>
              )}
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}

/* ---------- Home ---------- */
function Home({ ctx }: TemplatePageProps) {
  return (
    <>
      <Hero ctx={ctx} />
      {renderOrdered(ctx, {
        // the orange band is not a shared focus surface: the default teal ring is 1.9:1 on it, the accent ink is 5.6:1
        promo: () => <PromoStrip ctx={ctx} className="[--t-focus:var(--t-accent-fg)]" />,
        collections: () => <Collections ctx={ctx} />,
        featuredProducts: () => <Products ctx={ctx} />,
        banner: () => <SolarBanner ctx={ctx} />,
        features: () => <ServiceFeatures ctx={ctx} />,
        about: () => <AboutBlock ctx={ctx} variant="image-left" className="border-y border-t-border bg-t-muted [&_img]:rounded-[1.5rem]" />,
        brands: () => <BrandStrip ctx={ctx} />,
        stats: () => <StatsBlock ctx={ctx} variant="row" light className="py-14" />,
        testimonials: () => <TestimonialsBlock ctx={ctx} variant="carousel" className="bg-t-muted" />,
        faq: () => <FaqBlock ctx={ctx} variant="two-column" />,
        cta: () => <CtaBlock ctx={ctx} variant="split" className="bg-t-muted" />,
      })}
    </>
  );
}

export const components: TemplateComponents = { Layout, Home };
