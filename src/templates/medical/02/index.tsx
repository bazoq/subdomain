/**
 * medical-02 "Sehat Store" (#1502) — Friendly green wellness pharmacy.
 * Brief: green rounded header with pill nav, a WhatsApp order button and prescription upload; soft hero with a big
 * rounded photo and friendly headline; wellness categories as pastel rounded tiles; prescription block as a card
 * with icon steps; rounded pastel green bands, amber highlights.
 */
import * as React from "react";
import Link from "next/link";
import { ArrowRight, FileHeart, HeartHandshake, Leaf, Pill, ShieldCheck, Sparkles, Truck } from "lucide-react";
import type { SiteContext, TemplateComponents, TemplateLayoutProps, TemplatePageProps } from "@/templates/types";
import { section } from "@/templates/types";
import { heroSection } from "@/templates/shared/sections";
import { bannerSection, collectionsSection, featuredProductsSection, prescriptionCtaSection } from "@/templates/shared/packs";
import { renderOrdered } from "@/templates/shared/render";
import { badgeLabel, Container, CtaButton, Icon, Img, SectionHeading, SmartLink, WhatsAppFloat } from "@/templates/ui";
import { t, ui } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { AboutBlock, AnnouncementBar, CtaBlock, FaqBlock, FeaturesBlock, PromoStrip, SiteFooter, SiteHeader, StatsBlock, TestimonialsBlock } from "@/modules/shared/ui";
import { CartButton, CartDrawer, EcommerceProviders, ProductCard, ProductGrid, sui, type ProductCardProps, type ProductDTO } from "@/modules/ecommerce/ui";
import { getProducts } from "@/modules/ecommerce/queries";

/** Remap the dark surface to the primary green so the header renders green (tokens only). */
const GREEN_BAND = { "--t-dark": "var(--t-primary)", "--t-dark-fg": "var(--t-primary-fg)" } as React.CSSProperties;
const PASTELS = ["bg-t-muted", "bg-t-accent/25", "bg-t-primary/10", "bg-t-card"];
const STEP_ICONS = [FileHeart, ShieldCheck, Truck, HeartHandshake];
/* Prescription points sit on a white card, so the white "bg-t-card" pastel would leave the 4th point without a tile. */
const POINT_PASTELS = ["bg-t-muted", "bg-t-accent/25", "bg-t-primary/10", "bg-t-secondary/10"];

async function loadProducts(ctx: SiteContext, mode: string, count: number): Promise<ProductDTO[]> {
  const take = Math.min(16, Math.max(4, Math.floor(Number(count) || 8)));
  // "featured" sort lists flagged products first and tops up with the rest, so the 4-column grid is not
  // left half-empty when only one or two products are marked featured.
  return (await getProducts(ctx.tenant.id, { sort: mode === "newest" ? "newest" : "featured", take })).items;
}

/* ---------- Layout ---------- */
function Layout({ ctx, children }: TemplateLayoutProps) {
  const lc = { lang: ctx.lang };
  return (
    <EcommerceProviders ctx={ctx}>
      <div className="flex min-h-screen flex-col bg-t-bg text-t-fg">
        <AnnouncementBar ctx={ctx} variant="accent" />
        <div className="contents" style={GREEN_BAND}>
          <SiteHeader
            ctx={ctx}
            variant="dark"
            cta={null}
            /* Pill nav (brief): rounded links, the active one sits on a deeper green pill. White text on the primary
               green is only ~5:1, so every white tint (the old white/15 active pill: 3.8:1, white/20 hover: 3.5:1)
               fell below AA; the pills darken the bar with the secondary green instead (active ~7:1, hover ~6:1).
               Scoped to the desktop nav (header > div > nav): in the white drawer the pill hid the current link.
               On phones the brand name drops to text-lg and may wrap onto two lines instead of being cut to
               "Sehat Medical S..." by the language, prescription, cart and menu buttons. Below 360px the language
               switch moves to the drawer only (it is repeated there), so the name still fits. */
            className="[&>div>nav_a]:rounded-full [&>div>nav_a]:font-semibold [&>div>nav_a:not([aria-current]):hover]:bg-t-secondary/35 [&>div>nav_a[aria-current=page]]:bg-t-secondary/60 [&>div>nav_a[aria-current=page]]:text-t-dark-fg [&>div>a:first-child>span]:max-sm:line-clamp-2 [&>div>a:first-child>span]:max-sm:text-lg [&>div>a:first-child>span]:max-sm:leading-tight [&>div>a:first-child>span]:max-sm:whitespace-normal max-[359px]:[&>div>div>a:first-child]:hidden"
            rightSlot={
              <>
                {/* `.t-btn` sets display itself, so plain `hidden` lost and both buttons squeezed the brand off
                   phones. WhatsApp shows from lg (the floating button covers phones and tablets); the prescription
                   button is icon-only below md and on 1024-1279px, where the nav needs the room. Its pill and the cart's hover
                   darken the bar (secondary green) instead of the white tint, which put the white label under AA. */}
                <SmartLink href="whatsapp" ctx={ctx} className="t-btn t-btn-accent shrink-0 whitespace-nowrap rounded-full px-4 py-2 text-sm font-bold max-lg:hidden!">
                  {t(sui.orderOnWhatsApp, ctx.lang)}
                </SmartLink>
                <Link
                  href="/upload-prescription"
                  title={t(ui.uploadPrescription, ctx.lang)}
                  className="t-btn shrink-0 whitespace-nowrap rounded-full border border-t-dark-fg/40 bg-t-secondary/40 px-3 py-2 text-sm font-semibold text-t-dark-fg hover:bg-t-secondary/70 max-md:size-10 max-md:gap-0! max-md:p-0! lg:max-xl:size-10 lg:max-xl:gap-0! lg:max-xl:p-0!"
                >
                  <FileHeart className="size-4" aria-hidden="true" />
                  <span className="max-md:sr-only lg:max-xl:sr-only">{t(ui.uploadPrescription, ctx.lang)}</span>
                </Link>
                <CartButton ctx={lc} mode="drawer" className="hover:bg-t-secondary/40" />
              </>
            }
          />
        </div>
        <main id="main" className="flex-1">{children}</main>
        <SiteFooter ctx={ctx} variant="dark" />
        <CartDrawer ctx={lc} />
        <WhatsAppFloat ctx={ctx} />
      </div>
    </EcommerceProviders>
  );
}

