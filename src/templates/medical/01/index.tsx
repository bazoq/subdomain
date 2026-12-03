/**
 * medical-01 "CarePlus Pharmacy" (#1501) — Clinical blue and white, trust-first.
 * Brief: cross-marked info strip over a white header with a product search, a green "Upload prescription" button and
 * cart; hero with two CTAs, pharmacist photo and licence trust badges; prescription block as three numbered steps;
 * categories as icon chips; clean high-legibility blue and green.
 */
import * as React from "react";
import Link from "next/link";
import { ArrowRight, Baby, BriefcaseMedical, CheckCircle2, Cross, FileHeart, HeartPulse, MapPin, Phone, Pill, Search, Stethoscope, Syringe, Thermometer } from "lucide-react";
import type { SiteContext, TemplateComponents, TemplateLayoutProps, TemplatePageProps } from "@/templates/types";
import { section } from "@/templates/types";
import { heroSection } from "@/templates/shared/sections";
import { bannerSection, collectionsSection, featuredProductsSection, prescriptionCtaSection } from "@/templates/shared/packs";
import { renderOrdered } from "@/templates/shared/render";
import { badgeLabel, Container, CtaButton, Icon, Img, SectionHeading, SmartLink, WhatsAppFloat } from "@/templates/ui";
import { t, ui } from "@/lib/i18n";
import { cn, formatPkPhone } from "@/lib/utils";
import { sitePlace } from "@/modules/shared/ui/contact-info";
import { AboutBlock, AnnouncementBar, CtaBlock, FaqBlock, FeaturesBlock, PromoStrip, SiteFooter, SiteHeader, StatsBlock, TestimonialsBlock } from "@/modules/shared/ui";
import { CartButton, CartDrawer, EcommerceProviders, ProductGrid, sui, type ProductDTO } from "@/modules/ecommerce/ui";
import { getProducts } from "@/modules/ecommerce/queries";

const CHIP_ICONS = [Pill, Baby, HeartPulse, Stethoscope, Syringe, Thermometer, BriefcaseMedical];

function chipIcon(title: string, i: number) {
  const s = title.toLowerCase();
  if (/baby|child|kid|mother/.test(s)) return Baby;
  if (/vitamin|wellness|supplement|nutri/.test(s)) return HeartPulse;
  if (/device|monitor|bp|sugar|thermo/.test(s)) return Stethoscope;
  if (/inject|syringe|vaccine/.test(s)) return Syringe;
  if (/prescri|rx/.test(s)) return FileHeart;
  if (/medicine|tablet|capsule|pharma/.test(s)) return Pill;
  return CHIP_ICONS[i % CHIP_ICONS.length];
}

async function loadProducts(ctx: SiteContext, mode: string, count: number): Promise<ProductDTO[]> {
  const take = Math.min(16, Math.max(4, Math.floor(Number(count) || 8)));
  // "featured" sort lists flagged products first and tops up with the rest, so the 4-column grid is not
  // left half-empty when only one or two products are marked featured.
  return (await getProducts(ctx.tenant.id, { sort: mode === "newest" ? "newest" : "featured", take })).items;
}

