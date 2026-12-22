import type { Metadata } from "next";
import * as React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight, ShieldAlert, Sparkles } from "lucide-react";
import { getSiteContext, requireTenant } from "@/server/site";
import { breadcrumbJsonLd, canonicalHost, customSeoText, tenantLangUrl, tenantPageMetadata, type BreadcrumbItem } from "@/server/site-seo";
import { JsonLd } from "@/components/site/json-ld";
import { hasModule, requireModulePage } from "@/modules/shared/module-gate";
import { RichText } from "@/templates/ui";
import { t, ui } from "@/lib/i18n";
import { getCheckoutPaymentConfig } from "@/server/payments/registry";
import { enabledPolicies, legalOf } from "@/modules/legal/server";
import { getCategories, getProduct, getRelatedProducts, getShippingZones } from "@/modules/ecommerce/queries";
import type { ProductDTO } from "@/modules/ecommerce/types";
import { productJsonLd } from "@/modules/ecommerce/seo";
import { fmt, tagLabel } from "@/modules/ecommerce/ui/strings";
import { latinValueLang, specLabel } from "@/modules/ecommerce/ui/spec-labels";
import { categoryTrail } from "@/modules/ecommerce/ui/category-menu";
import { previewConfig } from "@/modules/ecommerce/ui/payment-preview";
import { dosageFormLabel } from "@/modules/ecommerce/ui/medical-ui";
import { productTrackItem } from "@/modules/marketing/items";
import { ViewItemTracker } from "@/modules/marketing/ui/trackers";
import { AddToCart, EcommerceProviders, ProductGallery, ProductGrid, attributeValue, sui, toStoreCtx } from "@/modules/ecommerce/ui";
import { ProductShare } from "@/modules/ecommerce/ui/product-share";
import { getApprovedReviews, getReviewSummary } from "@/modules/reviews/queries";
import { EMPTY_SUMMARY, reviewsEnabled } from "@/modules/reviews/rules";
import { RatingLink, ReviewsSection } from "@/modules/reviews/ui/reviews-section";

type Params = { slug: string };

/** Spec / attribute keys that mark a bladed product (the care box applies). */
const BLADE_KEY = /blade|steel|hardness|hrc/i;

function isBlade(product: ProductDTO): boolean {
  return [...product.specs, ...product.attributes].some((x) => BLADE_KEY.test(x.key));
}

/** ISR: rendered on its first visit per host + language, then cached (nothing at build time). */
export function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const [ctx, tc, { slug }] = await Promise.all([getSiteContext(), requireTenant(), params]);
  // null for a paused product or one in a paused category
  const product = await getProduct(ctx.tenant.id, slug);
  if (!product) return {};
  const lang = ctx.lang;
  return tenantPageMetadata(tc, lang, {
    // the admin's SEO title is a bare page title ("<title> | <store>" is composed within 60 characters); like
    // Settings › SEO it applies on Urdu pages only when written in Urdu
    title: customSeoText(product.seo.title, lang) || t(product.name, lang),
    description: customSeoText(product.seo.description, lang) || t(product.shortDesc, lang) || undefined,
    // a short text ("Hand-made, gift boxed.") becomes "<store>: <name> — <category>. <text> <how to order>"
    subject: { name: t(product.name, lang), category: product.category ? t(product.category.name, lang) : null },
    path: `/shop/${product.slug}`,
    image: product.images[0] ?? product.variants.find((v) => v.imageUrl)?.imageUrl ?? null,
  });
}

