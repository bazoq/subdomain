import type { TenantContext } from "@/server/tenant";
import { businessId, customSeoText, displayName, nameInSentence, sentence, siteActionText, tenantLangUrl, type JsonLdObject } from "@/server/site-seo";
import { t, type Lang } from "@/lib/i18n";
import { clampDescription, squash } from "@/lib/seo-text";
import { safeExternalUrl } from "@/lib/utils";
import type { CategoryDTO, ProductDTO } from "./types";
import { effectivePrice } from "./pricing";
import { JSON_LD_REVIEWS, type RatingSummary, type ReviewDTO } from "@/modules/reviews/rules";

/** Approved reviews of the product page (the same ones the page shows) for its structured data. */
export interface ProductReviewsLd {
  summary: RatingSummary;
  reviews: ReviewDTO[];
}

/** Drop undefined / null / empty-array values so the emitted JSON-LD only contains real data. */
function compact(obj: Record<string, unknown>): JsonLdObject {
  return Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== undefined && v !== null && v !== "" && !(Array.isArray(v) && v.length === 0)));
}

/** Absolute http(s) image URLs only (search engines ignore relative or unsafe values). */
export function absoluteImages(urls: (string | null | undefined)[]): string[] {
  return Array.from(new Set(urls.map((u) => safeExternalUrl(u)).filter((u): u is string => Boolean(u))));
}

