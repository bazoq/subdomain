/**
 * sports-05 "Court Club" (#1005) — Racket sports and team kits, clean.
 * Brief: white header with navy nav and a neon "Team kits" button; split hero with a neon accent shape behind the
 * image and two CTAs; banner pitched as custom team kits with a quote CTA; brands marquee; clean navy/neon grid
 * with rounded-lg cards.
 */
import * as React from "react";
import Link from "next/link";
import { ArrowRight, Shirt, Users } from "lucide-react";
import type { SiteContext, TemplateComponents, TemplateLayoutProps, TemplatePageProps } from "@/templates/types";
import { section } from "@/templates/types";
import { heroSection, statsSection } from "@/templates/shared/sections";
import { bannerSection, collectionsSection, featuredProductsSection } from "@/templates/shared/packs";
import { renderOrdered } from "@/templates/shared/render";
import { Container, CtaButton, Icon, Img, SectionHeading, SmartLink, WhatsAppFloat, badgeLabel } from "@/templates/ui";
import { ls, t, ui } from "@/lib/i18n";
import { StatValue, sectionData } from "@/modules/shared/ui/section-blocks";
import type { StatsData } from "@/modules/shared/ui/section-types";
import { cn } from "@/lib/utils";
import { AboutBlock, AnnouncementBar, BrandsMarquee, CtaBlock, FaqBlock, FeaturesBlock, PromoStrip, SiteFooter, SiteHeader, TestimonialsBlock } from "@/modules/shared/ui";
import { CartButton, CartDrawer, EcommerceProviders, ProductGrid, type ProductDTO } from "@/modules/ecommerce/ui";
import { getProducts } from "@/modules/ecommerce/queries";

const TEAM_KITS = ls("Team kits", "ٹیم کٹس");

/**
 * Letter-spaced uppercase eyebrow pills. In Urdu the tracking is dropped (it breaks Nastaliq joins) and the text is
 * one step larger with a taller line, because 12px Nastaliq was cramped and clipped inside the pill.
 */
const EYEBROW = "text-xs font-bold uppercase tracking-[0.18em] rtl:text-sm rtl:leading-7 rtl:tracking-normal";

/**
 * Opaque white header (the shared light header is translucent, which let content show through it).
 * The closed drawer panel sits just off-screen and its shadow-2xl bled a grey band along the screen edge on phones
 * (right in English, left in Urdu), so the shadow is only kept while the drawer is open.
 * The navy header-bar copy of the drawer CTA is hidden (the neon rightSlot button is the bar version).
 */
const HEADER_CLS =
  "bg-t-bg [&>div>div>a.t-btn-primary]:hidden! [&_#mobile-nav[aria-hidden=true]_[role=dialog]]:shadow-none [&>div>a>span]:text-t-secondary [&_nav_a]:font-semibold [&_nav_a]:text-t-secondary [&_nav_a:hover]:bg-t-muted [&_nav_a:hover]:text-t-primary";

/**
 * Testimonials: centred wrapping rows (1 / 2 / 3 per row), so 5 reviews give 3 + 2 centred instead of a last row with
 * an empty slot. The cards' h-full is reset to auto so they stretch to equal height within a row (100% of the
 * auto-height flex line fell back to content height). The stars use navy, because the neon accent is unreadable on the
 * white cards.
 */
const TESTIMONIALS_CLS =
  "[&>div>.grid]:flex [&>div>.grid]:flex-wrap [&>div>.grid]:justify-center [&>div>.grid>*]:h-auto [&>div>.grid>*]:w-full sm:[&>div>.grid>*]:w-[calc((100%-1.25rem)/2)] lg:[&>div>.grid>*]:w-[calc((100%-2.5rem)/3)] [&_span[role=img]]:text-t-primary";

async function loadProducts(ctx: SiteContext, mode: string, count: number): Promise<ProductDTO[]> {
  const take = Math.min(16, Math.max(4, Math.floor(Number(count) || 8)));
  // The "featured" sort lists flagged products first and tops up from the catalogue, so the grid is never half empty.
  const items = (await getProducts(ctx.tenant.id, { sort: mode === "newest" ? "newest" : "featured", take })).items;
  // Trim to full rows of 4 (desktop) / 2 (phones and tablets) when there are enough products.
  return items.length >= 4 ? items.slice(0, items.length - (items.length % 4)) : items;
}