export default async function ProductPage({ params }: { params: Promise<Params> }) {
  const [ctx, tc, { slug }] = await Promise.all([getSiteContext(), requireTenant(), params]);
  requireModulePage(ctx, "ecommerce");
  // null for a paused product or one in a paused category (that page 404s too)
  const product = await getProduct(ctx.tenant.id, slug);
  if (!product) notFound();
  // related: the same category first, topped up with featured products; payment preview: the checkout's own rules;
  // reviews: approved ones only (not for pharmacies; Settings › Store can turn the block off)
  const reviewsOn = reviewsEnabled(ctx.category.modules, ctx.settings.commerce);
  const [related, categories, payConfig, zones, summary, firstReviews, host] = await Promise.all([
    getRelatedProducts(ctx.tenant.id, product, 4),
    getCategories(ctx.tenant.id),
    getCheckoutPaymentConfig(tc),
    getShippingZones(ctx.tenant.id),
    reviewsOn ? getReviewSummary(ctx.tenant.id, product.id) : EMPTY_SUMMARY,
    reviewsOn ? getApprovedReviews(ctx.tenant.id, product.id) : { reviews: [], total: 0 },
    canonicalHost(tc),
  ]);
  const lang = ctx.lang;
  // breadcrumbs follow the category tree (Shop › Swords › Katana); the category alone if it is not in the tree
  const trail = categoryTrail(categories, product.category?.id);
  const catCrumbs = trail.length ? trail : product.category ? [product.category] : [];
  const blade = isBlade(product);
  const adults = ctx.settings.commerce.ageConfirmation;
  const disclaimer = enabledPolicies(tc).includes("disclaimer");
  const name = t(product.name, lang);
  // shared links point at the canonical address (primary domain) in the page language
  const shareUrl = tenantLangUrl(tc, `/shop/${product.slug}`, lang, host);
  const isMedical = hasModule(ctx, "medical");
  const images = [...product.images, ...product.variants.map((v) => v.imageUrl).filter((x): x is string => !!x)];
  // the dosage form in Urdu on Urdu pages ("Tablet" → "گولی", known forms only); generic names, brands and strengths
  // stay as entered
  const medical = [
    [t(sui.genericName, lang), product.genericName],
    [t(sui.manufacturer, lang), product.manufacturer],
    [t(sui.dosageForm, lang), product.dosageForm ? dosageFormLabel(product.dosageForm, lang) : null],
    [t(sui.strength, lang), product.strength],
  ].filter((r): r is [string, string] => !!r[1]);
  const store = toStoreCtx(ctx);
  const crumbs: BreadcrumbItem[] = [
    { name: t(ui.home, lang), path: "/" },
    { name: t(ui.shop, lang), path: "/shop" },
    ...catCrumbs.map((c) => ({ name: t(c.name, lang), path: `/shop/c/${c.slug}` })),
    { name, path: `/shop/${product.slug}` },
  ];

  return (
    <EcommerceProviders ctx={ctx}>
      <JsonLd data={[productJsonLd(tc, product, lang, tc.host, { summary, reviews: firstReviews.reviews }), breadcrumbJsonLd(tc, crumbs, tc.host, lang)]} />
      <div className="t-container py-6 sm:py-10">
        <nav aria-label={ctx.lang === "ur" ? "صفحے کا راستہ" : "Breadcrumb"} className="mb-5 flex flex-wrap items-center gap-1 text-xs text-t-muted-fg">
          <Link href="/" className="hover:text-t-fg">
            {t(ui.home, lang)}
          </Link>
          <ChevronRight className="size-3 rtl:rotate-180" />
          <Link href="/shop" className="hover:text-t-fg">
            {t(ui.shop, lang)}
          </Link>
          {catCrumbs.map((c) => (
            <React.Fragment key={c.id}>
              <ChevronRight className="size-3 rtl:rotate-180" />
              <Link href={`/shop/c/${c.slug}`} className="hover:text-t-fg">
                {t(c.name, lang)}
              </Link>
            </React.Fragment>
          ))}
          <ChevronRight className="size-3 rtl:rotate-180" />
          <span className="text-t-fg">{name}</span>
        </nav>

        <div className="grid gap-8 lg:grid-cols-2 lg:gap-12">
          <ProductGallery images={images} alt={name} lang={lang} />
          <div>
            {product.category ? (
              // rtl:mb-2: the Nastaliq h1's tall ascenders otherwise touch the category label above it
              <Link href={`/shop/c/${product.category.slug}`} className="t-eyebrow rtl:mb-2">
                {t(product.category.name, lang)}
              </Link>
            ) : null}
            <h1 className="font-heading mt-1 text-2xl font-bold tracking-tight sm:text-3xl">{name}</h1>
            {reviewsOn ? <RatingLink summary={summary} lang={lang} className="mt-2" /> : null}
            {product.sku ? (
              <p className="mt-1 text-xs text-t-muted-fg">
                {t(sui.sku, lang)}: {product.sku}
              </p>
            ) : null}
            {t(product.shortDesc, lang) ? <p className="mt-3 text-t-muted-fg">{t(product.shortDesc, lang)}</p> : null}
            <AddToCart product={product} ctx={store} payment={previewConfig(payConfig, zones)} className="mt-6" />
            {adults ? (
              <p className="mt-4 flex items-start gap-2 text-xs text-t-muted-fg">
                <ShieldAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                <span>
                  {fmt(t(sui.adultsOnly, lang), { n: legalOf(tc).minAge })}{" "}
                  {disclaimer ? (
                    <Link href="/policies/disclaimer" className="font-medium text-t-fg underline underline-offset-2 hover:text-t-primary">
                      {t(sui.readDisclaimer, lang)}
                    </Link>
                  ) : null}
                </span>
              </p>
            ) : null}
            <ViewItemTracker item={productTrackItem(product)} />

            {product.attributes.length ? (
              <dl className="mt-8 grid grid-cols-2 gap-x-4 gap-y-2 border-t border-t-border pt-5 text-sm">
                {product.attributes.map((a) => (
                  <div key={a.key} className="contents">
                    <dt className="text-t-muted-fg">{specLabel(a.key, lang)}</dt>
                    {/* <bdi> keeps English values like "8 GB" / "1 year" in order on Urdu pages; Latin-only values
                        ("Sony") are marked lang="en" there */}
                    <dd className="font-medium">
                      <bdi lang={latinValueLang(attributeValue(a, lang), lang)}>{attributeValue(a, lang)}</bdi>
                    </dd>
                  </div>
                ))}
              </dl>
            ) : null}
            {product.tags.length ? (
              <div className="mt-4 flex flex-wrap gap-1.5">
                {product.tags.map((tag) => (
                  <Link key={tag} href={`/shop?tags=${encodeURIComponent(tag)}`} className="rounded-[var(--t-radius)] bg-t-muted px-2.5 py-0.5 text-xs text-t-muted-fg hover:text-t-fg">
                    {/* localized collection name; unknown tags stay as stored, isolated so Latin text keeps its order */}
                    <bdi>{tagLabel(tag, lang)}</bdi>
                  </Link>
                ))}
              </div>
            ) : null}
            <ProductShare url={shareUrl} title={name} lang={lang} className="mt-5" />
          </div>
        </div>

        <div className="mt-12 grid gap-8 lg:grid-cols-3">
          {t(product.description, lang) ? (
            <section className="lg:col-span-2">
              <h2 className="font-heading text-xl font-semibold">{t(sui.description, lang)}</h2>
              <RichText value={product.description} lang={lang} className="mt-3" />
            </section>
          ) : null}
          <div className="space-y-8">
            {isMedical && medical.length ? (
              <section className="t-card p-5">
                <h2 className="font-heading text-lg font-semibold">{t(sui.medicalInfo, lang)}</h2>
                <dl className="mt-3 space-y-2 text-sm">
                  {medical.map(([k, v]) => (
                    <div key={k} className="flex justify-between gap-4">
                      <dt className="text-t-muted-fg">{k}</dt>
                      {/* <bdi>: Latin values keep their order on Urdu pages ("200,000 IU" read "IU 200,000") */}
                      <dd className="text-end font-medium">
                        <bdi>{v}</bdi>
                      </dd>
                    </div>
                  ))}
                </dl>
              </section>
            ) : null}
            {product.specs.length ? (
              <section className="t-card overflow-hidden">
                <h2 className="font-heading border-b border-t-border px-5 py-3 text-lg font-semibold">{t(sui.specifications, lang)}</h2>
                <table className="w-full text-sm">
                  <tbody className="divide-y divide-t-border">
                    {product.specs.map((s) => (
                      <tr key={s.key}>
                        <th scope="row" className="w-2/5 px-5 py-2 text-left font-normal text-t-muted-fg rtl:text-right">
                          {specLabel(s.key, lang)}
                        </th>
                        <td className="px-5 py-2 font-medium">
                          <bdi lang={latinValueLang(attributeValue(s, lang), lang)}>{attributeValue(s, lang)}</bdi>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </section>
            ) : null}
            {blade ? (
              <section className="t-card p-5">
                <h2 className="font-heading flex items-center gap-2 text-lg font-semibold">
                  <Sparkles className="size-4 text-t-primary" aria-hidden="true" /> {t(sui.careTitle, lang)}
                </h2>
                <p className="mt-2 text-sm text-t-muted-fg">{t(sui.careBlade, lang)}</p>
              </section>
            ) : null}
          </div>
        </div>

        {/* product reviews: between the details and the related products */}
        {reviewsOn ? <ReviewsSection productId={product.id} productSlug={product.slug} lang={lang} summary={summary} first={firstReviews} /> : null}

        {related.length ? (
          <section className="mt-16">
            <h2 className="font-heading mb-6 text-2xl font-bold">{t(sui.relatedProducts, lang)}</h2>
            <ProductGrid products={related} ctx={ctx} showQuickAdd />
          </section>
        ) : null}
      </div>
    </EcommerceProviders>
  );
}