/** Rich text / markdown → one plain line (tags, markdown marks and link targets removed). */
export function plainText(value: string): string {
  return squash(
    value
      .replace(/<[^>]*>/g, " ")
      .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
      .replace(/[*_#>`~]/g, ""),
  );
}

/**
 * Text of an admin field in `lang`: a localized `{ en, ur }` value uses its own language only (an Urdu page with no
 * Urdu text gets nothing, so the caller composes an Urdu fallback instead of showing English); a plain string counts
 * on Urdu pages only when written in Urdu script (`customSeoText`).
 */
export function localizedField(value: unknown, lang: Lang): string {
  if (typeof value === "string") return plainText(customSeoText(value, lang) ?? "");
  if (value && typeof value === "object") {
    const v = (value as { en?: unknown; ur?: unknown })[lang];
    return typeof v === "string" ? plainText(v) : "";
  }
  return "";
}

const IN_STOCK = "https://schema.org/InStock";
const OUT_OF_STOCK = "https://schema.org/OutOfStock";
const NEW_CONDITION = "https://schema.org/NewCondition";

/** Brand of a product: the manufacturer, else a "brand" attribute / spec (the seed and admin use that key). Brand names are not translated. */
function productBrand(p: ProductDTO): string | undefined {
  if (p.manufacturer?.trim()) return p.manufacturer.trim();
  return [...p.attributes, ...p.specs].find((x) => x.key.trim().toLowerCase() === "brand" && x.value.trim())?.value.trim();
}

/**
 * schema.org Product for `/shop/[slug]` (Google product snippet / merchant listing fields that the catalogue has):
 * name, image[], description, sku, brand, category and a PKR offer with price, availability, condition and URL.
 * Variants become an AggregateOffer (low/high price); availability follows the storefront badge (untracked stock is
 * always "in stock"). aggregateRating + review only from the product's APPROVED customer reviews (`reviews`), and only
 * when there is at least one: never an invented or default rating (a structured-data policy violation). The reviews
 * are the newest ones the page itself shows. `url` is the page in `lang` (`/ur/shop/…` on an English-default site).
 */
export function productJsonLd(tc: TenantContext, p: ProductDTO, lang: Lang, host: string = tc.host, reviews?: ProductReviewsLd): JsonLdObject {
  const url = tenantLangUrl(tc, `/shop/${p.slug}`, lang, host);
  const variants = p.variants.filter((v) => v.isActive);
  const prices = variants.length ? variants.map((v) => effectivePrice(p, v)) : [p.price];
  const low = Math.min(...prices);
  const high = Math.max(...prices);
  const inStock = !p.trackStock || (variants.length ? variants.some((v) => v.stock > 0) : p.stock > 0);
  const availability = inStock ? IN_STOCK : OUT_OF_STOCK;
  const seller = { "@id": businessId(tc, host) };
  const offers =
    low === high
      ? compact({ "@type": "Offer", url, price: low, priceCurrency: "PKR", availability, itemCondition: NEW_CONDITION, seller })
      : compact({ "@type": "AggregateOffer", url, lowPrice: low, highPrice: high, offerCount: variants.length, priceCurrency: "PKR", availability, itemCondition: NEW_CONDITION, seller });
  const description = localizedField(p.seo.description, lang) || plainText(t(p.shortDesc, lang)) || plainText(t(p.description, lang));
  const brand = productBrand(p);
  const rated = reviews && reviews.summary.count > 0 ? reviews : null;
  return compact({
    "@context": "https://schema.org",
    "@type": "Product",
    "@id": `${url}#product`,
    name: t(p.name, lang),
    description: description ? description.slice(0, 5000) : undefined,
    image: absoluteImages([...p.images, ...p.variants.map((v) => v.imageUrl)]),
    sku: p.sku ?? undefined,
    url,
    category: p.category ? t(p.category.name, lang) : undefined,
    brand: brand ? { "@type": "Brand", name: brand } : undefined,
    offers,
    aggregateRating: rated
      ? { "@type": "AggregateRating", ratingValue: rated.summary.average, reviewCount: rated.summary.count, bestRating: 5, worstRating: 1 }
      : undefined,
    review: rated ? rated.reviews.slice(0, JSON_LD_REVIEWS).map(reviewLd) : undefined,
  });
}

function reviewLd(r: ReviewDTO): JsonLdObject {
  return compact({
    "@type": "Review",
    reviewRating: { "@type": "Rating", ratingValue: r.rating, bestRating: 5, worstRating: 1 },
    author: { "@type": "Person", name: r.name },
    datePublished: r.date.slice(0, 10),
    name: r.title ?? undefined,
    reviewBody: r.body.length > 1000 ? `${r.body.slice(0, 999)}…` : r.body,
  });
}

/** SEO fields a category may carry (added by the commerce-core migration: `description`, `seo`); absent → empty. */
type CategorySeoFields = { description?: unknown; seo?: { title?: unknown; description?: unknown } | null };

/** The category's own title / description for meta tags in `lang` (Settings first, then the intro text). */
export function categorySeoText(cat: CategoryDTO, lang: Lang): { title?: string; description?: string } {
  const c = cat as CategoryDTO & CategorySeoFields;
  const title = localizedField(c.seo?.title, lang) || undefined;
  const description = localizedField(c.seo?.description, lang) || localizedField(c.description, lang) || undefined;
  return { title, description };
}

/**
 * Meta description of a category page: the category's own text when it has one, else
 * "Shop <category> at <store> — <n> products. <how to order>" in the page language, within 160 characters.
 */
export function categoryMetaDescription(tc: TenantContext, cat: CategoryDTO, lang: Lang): string {
  const own = categorySeoText(cat, lang).description;
  if (own && own.length >= 50) return clampDescription(own);
  const name = t(cat.name, lang).trim();
  const store = nameInSentence(displayName(tc, lang));
  const n = cat.productCount;
  const lead =
    lang === "ur"
      ? sentence(`${store} پر ${name}${n > 0 ? ` — ${n} مصنوعات` : ""} دیکھیں`, lang)
      : sentence(`Shop ${name} at ${store}${n > 0 ? ` — ${n} ${n === 1 ? "product" : "products"}` : ""}`, lang);
  return clampDescription([lead, own ? sentence(own, lang) : "", siteActionText(tc, lang, own ?? "")].filter(Boolean).join(" "));
}