/* ---------- Layout ---------- */
function Layout({ ctx, children }: TemplateLayoutProps) {
  const lc = { lang: ctx.lang };
  return (
    <EcommerceProviders ctx={ctx}>
      <div className="flex min-h-screen flex-col bg-t-bg text-t-fg">
        <AnnouncementBar ctx={ctx} variant="dark" />
        <SiteHeader
          ctx={ctx}
          variant="light"
          /* the CTA only feeds the mobile drawer (phones had no Team kits entry); its bar copy is hidden in HEADER_CLS
             because the neon rightSlot button below is the desktop version */
          cta={{ label: TEAM_KITS, href: "/#banner" }}
          className={HEADER_CLS}
          rightSlot={
            <>
              {/* "/#banner" so the button also works from inner pages; max-sm:hidden! beats the unlayered .t-btn display */}
              <Link href="/#banner" className="t-btn t-btn-accent shrink-0 whitespace-nowrap px-4 py-2 text-sm font-bold max-sm:hidden!">
                <Shirt className="size-4" aria-hidden="true" /> {t(TEAM_KITS, ctx.lang)}
              </Link>
              <CartButton ctx={lc} mode="drawer" />
            </>
          }
        />
        <main id="main" className="flex-1">{children}</main>
        <SiteFooter ctx={ctx} variant="primary" />
        <CartDrawer ctx={lc} />
        <WhatsAppFloat ctx={ctx} />
      </div>
    </EcommerceProviders>
  );
}