/* ---------- Layout ---------- */
function Layout({ ctx, children }: TemplateLayoutProps) {
  const lc = { lang: ctx.lang };
  const { phone } = ctx.settings.contact;
  const place = sitePlace(ctx);
  // The strip sits right above the logo, so it shows where the pharmacy is instead of repeating the store name
  // (full address from sm, just the city on phones; the store name only when no location is configured).
  const fullAddress = place.full;
  const shortAddress = place.city || fullAddress;
  return (
    <EcommerceProviders ctx={ctx}>
      <div className="flex min-h-screen flex-col bg-t-bg text-t-fg">
        <AnnouncementBar ctx={ctx} variant="primary" />
        <div className="bg-t-primary text-t-primary-fg">
          <Container className="flex items-center justify-between gap-x-6 py-2 text-xs">
            {fullAddress ? (
              /* aria-label: phones only show the city, so the link keeps the full address as its name (it contains the visible city) */
              <Link href="/contact" aria-label={fullAddress} className="flex min-w-0 items-center gap-2 font-semibold hover:underline">
                <Cross className="size-4 shrink-0 fill-current" aria-hidden="true" />
                <MapPin className="size-3.5 shrink-0 opacity-80" aria-hidden="true" />
                <bdi className="truncate sm:hidden">{shortAddress}</bdi>
                <bdi className="hidden truncate sm:inline">{fullAddress}</bdi>
              </Link>
            ) : (
              <span className="flex min-w-0 items-center gap-2 font-semibold">
                <Cross className="size-4 shrink-0 fill-current" aria-hidden="true" /> <bdi className="truncate">{ctx.tenant.name}</bdi>
              </span>
            )}
            {phone ? (
              <a href={`tel:${phone.replace(/[^\d+]/g, "")}`} className="flex shrink-0 items-center gap-1.5 font-semibold hover:underline">
                <Phone className="size-3.5" aria-hidden="true" /> <span dir="ltr">{formatPkPhone(phone)}</span>
              </a>
            ) : null}
          </Container>
        </div>
        <SiteHeader
          ctx={ctx}
          variant="light"
          cta={null}
          /* Phones: a slightly smaller wordmark and tighter icon spacing so "CarePlus Pharmacy" fits next to the
             language switch, Rx, cart and menu buttons at 360-390px instead of being cut to "CarePlus Phar…". */
          className="bg-t-bg [&_nav_a]:font-medium max-sm:[&_.t-container]:gap-3 max-sm:[&_.t-container>a:first-child_span]:text-lg max-[380px]:[&_.t-container>a:first-child_span]:text-base! max-sm:[&_.t-container>div:last-child]:gap-1"
          rightSlot={
            <>
              <form action="/shop" method="get" role="search" className="relative hidden w-56 xl:block">
                <label className="sr-only" htmlFor="careplus-q">
                  {t(ui.search, ctx.lang)}
                </label>
                <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-t-muted-fg" aria-hidden="true" />
                <input id="careplus-q" type="search" name="q" placeholder={t(sui.searchPlaceholder, ctx.lang)} className="t-input h-10 w-full ps-9!" maxLength={80} />
              </form>
              {/* Icon-only on phones so the brand name and menu button keep their room; full label from md. */}
              <Link
                href="/upload-prescription"
                className="t-btn t-btn-accent shrink-0 whitespace-nowrap px-3 py-2 text-sm font-semibold max-md:size-10 max-md:gap-0! max-md:p-0!"
                title={t(ui.uploadPrescription, ctx.lang)}
              >
                <Cross className="size-4" aria-hidden="true" /><span className="max-md:sr-only">{t(ui.uploadPrescription, ctx.lang)}</span>
              </Link>
              <CartButton ctx={lc} mode="drawer" />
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

/* ---------- Hero ---------- */
function Hero({ ctx }: TemplatePageProps) {
  const h = section(ctx, heroSection);
  if (!h) return null;
  const lang = ctx.lang;
  // an emptied badge ({ en: "" }) is dropped instead of rendering an empty row
  const badges = (h.badges ?? []).filter((b) => badgeLabel(b.text, lang));
  return (
    <section className="relative overflow-hidden bg-t-muted">
      <Container className="grid items-center gap-12 py-16 lg:grid-cols-[1.05fr_0.95fr] lg:py-20">
        <div className="t-fade-up">
          {t(h.eyebrow, lang) ? (
            <span className="inline-flex items-center gap-2 rounded-full bg-t-card px-3.5 py-1.5 text-xs font-bold uppercase tracking-[0.15em] text-t-primary shadow-sm rtl:text-sm rtl:tracking-normal">
              <BriefcaseMedical className="size-4" aria-hidden="true" /> {t(h.eyebrow, lang)}
            </span>
          ) : null}
          <h1 className="font-heading mt-5 text-4xl font-bold leading-[1.1] tracking-tight text-t-secondary sm:text-5xl">{t(h.title, lang)}</h1>
          <p className="mt-5 max-w-xl text-lg leading-8 text-t-muted-fg">{t(h.subtitle, lang)}</p>
          {/* phones: two equal full-width buttons instead of a short one and a wrapped long one */}
          <div className="mt-8 grid gap-3 sm:flex sm:flex-wrap">
            <CtaButton value={h.primaryCta} ctx={ctx} className="t-btn t-btn-primary" icon={<ArrowRight className="size-4 rtl:rotate-180" />} />
            <CtaButton value={h.secondaryCta} ctx={ctx} className="t-btn t-btn-accent font-semibold" />
          </div>
          {badges.length ? (
            <ul className="mt-9 flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:gap-x-8">
              {badges.map((b, i) => (
                <li key={i} className="flex items-center gap-2.5 text-sm font-semibold text-t-secondary">
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-t-accent/15 text-t-accent [&_svg]:size-4">
                    <Icon name={b.icon} />
                  </span>
                  <bdi>{badgeLabel(b.text, lang)}</bdi>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
        {/* 5:4 on phones and 4:3 on tablets (the stacked photo used to add a full 4:5 screen of scrolling), square from lg
            so the CTAs and trust badges stay above the fold on a 1440x900 laptop. */}
        <div className="relative mx-auto w-full max-w-md sm:max-w-xl lg:max-w-none">
          <div className="absolute -inset-3 rounded-[1.5rem] bg-t-primary/10" aria-hidden="true" />
          <Img src={h.image} alt="" priority className="relative aspect-[5/4] w-full rounded-[1.25rem] bg-t-card object-cover sm:aspect-[4/3] lg:aspect-square" fallback={<Stethoscope className="size-20 text-t-primary/30" />} />
        </div>
      </Container>
    </section>
  );
}

/* ---------- Collections: icon chips ---------- */
function IconChips({ ctx }: TemplatePageProps) {
  const d = section(ctx, collectionsSection);
  if (!d || !d.items.length) return null;
  const lang = ctx.lang;
  const n = d.items.length;
  const smThree = n % 3 === 0;
  const lgThree = n % 3 === 0 || n === 5;
  return (
    <section id="collections" className="py-14 sm:py-16">
      <Container>
        <SectionHeading eyebrow={d.eyebrow} title={d.title} lang={lang} />
        {/* Centred wrapping rows whose column count follows the chip count: 4 chips are 2x2 on tablets instead of 3 + 1
            orphan, 3/6 chips use three columns, 5 chips read 3 + 2 on desktop. */}
        <ul className="flex flex-wrap justify-center gap-3 sm:gap-4">
          {d.items.map((it, i) => {
            const I = chipIcon(t(it.title, "en"), i);
            const sub = t(it.subtitle, lang);
            return (
              <li key={i} className={cn("w-[calc((100%-0.75rem)/2)]", smThree ? "sm:w-[calc((100%-2rem)/3)]" : "sm:w-[calc((100%-1rem)/2)]", lgThree ? "lg:w-[calc((100%-2rem)/3)]" : "lg:w-[calc((100%-3rem)/4)]")}>
                <SmartLink
                  href={it.href || "/shop"}
                  ctx={ctx}
                  /* Phones: icon above the text. Side by side, a 170px chip left ~110px for the copy, so "Devices & care /
                     BP & sugar monitors" broke into four ragged lines; stacked, titles and subtitles keep one or two lines. */
                  className="group flex h-full flex-col items-start gap-2.5 rounded-[var(--t-radius)] border border-t-border bg-t-card p-3.5 transition sm:flex-row sm:items-center sm:gap-3 sm:p-4 hover:border-t-primary hover:shadow-sm"
                >
                  {it.image ? (
                    <Img src={it.image} alt="" className="size-11 shrink-0 rounded-full bg-t-muted object-cover sm:size-14" />
                  ) : (
                    <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-t-muted text-t-primary transition group-hover:bg-t-primary group-hover:text-t-primary-fg sm:size-14">
                      <I className="size-6" aria-hidden="true" />
                    </span>
                  )}
                  <span className="min-w-0">
                    <h3 className="font-heading text-sm font-bold group-hover:text-t-primary sm:text-base">{t(it.title, lang)}</h3>
                    {sub ? <p className="mt-0.5 text-xs text-t-muted-fg sm:text-sm">{sub}</p> : null}
                  </span>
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
    <section id="products" className="border-y border-t-border bg-t-muted py-14 sm:py-16">
      <Container>
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <SectionHeading eyebrow={d.eyebrow} title={d.title} lang={ctx.lang} align="left" className="mb-0" />
          <CtaButton value={d.cta} ctx={ctx} className="t-btn t-btn-outline text-t-primary" icon={<ArrowRight className="size-4 rtl:rotate-180" />} />
        </div>
        {/* No grid/card overrides: the shared grid picks orphan-free columns for the configured count (6 or 9 products
            no longer leave a short last row) and the card stacks price over a full-width "Add" by itself, like /shop. */}
        <ProductGrid products={products} ctx={ctx} showQuickAdd columns={4} />
      </Container>
    </section>
  );
}

/* ---------- Prescription CTA: three numbered steps ---------- */
function PrescriptionSteps({ ctx }: TemplatePageProps) {
  const d = section(ctx, prescriptionCtaSection);
  if (!d) return null;
  const lang = ctx.lang;
  const title = t(d.title, lang);
  const points = d.points ?? [];
  return (
    <section id="prescription" className="py-10 sm:py-12">
      <Container>
        <div className="overflow-hidden rounded-[var(--t-radius)] bg-t-primary text-t-primary-fg">
          <div className="grid gap-8 p-8 sm:p-12 lg:grid-cols-[0.95fr_1.05fr] lg:items-center">
            <div>
              <span className="inline-flex size-12 items-center justify-center rounded-full bg-t-primary-fg/15">
                <Cross className="size-6 fill-current" aria-hidden="true" />
              </span>
              {title ? <h2 className="font-heading mt-5 text-3xl font-bold tracking-tight sm:text-4xl">{title}</h2> : null}
              <p className="mt-4 max-w-lg opacity-90">{t(d.text, lang)}</p>
              <div className="mt-7">
                <CtaButton value={d.cta} ctx={ctx} className="t-btn t-btn-accent font-semibold" icon={<ArrowRight className="size-4 rtl:rotate-180" />} />
              </div>
            </div>
            {points.length ? (
              <ol className="space-y-4">
                {points.map((p, i) => (
                  <li key={i} className="flex items-start gap-4 rounded-[var(--t-radius)] bg-t-primary-fg/10 p-4">
                    <span className="font-heading flex size-9 shrink-0 items-center justify-center rounded-full bg-t-accent text-sm font-bold text-t-accent-fg">{i + 1}</span>
                    {/* Nastaliq needs a taller line box: at leading-snug the second line's ascenders hit the first line's descenders */}
                    <span className="pt-1.5 text-sm font-medium leading-snug rtl:pt-0.5 rtl:text-base rtl:leading-loose">{t(p.text, lang)}</span>
                  </li>
                ))}
              </ol>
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
    <section id="banner" className="py-10 sm:py-12">
      <Container>
        <div className={cn("grid items-center overflow-hidden rounded-[var(--t-radius)] border border-t-border bg-t-card lg:grid-cols-2", d.align === "left" && "lg:[&>*:first-child]:order-2")}>
          <div className="p-8 sm:p-12">
            {t(d.eyebrow, lang) ? <span className="t-eyebrow">{t(d.eyebrow, lang)}</span> : null}
            {/* Urdu Nastaliq ascenders reach well above the line box, so the heading gets more room under the eyebrow */}
            <h2 className="font-heading mt-2 text-3xl font-bold tracking-tight text-t-secondary sm:text-4xl rtl:mt-7">{title}</h2>
            <p className="mt-4 max-w-lg text-t-muted-fg">{t(d.text, lang)}</p>
            <div className="mt-7 flex flex-wrap items-center gap-x-4 gap-y-3">
              <CtaButton value={d.cta} ctx={ctx} className="t-btn t-btn-primary whitespace-nowrap" icon={<ArrowRight className="size-4 rtl:rotate-180" />} />
              <span className="flex items-center gap-1.5 whitespace-nowrap text-sm font-medium text-t-secondary">
                <CheckCircle2 className="size-4 text-t-accent" aria-hidden="true" /> {t(ui.cashOnDelivery, lang)}
              </span>
            </div>
          </div>
          <Img src={d.image} alt="" className="aspect-[4/3] h-full w-full bg-t-muted object-cover lg:aspect-auto" fallback={<Pill className="size-16 text-t-primary/30" />} />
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
        collections: () => <IconChips ctx={ctx} />,
        featuredProducts: () => <Products ctx={ctx} />,
        prescriptionCta: () => <PrescriptionSteps ctx={ctx} />,
        banner: () => <Banner ctx={ctx} />,
        features: () => <FeaturesBlock ctx={ctx} variant="grid" columns={4} className="border-y border-t-border bg-t-muted [&_li>span:first-child]:rounded-full" />,
        about: () => <AboutBlock ctx={ctx} variant="split" />,
        stats: () => <StatsBlock ctx={ctx} variant="row" light className="py-14" />,
        testimonials: () => (
          <TestimonialsBlock
            ctx={ctx}
            variant="grid"
            columns={3}
            /* centred wrapping rows so 4 or 5 reviews do not leave an empty slot at the end of the last row */
            className="bg-t-muted [&>div>div.grid]:flex [&>div>div.grid]:flex-wrap [&>div>div.grid]:justify-center [&>div>div.grid>*]:w-full sm:[&>div>div.grid>*]:w-[calc((100%-1.25rem)/2)] lg:[&>div>div.grid>*]:w-[calc((100%-2.5rem)/3)]"
          />
        ),
        faq: () => <FaqBlock ctx={ctx} variant="two-column" />,
        // clinical-blue brand wash instead of the default grey (distinct from the navy footer below): the white copy stays readable over light product photos
        cta: () => <CtaBlock ctx={ctx} variant="banner" overlayClassName="bg-t-primary/85" />,
      })}
    </>
  );
}

export const components: TemplateComponents = { Layout, Home };
