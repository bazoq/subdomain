/**
 * gifts-02 "Noor Hampers" (#502) — Premium hampers, Eid & corporate.
 * Brief: emerald header with gold logotype, nav right and an outlined "Corporate orders" button; dark emerald
 * hero with gold serif headline, hamper image in a gold-bordered frame and trust badges; banner pitched as
 * "Corporate & bulk gifting" with a lead CTA; gold divider ornaments; formal, symmetric, gold hairlines, emerald footer.
 */
import * as React from "react";
import { ArrowRight, Gift, Package } from "lucide-react";
import type { SiteContext, TemplateComponents, TemplateLayoutProps, TemplatePageProps } from "@/templates/types";
import { section } from "@/templates/types";
import { heroSection } from "@/templates/shared/sections";
import { bannerSection, collectionsSection, featuredProductsSection } from "@/templates/shared/packs";
import { renderOrdered } from "@/templates/shared/render";
import { badgeLabel, Container, CtaButton, Icon, Img, SmartLink, WhatsAppFloat } from "@/templates/ui";
import { ls, t, type LocalizedString } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { AboutBlock, AnnouncementBar, CtaBlock, FaqBlock, FeaturesBlock, GalleryBlock, PromoStrip, SiteFooter, SiteHeader, StatsBlock, TestimonialsBlock } from "@/modules/shared/ui";
import { CartButton, CartDrawer, EcommerceProviders, ProductGrid, type ProductDTO } from "@/modules/ecommerce/ui";
import { getProducts } from "@/modules/ecommerce/queries";
import { getGallery } from "@/modules/shared/queries";

const CORPORATE = ls("Corporate orders", "کارپوریٹ آرڈرز");

/*
 * The gold accent is too light for small text on the white / mint sections (~2:1), so eyebrows there use a
 * deepened gold (accent mixed with black, ~5:1). The `!` is needed on the shared blocks because `.t-eyebrow`
 * sets its colour outside Tailwind's utilities layer.
 */
const GOLD_TEXT = "[color:color-mix(in_srgb,var(--t-accent)_60%,black)]";
// The wide tracking is Latin-only: letter-spacing breaks the joins of Urdu script.
const BLOCK_EYEBROW = "[&_.t-eyebrow]:[color:color-mix(in_srgb,var(--t-accent)_60%,black)]! [&_.t-eyebrow]:tracking-[0.3em] rtl:[&_.t-eyebrow]:tracking-normal";
/*
 * Shared-block headings match the template's own FormalHeading: semibold, slightly tracked serif (normal spacing
 * in Urdu), and the centred ones get the gold rule-diamond-rule ornament underneath. They are targeted through
 * SectionHeading's stable `t-section-title` hook. The ornament is an SVG mask filled with the accent colour, so a
 * tenant's custom accent still applies. Class strings stay literal (no interpolation) so Tailwind can detect them.
 */
const BLOCK_HEAD = cn(
  BLOCK_EYEBROW,
  "[&_.t-section-title]:font-semibold [&_.t-section-title]:tracking-wide rtl:[&_.t-section-title]:tracking-normal",
  "[&_.mx-auto.text-center>.t-section-title]:after:mx-auto [&_.mx-auto.text-center>.t-section-title]:after:mt-5 [&_.mx-auto.text-center>.t-section-title]:after:block [&_.mx-auto.text-center>.t-section-title]:after:h-3 [&_.mx-auto.text-center>.t-section-title]:after:w-40 [&_.mx-auto.text-center>.t-section-title]:after:bg-t-accent [&_.mx-auto.text-center>.t-section-title]:after:content-['']",
  "[&_.mx-auto.text-center>.t-section-title]:after:[mask:url(data:image/svg+xml,%3Csvg%20xmlns=%27http://www.w3.org/2000/svg%27%20viewBox=%270%200%20160%2012%27%3E%3Cpath%20d=%27M0,5.5h64v1H0zM96,5.5h64v1H96zM80,0.5l5.5,5.5-5.5,5.5-5.5-5.5z%27/%3E%3C/svg%3E)_center/contain_no-repeat]",
);
/*
 * The closing CtaBlock renders its own h2 (no SectionHeading), which was bold and untracked with no ornament: give it
 * the same formal heading and gold ornament as every other section heading.
 */