/* ---------- Hero: split with a neon shape behind the image ---------- */
function Hero({ ctx }: TemplatePageProps) {
  const h = section(ctx, heroSection);
  if (!h) return null;
  const lang = ctx.lang;
  // Label first, then drop emptied badges ({ en: "" } is truthy and would render a lone icon).
  const badges = (h.badges ?? []).map((b) => ({ icon: b.icon, label: badgeLabel(b.text, lang) })).filter((b) => b.label);
  return (
    <section className="relative overflow-hidden bg-t-bg">
      <Container className="grid items-center gap-12 py-16 lg:grid-cols-2 lg:py-20">
        <div className="t-fade-up">
          {t(h.eyebrow, lang) ? <span className={cn("inline-block rounded-full bg-t-accent px-3.5 py-1.5 text-t-accent-fg", EYEBROW)}>{t(h.eyebrow, lang)}</span> : null}
          <h1 className="font-heading mt-6 text-balance text-4xl font-extrabold leading-[1.05] tracking-tight text-t-secondary sm:text-5xl lg:text-6xl rtl:mt-10 rtl:leading-[1.6] rtl:tracking-normal">{t(h.title, lang)}</h1>
          {/* Urdu: extra room above and below the h1, whose tall Nastaliq ascenders/descenders touched the pill and subtitle.
              text-balance: without it the last word sat alone on the second line ("match" / "جائیں") */}
          <p className="mt-5 max-w-xl text-lg leading-8 text-t-muted-fg rtl:mt-7 rtl:leading-9">{t(h.subtitle, lang)}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <CtaButton value={h.primaryCta} ctx={ctx} className="t-btn t-btn-primary" icon={<ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />} />
            <CtaButton value={h.secondaryCta} ctx={ctx} className="t-btn t-btn-outline text-t-primary" />
          </div>
          {badges.length ? (
            <ul className="mt-9 flex flex-wrap gap-x-7 gap-y-3">
              {badges.map((b, i) => (
                <li key={i} className="flex items-center gap-2 text-sm font-semibold text-t-secondary">
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-t-muted text-t-primary [&_svg]:size-4" aria-hidden="true">
                    <Icon name={b.icon} />
                  </span>
                  <bdi>{b.label}</bdi>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
        <div className="relative mx-auto w-full max-w-md sm:max-w-xl lg:max-w-none">
          <div className="absolute -end-6 -top-6 size-48 rounded-full bg-t-accent" aria-hidden="true" />
          <div className="absolute -bottom-6 -start-6 h-32 w-32 rounded-[var(--t-radius)] bg-t-primary/10" aria-hidden="true" />
          {/* 4:5 portrait on phones; 4:3 landscape on tablets, where the stacked portrait made a ~1100px tall hero;
              square on desktop so the split hero fits the first screen. bg-t-muted fills the frame while the photo is
              still downloading (on a slow connection the hero was a white hole next to the neon shapes). */}
          <Img src={h.image} alt="" priority className="relative aspect-[4/5] w-full rounded-[2rem] bg-t-muted object-cover sm:aspect-[4/3] lg:aspect-square" fallback={<Users className="size-16 text-t-primary/30" aria-hidden="true" />} />
        </div>
      </Container>
    </section>
  );
}

/* ---------- Collections: clean cards with a neon rule ---------- */
function Collections({ ctx }: TemplatePageProps) {
  const d = section(ctx, collectionsSection);
  if (!d || !d.items.length) return null;
  const lang = ctx.lang;
  return (
    <section id="collections" className="py-16 sm:py-20">
      <Container>
        <SectionHeading eyebrow={d.eyebrow} title={d.title} lang={lang} />
        {/* exactly 3 tiles go 3-up from sm: in 2 columns the third tile sat alone on a second row on tablets */}
        <ul className={cn("grid gap-6", d.items.length === 3 ? "sm:grid-cols-3" : cn("sm:grid-cols-2", d.items.length >= 4 ? "lg:grid-cols-4" : "lg:grid-cols-3"))}>
          {d.items.map((it, i) => {
            const sub = t(it.subtitle, lang);
            return (
              <li key={i}>
                <SmartLink href={it.href || "/shop"} ctx={ctx} className="group flex h-full flex-col overflow-hidden rounded-[var(--t-radius)] bg-t-muted transition hover:shadow-lg">
                  <Img src={it.image} alt="" className="aspect-[16/9] w-full object-cover sm:aspect-[4/3]" fallback={<Shirt className="size-10 text-t-primary/30" aria-hidden="true" />} />
                  <div className="flex flex-1 flex-col p-5">
                    <h3 className="font-heading text-lg font-extrabold text-t-secondary">{t(it.title, lang)}</h3>
                    {sub ? <p className="mt-1 text-sm text-t-muted-fg">{sub}</p> : null}
                    <span className="mt-4 block h-1 w-10 rounded-full bg-t-accent transition-all group-hover:w-20" aria-hidden="true" />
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

/* ---------- Featured products: clean minimal grid ---------- */
async function Products({ ctx }: TemplatePageProps) {
  const d = section(ctx, featuredProductsSection);
  if (!d) return null;
  const products = await loadProducts(ctx, d.mode, d.count);
  if (!products.length) return null;
  return (
    <section id="products" className="border-y border-t-border bg-t-muted py-16 sm:py-20">
      <Container>
        <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
          <SectionHeading eyebrow={d.eyebrow} title={d.title} lang={ctx.lang} align="left" className="mb-0" />
          <CtaButton value={d.cta} ctx={ctx} className="t-btn t-btn-primary" icon={<ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />} />
        </div>
        {/* Rows are trimmed to multiples of 4, so: 2 columns on small tablets (the grid's default 3 left an orphan row) and
            4 from md (2 columns of ~340px squares made the section about 2,000px tall at 768). Fewer than 4 products keep
            the shared grid's own column choice. The minimal cards have no quick-add button, so no showQuickAdd. */}
        {/* the "featured" list is topped up with other products, so the default all-featured check would leave a
            "Featured" badge on most cards of a section that is itself the featured list */}
        <ProductGrid products={products} ctx={ctx} layout="minimal" columns={4} hideFeaturedBadge={d.mode !== "newest"} className={products.length >= 4 ? "sm:grid-cols-2 md:grid-cols-4" : undefined} />
      </Container>
    </section>
  );
}

/* ---------- Banner: custom team kits, lead CTA ---------- */
function TeamKitsBanner({ ctx }: TemplatePageProps) {
  const d = section(ctx, bannerSection);
  if (!d) return null;
  const lang = ctx.lang;
  const title = t(d.title, lang);
  if (!title) return null;
  return (
    <section id="banner" className="py-16 sm:py-20">
      <Container>
        <div className={cn("relative grid items-center gap-8 overflow-hidden rounded-[2rem] bg-t-secondary p-6 text-t-secondary-fg sm:p-12 lg:grid-cols-[1.05fr_0.95fr]", d.align === "left" && "lg:[&>*:first-child]:order-2")}>
          {/* Blue glow instead of a 25% neon fill (it turned muddy olive on navy); smaller on phones, where it sat behind the title */}
          <div className="absolute -end-20 -top-20 size-40 rounded-full bg-t-primary/60 sm:-end-16 sm:-top-16 sm:size-56" aria-hidden="true" />
          <div className="relative">
            {t(d.eyebrow, lang) ? (
              <span className={cn("inline-flex items-center gap-2 rounded-full bg-t-accent px-3 py-1 text-t-accent-fg", EYEBROW)}>
                <Users className="size-3.5" aria-hidden="true" /> {t(d.eyebrow, lang)}
              </span>
            ) : null}
            <h2 className="font-heading mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl rtl:mt-11 rtl:leading-[1.7] rtl:tracking-normal">{title}</h2>
            <p className="mt-4 max-w-lg opacity-85 rtl:mt-6 rtl:leading-8">{t(d.text, lang)}</p>
            <div className="mt-7 flex flex-wrap gap-3">
              <CtaButton value={d.cta} ctx={ctx} className="t-btn t-btn-accent font-bold" icon={<ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />} />
              <SmartLink href="/shop" ctx={ctx} className="t-btn t-btn-outline border-t-secondary-fg/40 text-t-secondary-fg hover:bg-t-secondary-fg/10">
                {t(ui.shop, lang)}
              </SmartLink>
            </div>
          </div>
          <div className="relative">
            {/* 16:9 while the banner is stacked on tablets (a full-width 4:3 photo dwarfed the copy); 4:3 in the desktop split */}
            <Img src={d.image} alt="" className="aspect-[4/3] w-full rounded-[1.5rem] bg-t-secondary-fg/10 object-cover sm:aspect-[16/9] lg:aspect-[4/3]" fallback={<Shirt className="size-14 opacity-40" aria-hidden="true" />} />
          </div>
        </div>
      </Container>
    </section>
  );
}

/* ---------- Stats: navy band with outlined cards and neon numbers ---------- */
function StatCards({ ctx }: TemplatePageProps) {
  const d = sectionData<StatsData>(ctx, statsSection);
  if (!d || !d.items.length) return null;
  return (
    <section id="stats" className="bg-t-dark py-16 text-t-dark-fg">
      <Container>
        {/* Own cards instead of StatsBlock "cards light": its bg-white/5 loses to the unlayered .t-card, which left
            white cards with neon numbers and white labels (unreadable). */}
        <dl className={cn("grid gap-4 sm:gap-6", d.items.length >= 4 ? "grid-cols-2 lg:grid-cols-4" : "grid-cols-2 sm:grid-cols-3")}>
          {d.items.map((it, i) => (
            <div key={i} className="flex flex-col-reverse rounded-[var(--t-radius)] border border-t-dark-fg/10 bg-t-dark-fg/5 p-6 text-center">
              {/* Urdu labels one step larger: 14px Nastaliq under the 36px figures was hard to read */}
              <dt className="mt-1 text-sm text-t-dark-fg/70 rtl:mt-2 rtl:text-base">{t(it.label, ctx.lang)}</dt>
              <dd className="font-heading text-3xl font-extrabold tracking-tight text-t-accent sm:text-4xl">
                <StatValue value={it.value} lang={ctx.lang} />
              </dd>
            </div>
          ))}
        </dl>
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
        promo: () => <PromoStrip ctx={ctx} />,
        collections: () => <Collections ctx={ctx} />,
        featuredProducts: () => <Products ctx={ctx} />,
        banner: () => <TeamKitsBanner ctx={ctx} />,
        features: () => <FeaturesBlock ctx={ctx} variant="grid" columns={4} className="[&_li>span:first-child]:bg-t-accent [&_li>span:first-child]:text-t-accent-fg" />,
        about: () => <AboutBlock ctx={ctx} variant="split" className="border-y border-t-border bg-t-muted" />,
        brands: () => <BrandsMarquee ctx={ctx} />,
        stats: () => <StatCards ctx={ctx} />,
        testimonials: () => <TestimonialsBlock ctx={ctx} variant="grid" columns={3} className={TESTIMONIALS_CLS} />,
        faq: () => <FaqBlock ctx={ctx} variant="accordion" className="border-t border-t-border bg-t-muted" />,
        /* navy wash over a desaturated photo keeps the band on brand: a plain 90% navy wash still let the red seed photo
           tint the band maroon-purple, so the overlay also greyscales what is behind it. While the photo loads or if it
           fails, the shared split card shows its own bg-t-dark (navy in this theme), not a wash over the white page. */
        cta: () => <CtaBlock ctx={ctx} variant="split" overlayClassName="bg-t-secondary/85 backdrop-grayscale" />,
      })}
    </>
  );
}

export const components: TemplateComponents = { Layout, Home };
