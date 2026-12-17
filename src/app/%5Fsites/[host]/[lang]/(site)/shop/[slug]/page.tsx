import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { getSiteContext, requireTenant } from "@/server/site";
import { breadcrumbJsonLd, customSeoText, tenantPageMetadata, type BreadcrumbItem } from "@/server/site-seo";
import { JsonLd } from "@/components/site/json-ld";
import { hasModule, requireModulePage } from "@/modules/shared/module-gate";
import { RichText } from "@/templates/ui";
import { ls, t, ui, type Lang } from "@/lib/i18n";
import { getProduct, getRelatedProducts } from "@/modules/ecommerce/queries";
import { productJsonLd } from "@/modules/ecommerce/seo";
import { tagLabel } from "@/modules/ecommerce/ui/strings";
import { productTrackItem } from "@/modules/marketing/items";
import { ViewItemTracker } from "@/modules/marketing/ui/trackers";
import { AddToCart, EcommerceProviders, ProductGallery, ProductGrid, attributeValue, sui, toStoreCtx } from "@/modules/ecommerce/ui";

type Params = { slug: string };

/** Labels for the attribute / spec keys the seed and admin commonly use (stored as lowercase keys). */
const SPEC_LABELS: Record<string, ReturnType<typeof ls>> = {
  brand: ls("Brand", "برانڈ"),
  warranty: ls("Warranty", "وارنٹی"),
  material: ls("Material", "میٹیریل"),
  origin: ls("Origin", "ماخذ"),
  length: ls("Length", "لمبائی"),
  size: ls("Size", "سائز"),
  color: ls("Colour", "رنگ"),
  colour: ls("Colour", "رنگ"),
  weight: ls("Weight", "وزن"),
  model: ls("Model", "ماڈل"),
  display: ls("Display", "ڈسپلے"),
  ram: ls("RAM", "ریم"),
  storage: ls("Storage", "اسٹوریج"),
  ssd: ls("SSD", "SSD اسٹوریج"),
  cpu: ls("Processor", "پروسیسر"),
  battery: ls("Battery", "بیٹری"),
  camera: ls("Camera", "کیمرہ"),
};

const ACRONYMS = new Set(["gpu", "os", "sim", "usb", "led", "lcd", "hdd", "spf", "mah", "nfc", "hdmi"]);

/** "warranty" → "Warranty" / "وارنٹی"; unknown keys: "blade_type" → "Blade type", acronyms ("gpu") upper-cased. Admin-cased keys are kept. */
function specLabel(key: string, lang: Lang): string {
  const known = SPEC_LABELS[key.trim().toLowerCase()];
  if (known) return t(known, lang);
  if (/[A-Z]/.test(key)) return key;
  const words = key.replace(/[_-]+/g, " ").trim();
  if (ACRONYMS.has(words)) return words.toUpperCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/** ISR: rendered on its first visit per host + language, then cached (nothing at build time). */
export function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const [ctx, tc, { slug }] = await Promise.all([getSiteContext(), requireTenant(), params]);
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
  const product = await getProduct(ctx.tenant.id, slug);
  if (!product) notFound();
  const related = await getRelatedProducts(ctx.tenant.id, product, 4);
  const lang = ctx.lang;
  const name = t(product.name, lang);
  const isMedical = hasModule(ctx, "medical");
  const images = [...product.images, ...product.variants.map((v) => v.imageUrl).filter((x): x is string => !!x)];
  const medical = [
    [t(sui.genericName, lang), product.genericName],
    [t(sui.manufacturer, lang), product.manufacturer],
    [t(sui.dosageForm, lang), product.dosageForm],
    [t(sui.strength, lang), product.strength],
  ].filter((r): r is [string, string] => !!r[1]);
  const store = toStoreCtx(ctx);
  const crumbs: BreadcrumbItem[] = [
    { name: t(ui.home, lang), path: "/" },
    { name: t(ui.shop, lang), path: "/shop" },
    ...(product.category ? [{ name: t(product.category.name, lang), path: `/shop/c/${product.category.slug}` }] : []),
    { name, path: `/shop/${product.slug}` },
  ];

  return (
    <EcommerceProviders ctx={ctx}>
      <JsonLd data={[productJsonLd(tc, product, lang), breadcrumbJsonLd(tc, crumbs)]} />
      <div className="t-container py-6 sm:py-10">
        <nav aria-label={ctx.lang === "ur" ? "صفحے کا راستہ" : "Breadcrumb"} className="mb-5 flex flex-wrap items-center gap-1 text-xs text-t-muted-fg">
          <Link href="/" className="hover:text-t-fg">
            {t(ui.home, lang)}
          </Link>
          <ChevronRight className="size-3 rtl:rotate-180" />
          <Link href="/shop" className="hover:text-t-fg">
            {t(ui.shop, lang)}
          </Link>
          {product.category ? (
            <>
              <ChevronRight className="size-3 rtl:rotate-180" />
              <Link href={`/shop/c/${product.category.slug}`} className="hover:text-t-fg">
                {t(product.category.name, lang)}
              </Link>
            </>
          ) : null}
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
            {product.sku ? (
              <p className="mt-1 text-xs text-t-muted-fg">
                {t(sui.sku, lang)}: {product.sku}
              </p>
            ) : null}
            {t(product.shortDesc, lang) ? <p className="mt-3 text-t-muted-fg">{t(product.shortDesc, lang)}</p> : null}
            <AddToCart product={product} ctx={store} className="mt-6" />
            <ViewItemTracker item={productTrackItem(product)} />

            {product.attributes.length ? (
              <dl className="mt-8 grid grid-cols-2 gap-x-4 gap-y-2 border-t border-t-border pt-5 text-sm">
                {product.attributes.map((a) => (
                  <div key={a.key} className="contents">
                    <dt className="text-t-muted-fg">{specLabel(a.key, lang)}</dt>
                    {/* <bdi> keeps English values like "8 GB" / "1 year" in order on Urdu pages */}
                    <dd className="font-medium">
                      <bdi>{attributeValue(a, lang)}</bdi>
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
                      <dd className="text-right font-medium">{v}</dd>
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
                          <bdi>{attributeValue(s, lang)}</bdi>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </section>
            ) : null}
          </div>
        </div>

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