const CTA_HEAD = cn(
  "[&_h2]:font-semibold [&_h2]:tracking-wide [&_h2]:text-balance rtl:[&_h2]:tracking-normal",
  "[&_h2]:after:mx-auto [&_h2]:after:mt-5 [&_h2]:after:block [&_h2]:after:h-3 [&_h2]:after:w-40 [&_h2]:after:bg-t-accent [&_h2]:after:content-['']",
  "[&_h2]:after:[mask:url(data:image/svg+xml,%3Csvg%20xmlns=%27http://www.w3.org/2000/svg%27%20viewBox=%270%200%20160%2012%27%3E%3Cpath%20d=%27M0,5.5h64v1H0zM96,5.5h64v1H96zM80,0.5l5.5,5.5-5.5,5.5-5.5-5.5z%27/%3E%3C/svg%3E)_center/contain_no-repeat]",
);
// Template-owned eyebrows: small caps in English, a readable size for Nastaliq in Urdu.
const EYEBROW = "text-xs font-bold uppercase tracking-[0.3em] rtl:text-sm rtl:tracking-normal";

async function loadProducts(ctx: SiteContext, mode: string, count: number): Promise<ProductDTO[]> {
  // Whole rows of 4 so the formal, symmetric grid never ends with empty slots.
  const take = Math.min(16, Math.max(4, Math.round((Number(count) || 8) / 4) * 4));
  // "featured" ordering lists featured products first and tops up with the rest, so a shop with only a few
  // featured items still fills the rows.
  return (await getProducts(ctx.tenant.id, { sort: mode === "newest" ? "newest" : "featured", take })).items;
}

/* gold ornament: rule — diamond — rule */
function GoldRule({ className }: { className?: string }) {
  return (
    <div className={cn("flex items-center justify-center gap-3", className)} aria-hidden="true">
      <span className="h-px w-16 bg-t-accent" />
      <span className="size-2 rotate-45 bg-t-accent" />
      <span className="h-px w-16 bg-t-accent" />
    </div>
  );
}

function FormalHeading({ eyebrow, title, light, lang }: { eyebrow?: LocalizedString | string; title?: { en: string; ur?: string }; light?: boolean; lang: "en" | "ur" }) {
  const ttl = t(title, lang);
  const eb = t(eyebrow, lang);
  if (!ttl && !eb) return null;
  return (
    <div className="mx-auto mb-12 max-w-2xl text-center">
      {eb ? <span className={cn(EYEBROW, light ? "text-t-accent" : GOLD_TEXT)}>{eb}</span> : null}
      {ttl ? <h2 className={cn("font-heading mt-3 text-3xl font-semibold tracking-wide rtl:tracking-normal sm:text-4xl", light ? "text-t-dark-fg" : "text-t-fg")}>{ttl}</h2> : null}
      <GoldRule className="mt-5" />
    </div>
  );
}