/* ---------- Hero ---------- */
function Hero({ ctx }: TemplatePageProps) {
  const h = section(ctx, heroSection);
  if (!h) return null;
  const lang = ctx.lang;
  // an emptied badge ({ en: "" }) is dropped instead of rendering an empty pill
  const badges = (h.badges ?? []).filter((b) => badgeLabel(b.text, lang));
  return (
    <section className="relative overflow-hidden bg-t-muted">
      {/* side by side from md: stacked at tablet width the photo sat centred under the copy and pushed the promo strip ~770px down */}
      <Container className="grid items-center gap-12 py-16 md:grid-cols-[1.15fr_0.85fr] md:gap-8 lg:grid-cols-2 lg:gap-12 lg:py-24">
        <div className="t-fade-up">
          {t(h.eyebrow, lang) ? (
            <span className="inline-flex items-center gap-2 rounded-full bg-t-card px-4 py-1.5 text-sm font-bold text-t-primary shadow-sm">
              <Leaf className="size-4" aria-hidden="true" /> {t(h.eyebrow, lang)}
            </span>
          ) : null}
          <h1 className="font-heading mt-5 text-balance text-4xl font-extrabold leading-[1.1] tracking-tight text-t-secondary sm:text-5xl md:text-4xl lg:text-5xl rtl:leading-[1.6] rtl:tracking-normal">{t(h.title, lang)}</h1>
          <p className="mt-5 max-w-xl text-lg leading-8 text-t-muted-fg">{t(h.subtitle, lang)}</p>
          {/* phones and the md split (text column ~410px): both CTAs full width so the stacked pair lines up instead of two ragged pill widths */}
          <div className="mt-8 flex flex-wrap gap-3 max-sm:[&>a]:w-full md:max-lg:[&>a]:w-full">
            <CtaButton value={h.primaryCta} ctx={ctx} className="t-btn t-btn-primary rounded-full font-bold" icon={<ArrowRight className="size-4 rtl:rotate-180" />} />
            <CtaButton value={h.secondaryCta} ctx={ctx} className="t-btn t-btn-outline rounded-full font-bold text-t-primary" />
          </div>
          {badges.length ? (
            <ul className="mt-9 flex flex-wrap gap-2.5">
              {badges.map((b, i) => (
                <li key={i} className={cn("inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-sm font-bold text-t-secondary", PASTELS[(i + 1) % PASTELS.length])}>
                  <span className="text-t-primary [&_svg]:size-4">
                    <Icon name={b.icon} />
                  </span>
                  <bdi>{badgeLabel(b.text, lang)}</bdi>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
        <div className="relative mx-auto w-full max-w-md md:max-w-none">
          <div className="absolute -inset-2 rotate-2 sm:-inset-4 rounded-[2.5rem] bg-t-accent/30" aria-hidden="true" />
          <Img src={h.image} alt="" priority className="relative aspect-[4/3] w-full rounded-[2rem] bg-t-card object-cover" fallback={<Pill className="size-20 text-t-primary/30" />} />
        </div>
      </Container>
    </section>
  );
}

/* ---------- Collections: pastel wellness tiles ---------- */
function WellnessTiles({ ctx }: TemplatePageProps) {
  const d = section(ctx, collectionsSection);
  if (!d || !d.items.length) return null;
  const lang = ctx.lang;
  return (
    <section id="collections" className="py-16 sm:py-20">
      <Container>
        <SectionHeading eyebrow={d.eyebrow} title={d.title} lang={lang} />
        {/* centred wrapping rows: 3, 5 or 6 tiles never leave an empty slot hugging one side */}
        <ul className="flex flex-wrap justify-center gap-4 sm:gap-6">
          {d.items.map((it, i) => {
            const sub = t(it.subtitle, lang);
            return (
              <li key={i} className="w-[calc((100%-1rem)/2)] sm:w-[calc((100%-1.5rem)/2)] lg:w-[calc((100%-4.5rem)/4)]">
                <SmartLink
                  href={it.href || "/shop"}
                  ctx={ctx}
                  className={cn("group flex h-full flex-col overflow-hidden rounded-[1.75rem] border border-t-border transition hover:-translate-y-1 hover:shadow-lg", PASTELS[i % PASTELS.length])}
                >
                  {it.image ? (
                    <Img src={it.image} alt="" className="aspect-[4/3] w-full object-cover" />
                  ) : (
                    <div className="flex aspect-[4/3] items-center justify-center">
                      <span className="flex size-20 items-center justify-center rounded-full bg-t-card text-t-primary shadow-sm transition group-hover:scale-110">
                        <Sparkles className="size-8" aria-hidden="true" />
                      </span>
                    </div>
                  )}
                  <div className="p-5">
                    <h3 className="font-heading text-base font-extrabold text-t-secondary sm:text-lg">{t(it.title, lang)}</h3>
                    {/* secondary ink, not muted-fg: muted-fg on the amber and green pastels was ~4.1:1 */}
                    {sub ? <p className="mt-1 text-sm text-t-secondary/85">{sub}</p> : null}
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
    <section id="products" className="bg-t-muted py-16 sm:py-20">
      <Container>
        <SectionHeading eyebrow={d.eyebrow} title={d.title} lang={ctx.lang} />
        {/* the list is topped up with non-featured products, so a "Featured" badge on only some cards is noise here;
            the card style comes from this template's ProductCard (ShopCard below). No column classes of our own: the
            grid's count-aware columns give the default 8 cards 2 columns on tablets and 4 on desktop, and switch to 3
            columns for an owner count of 6 or 9 instead of leaving a short last row. */}
        <ProductGrid products={products} ctx={ctx} showQuickAdd hideFeaturedBadge columns={4} />
        <div className="mt-10 text-center">
          <CtaButton value={d.cta} ctx={ctx} className="t-btn t-btn-primary rounded-full font-bold" icon={<ArrowRight className="size-4 rtl:rotate-180" />} />
        </div>
      </Container>
    </section>
  );
}

/* ---------- Prescription CTA: soft card with icon steps ---------- */
function PrescriptionCard({ ctx }: TemplatePageProps) {
  const d = section(ctx, prescriptionCtaSection);
  if (!d) return null;
  const lang = ctx.lang;
  const points = d.points ?? [];
  return (
    <section id="prescription" className="py-10 sm:py-14">
      <Container>
        <div className="rounded-[2rem] border border-t-border bg-t-card p-6 shadow-sm sm:p-12">
          <div className="grid gap-10 lg:grid-cols-[0.95fr_1.05fr] lg:items-center">
            <div>
              <span className="flex size-14 items-center justify-center rounded-full bg-t-primary/10 text-t-primary">
                <FileHeart className="size-7" aria-hidden="true" />
              </span>
              <h2 className="font-heading mt-5 text-3xl font-extrabold tracking-tight text-t-secondary sm:text-4xl rtl:leading-[1.7] rtl:tracking-normal">{t(d.title, lang)}</h2>
              <p className="mt-4 max-w-lg text-t-muted-fg">{t(d.text, lang)}</p>
              <div className="mt-7">
                <CtaButton value={d.cta} ctx={ctx} className="t-btn t-btn-primary rounded-full font-bold" icon={<ArrowRight className="size-4 rtl:rotate-180" />} />
              </div>
            </div>
            {points.length ? (
              <ul className="grid gap-4 sm:grid-cols-2">
                {points.map((p, i) => {
                  const I = STEP_ICONS[i % STEP_ICONS.length];
                  return (
                    /* an odd last point spans both columns instead of leaving an empty cell beside it */
                    /* phones: icon beside the text so the stacked cards stay compact */
                    <li key={i} className={cn("flex items-center gap-4 rounded-[1.5rem] p-4 sm:flex-col sm:items-start sm:gap-3 sm:p-5 sm:last:odd:col-span-2", POINT_PASTELS[i % POINT_PASTELS.length])}>
                      <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-t-card text-t-primary shadow-sm">
                        <I className="size-5" aria-hidden="true" />
                      </span>
                      <span className="text-sm font-bold leading-snug text-t-secondary rtl:leading-loose">{t(p.text, lang)}</span>
                    </li>
                  );
                })}
              </ul>
            ) : null}
          </div>
        </div>
      </Container>
    </section>
  );
}

/* ---------- Banner ---------- */
function Banner({ ctx }: TemplatePageProps) {
  const d = section(ctx, bannerSection);
  if (!d) return null;
  const lang = ctx.lang;
  const title = t(d.title, lang);
  if (!title) return null;
  return (
    <section id="banner" className="py-10 sm:py-14">
      <Container>
        <div className={cn("grid items-center gap-8 overflow-hidden rounded-[2rem] bg-t-secondary p-6 text-t-secondary-fg sm:p-12 lg:grid-cols-2", d.align === "left" && "lg:[&>*:first-child]:order-2")}>
          <div>
            {t(d.eyebrow, lang) ? <span className="inline-block rounded-full bg-t-accent px-3 py-1 text-xs font-extrabold uppercase tracking-wide text-t-accent-fg rtl:text-sm rtl:tracking-normal">{t(d.eyebrow, lang)}</span> : null}
            <h2 className="font-heading mt-4 text-balance text-3xl font-extrabold tracking-tight sm:text-4xl rtl:mt-7 rtl:leading-[1.7] rtl:tracking-normal">{title}</h2>
            <p className="mt-4 max-w-lg opacity-85">{t(d.text, lang)}</p>
            <div className="mt-7">
              <CtaButton value={d.cta} ctx={ctx} className="t-btn t-btn-accent rounded-full font-bold" icon={<ArrowRight className="size-4 rtl:rotate-180" />} />
            </div>
          </div>
          {/* faint tile behind the photo so a slow image does not leave a blank half on the dark band */}
          <Img src={d.image} alt="" className="aspect-[4/3] w-full rounded-[1.5rem] bg-t-dark-fg/10 object-cover" fallback={<Leaf className="size-16 opacity-40" />} />
        </div>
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
        collections: () => <WellnessTiles ctx={ctx} />,
        featuredProducts: () => <Products ctx={ctx} />,
        prescriptionCta: () => <PrescriptionCard ctx={ctx} />,
        banner: () => <Banner ctx={ctx} />,
        /* phones: one column of compact rows, icon beside the title and text (it spans both rows). The shared block
           now puts short items 2 per row from 360px, which squeezed these rows into ~100px text columns. */
        features: () => (
          <FeaturesBlock
            ctx={ctx}
            variant="grid"
            columns={4}
            className="bg-t-muted [&_li]:rounded-[1.5rem] [&_li>span:first-child]:rounded-full max-sm:[&_ul]:grid-cols-1 max-sm:[&_ul]:gap-4 max-sm:[&_li]:grid max-sm:[&_li]:grid-cols-[auto_1fr] max-sm:[&_li]:gap-x-4 max-sm:[&_li]:p-5 max-sm:[&_li>span:first-child]:row-span-2 max-sm:[&_li_h3]:mt-0 max-sm:[&_li_p]:mt-1"
          />
        ),
        about: () => <AboutBlock ctx={ctx} variant="image-left" className="[&_img]:rounded-[2rem]" />,
        /* Deep-green band (theme dark = secondary) with translucent rounded cards: amber numbers and white labels
           stay readable. On the lighter primary green the amber values dropped to ~2:1 contrast. */
        stats: () => <StatsBlock ctx={ctx} variant="cards" light className="[&_.t-card]:rounded-[1.5rem]" />,
        testimonials: () => <TestimonialsBlock ctx={ctx} variant="carousel" className="bg-t-muted [&_figure]:rounded-[1.5rem]" />,
        faq: () => <FaqBlock ctx={ctx} variant="accordion" />,
        cta: () => <CtaBlock ctx={ctx} variant="card" className="bg-t-muted [&>div>div]:rounded-[2rem]" />,
      })}
    </>
  );
}

/* ---------- Product card (home grid, /shop, /shop/c/*, "You may also like") ---------- */
/** The shared card with this template's softer 1.5rem corners and the price above the Add button on every card
 *  (the shared card puts them side by side from 16rem), so the shop pages match the home grid. */
function ShopCard(props: ProductCardProps) {
  if (props.layout === "list" || props.layout === "minimal") return <ProductCard {...props} />;
  return <ProductCard {...props} className={cn("rounded-[1.5rem] [&_.mt-auto]:flex-col [&_.mt-auto]:items-start", props.className)} />;
}

export const components: TemplateComponents = { Layout, Home, ProductCard: ShopCard };