/* ---------- Layout ---------- */
function Layout({ ctx, children }: TemplateLayoutProps) {
  const lc = { lang: ctx.lang };
  const bannerHref = section(ctx, bannerSection)?.cta?.href || "/contact";
  return (
    <EcommerceProviders ctx={ctx}>
      <div className="flex min-h-screen flex-col bg-t-bg text-t-fg">
        <AnnouncementBar ctx={ctx} variant="accent" />
        <SiteHeader
          ctx={ctx}
          variant="dark"
          cta={null}
          /* gold logotype (smaller and tighter on phones so "NOOR HAMPERS" is not truncated next to the language
             switch, cart and menu); active desktop nav link in gold on the emerald bar */
          className="[&>div>a>span]:text-lg [&>div>a>span]:uppercase [&>div>a>span]:tracking-[0.08em] [&>div>a>span]:text-t-accent max-[359px]:[&>div>a>span]:text-[0.9375rem] max-[359px]:[&>div>a>span]:tracking-normal sm:[&>div>a>span]:text-xl sm:[&>div>a>span]:tracking-[0.18em] lg:[&>div>a>span]:text-2xl [&>div>nav_a[aria-current=page]]:text-t-accent"
          rightSlot={
            <>
              {/* the wrapper carries the breakpoint: `.t-btn` sets display outside the utilities layer, so `hidden`
                  on the button itself is ignored and it squeezed the logotype on phones */}
              <span className="hidden md:inline-flex">
                <SmartLink href={bannerHref} ctx={ctx} className="t-btn t-btn-outline whitespace-nowrap px-4 py-2 text-sm text-t-accent">
                  {t(CORPORATE, ctx.lang)}
                </SmartLink>
              </span>
              <CartButton ctx={lc} mode="drawer" className="hover:bg-t-dark-fg/10" />
            </>
          }
        />
        <div className="h-px w-full bg-gradient-to-r from-transparent via-t-accent to-transparent" aria-hidden="true" />
        <main id="main" className="flex-1">{children}</main>
        {/* gold logotype in the footer too, matching the header */}
        <SiteFooter ctx={ctx} variant="dark" className="border-t-2 border-t-accent [&_a>span.font-heading]:uppercase [&_a>span.font-heading]:tracking-[0.12em] [&_a>span.font-heading]:text-t-accent" />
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
  return (
    <section className="relative overflow-hidden bg-t-dark text-t-dark-fg">
      <Container className="grid items-center gap-14 py-20 lg:grid-cols-2 lg:py-28">
        <div className="text-center lg:text-start">
          {t(h.eyebrow, lang) ? (
            <span className={cn("inline-flex items-center gap-3 text-t-accent", EYEBROW)}>
              <span className="h-px w-8 bg-t-accent" aria-hidden="true" />
              {t(h.eyebrow, lang)}
              <span className="h-px w-8 bg-t-accent" aria-hidden="true" />
            </span>
          ) : null}
          <h1 className="font-heading mt-6 text-4xl font-semibold leading-[1.15] text-balance tracking-wide rtl:tracking-normal text-t-accent sm:text-5xl xl:text-6xl">{t(h.title, lang)}</h1>
          <p className="mx-auto mt-6 max-w-xl text-lg leading-8 text-t-dark-fg/75 lg:mx-0">{t(h.subtitle, lang)}</p>
          <div className="mt-8 flex flex-wrap justify-center gap-3 lg:justify-start">
            <CtaButton value={h.primaryCta} ctx={ctx} className="t-btn t-btn-accent" icon={<ArrowRight className="size-4 rtl:rotate-180" />} />
            <CtaButton value={h.secondaryCta} ctx={ctx} className="t-btn t-btn-outline text-t-accent" />
          </div>
          {h.badges?.length ? (
            <ul className="mt-10 flex flex-wrap justify-center gap-x-8 gap-y-3 lg:justify-start">
              {h.badges.map((b, i) => (
                <li key={i} className="flex items-center gap-2 text-sm text-t-dark-fg/80">
                  <span className="text-t-accent [&_svg]:size-4">
                    <Icon name={b.icon} />
                  </span>
                  {badgeLabel(b.text, lang)}
                </li>
              ))}
            </ul>
          ) : null}
        </div>
        {/* narrower than the column on phones so the offset gold frame and corner diamonds are not clipped */}
        <div className="relative mx-auto w-[calc(100%-2.5rem)] max-w-md">
          <div className="absolute -inset-4 border border-t-accent/50" aria-hidden="true" />
          <div className="absolute -inset-2 border border-t-accent" aria-hidden="true" />
          {["-start-5 -top-5", "-end-5 -top-5", "-start-5 -bottom-5", "-end-5 -bottom-5"].map((pos) => (
            <span key={pos} className={cn("absolute size-2.5 rotate-45 bg-t-accent", pos)} aria-hidden="true" />
          ))}
          <Img src={h.image} alt="" priority className="relative aspect-square w-full object-cover" fallback={<Gift className="size-20 text-t-accent/50" />} />
        </div>
      </Container>
      <div className="absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-t-accent to-transparent" aria-hidden="true" />
    </section>
  );
}

/* ---------- Collections ---------- */
function Collections({ ctx }: TemplatePageProps) {
  const d = section(ctx, collectionsSection);
  if (!d || !d.items.length) return null;
  const lang = ctx.lang;
  const n = d.items.length;
  /* The formal grid never ends on an orphan tile: three tiles share one row from sm up (a single column of
     landscape tiles on phones), even counts go two-up on phones (four → 2×2, then one row of four on desktop). */
  const three = n === 3;
  const grid = three ? "sm:grid-cols-3" : n % 2 === 0 ? cn("grid-cols-2", n >= 4 && "lg:grid-cols-4") : "sm:grid-cols-2 lg:grid-cols-3";
  return (
    <section id="collections" className="py-16 sm:py-24">
      <Container>
        <FormalHeading eyebrow={d.eyebrow} title={d.title} lang={lang} />
        <ul className={cn("grid gap-4 sm:gap-6", grid)}>
          {d.items.map((it, i) => {
            const sub = t(it.subtitle, lang);
            return (
              <li key={i}>
                <SmartLink href={it.href || "/shop"} ctx={ctx} className="group block text-center">
                  {/* overflow-hidden keeps the hover zoom inside the gold frame */}
                  <div className="overflow-hidden border border-t-accent/60 p-2 transition group-hover:border-t-accent">
                    <Img
                      src={it.image}
                      alt=""
                      className={cn("w-full object-cover transition duration-500 group-hover:scale-[1.02]", three ? "aspect-[4/3] sm:aspect-square" : "aspect-square")}
                      fallback={<Package className="size-12 text-t-accent/60" />}
                    />
                  </div>
                  <h3 className="font-heading mt-4 text-base font-semibold sm:text-lg uppercase tracking-wide rtl:tracking-normal text-t-fg group-hover:text-t-primary">{t(it.title, lang)}</h3>
                  {sub ? <p className="mt-1 text-sm text-t-muted-fg">{sub}</p> : null}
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
    <section id="products" className="border-y border-t-border bg-t-muted py-16 sm:py-24">
      <Container>
        <FormalHeading eyebrow={d.eyebrow} title={d.title} lang={ctx.lang} />
        {/* rows of 4 on desktop, 2 below lg: the shared 3-up tablet step left 8 products as 3 + 3 + 2 */}
        <ProductGrid products={products} ctx={ctx} showQuickAdd columns={4} className="sm:grid-cols-2 lg:grid-cols-4 [&_article]:border-t-2 [&_article]:[border-top-color:var(--t-accent)]" />
        <div className="mt-12 text-center">
          <CtaButton value={d.cta} ctx={ctx} className="t-btn t-btn-primary" icon={<ArrowRight className="size-4 rtl:rotate-180" />} />
        </div>
      </Container>
    </section>
  );
}

/* ---------- Corporate & bulk gifting banner ---------- */
function CorporateBanner({ ctx }: TemplatePageProps) {
  const d = section(ctx, bannerSection);
  if (!d) return null;
  const lang = ctx.lang;
  const title = t(d.title, lang);
  if (!title) return null;
  return (
    <section id="banner" className="py-16 sm:py-24">
      <Container>
        <div className="border border-t-accent p-2">
          <div className={cn("grid items-center gap-8 border border-t-accent/40 bg-t-dark text-t-dark-fg lg:grid-cols-2", d.align === "left" && "lg:[&>*:first-child]:order-2")}>
            {/* no bottom padding below lg: the grid gap already separates the CTA from the stacked image */}
            <div className="px-8 pt-10 text-center sm:px-12 sm:pt-12 lg:p-12 lg:text-start">
              {t(d.eyebrow, lang) ? <span className={cn(EYEBROW, "text-t-accent")}>{t(d.eyebrow, lang)}</span> : null}
              <h2 className="font-heading mt-3 text-3xl font-semibold tracking-wide rtl:tracking-normal sm:text-4xl">{title}</h2>
              <GoldRule className="mt-5 justify-center lg:justify-start" />
              <p className="mx-auto mt-5 max-w-lg text-t-dark-fg/75 lg:mx-0">{t(d.text, lang)}</p>
              <div className="mt-8">
                <CtaButton value={d.cta} ctx={ctx} className="t-btn t-btn-accent" icon={<ArrowRight className="size-4 rtl:rotate-180" />} />
              </div>
            </div>
            <div className="p-2 lg:p-4">
              <Img src={d.image} alt="" className="aspect-[16/9] w-full object-cover lg:aspect-[4/3]" fallback={<Package className="size-16 text-t-accent/50" />} />
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}

/* ---------- Gallery ---------- */
async function Gallery({ ctx }: TemplatePageProps) {
  // Same album resolution as GalleryBlock: the section's album, then every album when that one is empty.
  const album = (ctx.sections.gallery?.data as { album?: string } | undefined)?.album ?? "general";
  let n = (await getGallery(ctx.tenant.id, album, 12)).length;
  if (!n && album !== "all") n = (await getGallery(ctx.tenant.id, "all", 12)).length;
  if (!n) return null;
  /* Only whole rows (phones are always two-up): 8 or 12 photos → rows of four, 6–7 → two rows of three,
     4–5 → one row of four. Eight photos in the old three-column grid ended on a 2-tile row with an empty slot. */
  const [columns, take] = n >= 8 ? ([4, n - (n % 4)] as const) : n >= 6 ? ([3, 6] as const) : n >= 4 ? ([4, 4] as const) : n === 3 ? ([3, 3] as const) : ([2, n] as const);
  return <GalleryBlock ctx={ctx} variant="grid" columns={columns} take={take} className={BLOCK_HEAD} />;
}

/* ---------- Home ---------- */
function Home({ ctx }: TemplatePageProps) {
  return (
    <>
      <Hero ctx={ctx} />
      {renderOrdered(ctx, {
        promo: () => <PromoStrip ctx={ctx} className="[&_p]:font-heading [&_p]:tracking-wide rtl:[&_p]:tracking-normal" />,
        collections: () => <Collections ctx={ctx} />,
        featuredProducts: () => <Products ctx={ctx} />,
        banner: () => <CorporateBanner ctx={ctx} />,
        features: () => <FeaturesBlock ctx={ctx} variant="grid" columns={4} className={cn(BLOCK_HEAD, "[&_h3]:tracking-wide rtl:[&_h3]:tracking-normal")} />,
        about: () => <AboutBlock ctx={ctx} variant="image-left" className={cn("border-y border-t-border bg-t-muted", BLOCK_HEAD)} />,
        gallery: () => <Gallery ctx={ctx} />,
        stats: () => <StatsBlock ctx={ctx} variant="row" light className="border-y-2 border-t-accent" />,
        /* one full, symmetric row of three (five reviews left an orphan pair on a half-empty second row) */
        testimonials: () => <TestimonialsBlock ctx={ctx} variant="grid" columns={3} take={3} className={cn("bg-t-muted", BLOCK_HEAD)} />,
        faq: () => <FaqBlock ctx={ctx} variant="two-column" className={BLOCK_HEAD} />,
        cta: () => <CtaBlock ctx={ctx} variant="banner" className={cn("border-t-2 border-t-accent", CTA_HEAD)} />,
      })}
    </>
  );
}

export const components: TemplateComponents = { Layout, Home };
