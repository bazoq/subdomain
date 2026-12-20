import "server-only";
import type { Metadata, MetadataRoute, Viewport } from "next";
import { unstable_cache } from "next/cache";
import { cache } from "react";
import { db } from "@/server/db";
import { isValidHostname, type TenantContext } from "@/server/tenant";
import { tenantTag } from "@/server/revalidate";
import { CACHE_EPOCH } from "@/server/cache-policy";
import { ROOT_DOMAIN, hostUrl } from "@/config/site";
import { languageAlternates, localizePath, siteDefaultLang, siteLangs } from "@/lib/lang-url";
import { brand } from "@/config/brand";
import type { CategoryKey } from "@/lib/categories";
import type { Lang } from "@/lib/i18n";
import { ogLocale, otherLang, t, ui } from "@/lib/i18n";
import { log, errorFields } from "@/lib/log";
import { normalizePkPhone, safeExternalUrl, safeImageSrc, truncate } from "@/lib/utils";
import { getTemplateMeta } from "@/templates/registry";
import { businessName, contactPlace } from "@/lib/tenant-settings";
import { getSiteTenant, siteLang } from "@/server/site";
import { safeHex, themePrimary } from "@/templates/theme";
import { loadSections } from "@/server/site-content";
import { tenantDataTtl } from "@/server/cache-policy";
import { DESCRIPTION_MIN, TITLE_MAX, clampDescription, composeTitle, cutAtWord, squash } from "@/lib/seo-text";
import { resizeImageUrl } from "@/lib/responsive-image";
import type { CategoryRowLike } from "@/modules/ecommerce/category-tree";
import { CATEGORY_VISIBILITY_SELECT, hiddenCategoryIds, productCategoryVisible } from "@/modules/ecommerce/product-visibility";

/**
 * Per-tenant SEO: sitemap, robots, web manifest, base metadata, viewport and schema.org JSON-LD.
 *
 * Hosts: tenant requests for `/sitemap.xml`, `/robots.txt` and `/manifest.webmanifest` are rewritten by
 * `src/proxy.ts` to `/_sites/<host>/…`, where the route handlers next to the tenant layout call the
 * builders below. The root `src/app/{sitemap,robots,manifest}.ts` (super-site stream) may import the same
 * builders for the platform-host code path — the signatures accept `(tc, host?)` for that reason.
 *
 * Every value that ends up in a URL, `<meta>` or JSON-LD comes from the tenant database and is
 * validated here (`safeExternalUrl`, `safeImageSrc`, `safeHex`, `normalizePkPhone`) before use.
 */

/* ───────────────────────── visibility ───────────────────────── */

/** A tenant may be crawled/indexed only when it is live and not a demo. */
export function tenantIsIndexable(tc: TenantContext): boolean {
  return tc.tenant.status === "ACTIVE" && !tc.tenant.isDemo;
}

/** Absolute origin of a tenant site (no trailing slash), on the host the request arrived on by default. */
export function tenantOrigin(tc: TenantContext, host: string = tc.host): string {
  return hostUrl(host || tc.host, "/").replace(/\/+$/, "");
}

/** Absolute URL of a path on a tenant site. */
export function tenantUrl(tc: TenantContext, path = "/", host: string = tc.host): string {
  return `${tenantOrigin(tc, host)}${path.startsWith("/") ? path : `/${path}`}`;
}

/* ───────────────────────── canonical host + language URLs ───────────────────────── */

/**
 * The hostname search engines should index for a website: its primary domain (super admin › website › Domains ›
 * "Make primary"; docs/DOMAIN-SETUP.md has the owner make a custom domain primary once its DNS/HTTPS check passes —
 * the platform stores no separate verification state), else its platform subdomain (`<sub>.<ROOT_DOMAIN>`), else
 * `fallback` (the request host). The apex → www hop of a custom domain is a Vercel domain redirect, outside the app.
 */
export function pickCanonicalHost(domains: ReadonlyArray<{ hostname: string; isPrimary: boolean }>, fallback: string, root: string = ROOT_DOMAIN): string {
  const primary = domains.find((d) => d.isPrimary && isValidHostname(d.hostname));
  if (primary) return primary.hostname;
  const platform = domains.find((d) => d.hostname.endsWith(`.${root}`) && isValidHostname(d.hostname));
  return platform?.hostname ?? fallback;
}

/** Domain rows of a tenant from the data cache, tagged `tenant:<id>` (domain add / remove / make primary expire it). */
function cachedDomains(tenantId: string, ttlSeconds: number): Promise<Array<{ hostname: string; isPrimary: boolean }>> {
  return unstable_cache(
    async (id: string) => db.domain.findMany({ where: { tenantId: id }, select: { hostname: true, isPrimary: true }, orderBy: { createdAt: "asc" } }),
    ["tenant-domains", CACHE_EPOCH],
    { tags: [tenantTag(tenantId)], revalidate: ttlSeconds },
  )(tenantId);
}

/**
 * Canonical hostname of the tenant being rendered (`pickCanonicalHost`), per request. Every canonical URL, hreflang
 * alternate, og:url, metadataBase, sitemap URL and the robots Sitemap line use it, so the apex, www and the platform
 * subdomain never compete as self-canonical duplicates. Falls back to the request host when the lookup fails.
 */
export const canonicalHost = cache(async (tc: TenantContext): Promise<string> => {
  try {
    return pickCanonicalHost(await cachedDomains(tc.tenant.id, tenantDataTtl(tc.tenant.isDemo)), tc.host);
  } catch (err) {
    log.warn("site-seo: canonical host lookup failed, using the request host", { tenantId: tc.tenant.id, ...errorFields(err) });
    return tc.host;
  }
});

/**
 * Absolute URL of `path` in `lang` on `host`: the default language unprefixed, the other one under `/ur` or `/en`
 * (src/lib/lang-url.ts, the URLs proxy.ts serves).
 */
export function tenantLangUrl(tc: TenantContext, path: string, lang: Lang, host: string = tc.host): string {
  return tenantUrl(tc, localizePath(path, lang, tc.settings.languages), host);
}

/**
 * hreflang alternates of `path` (absolute, on `host`): `en`, `ur` and `x-default` (= the default language). Only for
 * sites with Urdu enabled — an English-only site has no alternate.
 */
export function tenantLanguageAlternates(tc: TenantContext, path: string, host: string = tc.host): Record<string, string> | undefined {
  if (!tc.settings.languages.urduEnabled) return undefined;
  return Object.fromEntries(Object.entries(languageAlternates(path, tc.settings.languages)).map(([k, p]) => [k, tenantUrl(tc, p, host)]));
}

/* ───────────────────────── public paths ───────────────────────── */

type ModuleKey = TenantContext["category"]["modules"][number];

function hasModule(tc: TenantContext, m: ModuleKey): boolean {
  return tc.category.modules.includes(m);
}

/** Static public paths that exist for a tenant, derived from its category modules (order = priority). */
export function tenantPublicPaths(tc: TenantContext): string[] {
  const paths = ["/", "/contact"];
  const add = (m: ModuleKey, ...p: string[]) => {
    if (hasModule(tc, m)) paths.push(...p);
  };
  add("ecommerce", "/shop");
  add("restaurant", "/menu");
  if (hasModule(tc, "restaurant") && tc.settings.restaurant.reservations) paths.push("/reserve");
  add("recruiting", "/jobs", "/employers");
  add("travel", "/packages");
  add("realestate", "/properties");
  add("gym", "/plans", "/classes", "/join");
  add("law", "/consultation");
  add("printing", "/quote");
  add("medical", "/upload-prescription");
  add("services", "/services");
  add("team", "/team");
  add("gallery", "/gallery");
  add("faq", "/faq");
  add("posts", "/blog");
  return [...new Set(paths)];
}

/** Paths that are never useful in a search index (transactional / private). "/account" covers every customer-account page. */
export const TENANT_DISALLOW = ["/admin", "/api/", "/account", "/cart", "/checkout", "/order/", "/menu/checkout", "/menu/order/", "/_sites/", "/_next/"];

/* ───────────────────────── sitemap ───────────────────────── */

const MAX_PER_COLLECTION = 5000;
const MAX_ENTRIES = 45000;

type Entry = MetadataRoute.Sitemap[number];
type Freq = NonNullable<Entry["changeFrequency"]>;

function priorityFor(path: string): number {
  if (path === "/") return 1;
  if (["/shop", "/menu", "/jobs", "/packages", "/properties", "/services", "/plans"].includes(path)) return 0.9;
  if (path === "/contact") return 0.6;
  return 0.7;
}

function frequencyFor(path: string): Freq {
  if (path === "/") return "weekly";
  if (["/shop", "/menu", "/jobs", "/blog", "/properties", "/packages"].includes(path)) return "daily";
  if (path === "/contact" || path === "/faq") return "yearly";
  return "monthly";
}

function safeSlug(slug: string): string | null {
  return /^[a-z0-9][a-z0-9._-]{0,120}$/i.test(slug) ? encodeURIComponent(slug) : null;
}

interface Slugged {
  slug: string;
  updatedAt?: Date | null;
}

/**
 * Product categories and products that belong in the sitemap: what the storefront shows. A paused category hides its
 * whole branch (its page 404s) and the products in it (not sold: their pages 404 too); products without a category
 * stay. Same rule as the storefront queries and the feeds (src/modules/ecommerce/product-visibility.ts).
 */
export function sitemapCatalog<C extends CategoryRowLike & { slug: string }, P extends Slugged & { categoryId?: string | null }>(
  categories: readonly C[],
  products: readonly P[],
): { categories: C[]; products: P[] } {
  const hidden = new Set(hiddenCategoryIds(categories));
  return { categories: categories.filter((c) => !hidden.has(c.id)), products: products.filter((p) => productCategoryVisible(p.categoryId, hidden)) };
}

/**
 * Full sitemap for a tenant: static module paths plus every public detail page (pages, posts, products,
 * product categories, jobs, packages, properties, services, team). Empty for demo / non-active tenants.
 * A database failure degrades to the static entries so `/sitemap.xml` never 500s.
 */
export async function buildTenantSitemap(tc: TenantContext, host: string = tc.host): Promise<MetadataRoute.Sitemap> {
  if (!tenantIsIndexable(tc)) return [];
  const tid = tc.tenant.id;
  const fallbackDate = tc.tenant.updatedAt;
  const url = (p: string) => tenantUrl(tc, p, host);

  const entries: MetadataRoute.Sitemap = tenantPublicPaths(tc).map((path) => ({
    url: url(path),
    lastModified: fallbackDate,
    changeFrequency: frequencyFor(path),
    priority: priorityFor(path),
  }));

  const none: Slugged[] = [];
  const opts = { take: MAX_PER_COLLECTION } as const;
  try {
    const now = new Date();
    const [pages, posts, products, productCats, jobs, packages, properties, services, team] = await Promise.all([
      db.sitePage.findMany({ where: { tenantId: tid, enabled: true }, select: { slug: true, updatedAt: true }, orderBy: { sortOrder: "asc" }, ...opts }),
      hasModule(tc, "posts")
        ? db.tenantPost.findMany({ where: { tenantId: tid, published: true, publishedAt: { lte: now } }, select: { slug: true, updatedAt: true }, orderBy: { publishedAt: "desc" }, ...opts })
        : none,
      hasModule(tc, "ecommerce")
        ? db.product.findMany({ where: { tenantId: tid, isActive: true }, select: { slug: true, updatedAt: true, categoryId: true }, orderBy: { updatedAt: "desc" }, ...opts })
        : none,
      hasModule(tc, "ecommerce")
        ? db.productCategory.findMany({
            where: { tenantId: tid },
            select: { ...CATEGORY_VISIBILITY_SELECT, slug: true },
            orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
            ...opts,
          })
        : [],
      hasModule(tc, "recruiting") ? db.job.findMany({ where: { tenantId: tid, isActive: true }, select: { slug: true, updatedAt: true }, orderBy: { updatedAt: "desc" }, ...opts }) : none,
      hasModule(tc, "travel") ? db.travelPackage.findMany({ where: { tenantId: tid, isActive: true }, select: { slug: true, updatedAt: true }, orderBy: { updatedAt: "desc" }, ...opts }) : none,
      hasModule(tc, "realestate") ? db.property.findMany({ where: { tenantId: tid, isActive: true }, select: { slug: true, updatedAt: true }, orderBy: { updatedAt: "desc" }, ...opts }) : none,
      hasModule(tc, "services") ? db.service.findMany({ where: { tenantId: tid, isActive: true }, select: { slug: true }, orderBy: { sortOrder: "asc" }, ...opts }) : none,
      hasModule(tc, "team") ? db.teamMember.findMany({ where: { tenantId: tid, isActive: true }, select: { slug: true }, orderBy: { sortOrder: "asc" }, ...opts }) : none,
    ]);

    const push = (rows: Slugged[], prefix: string, freq: Freq, priority: number) => {
      for (const r of rows) {
        const slug = safeSlug(r.slug);
        if (!slug) continue;
        entries.push({ url: url(`${prefix}/${slug}`), lastModified: r.updatedAt ?? fallbackDate, changeFrequency: freq, priority });
      }
    };
    push(pages, "/p", "monthly", 0.5);
    push(posts, "/blog", "monthly", 0.6);
    const catalog = sitemapCatalog(productCats, products);
    push(catalog.categories, "/shop/c", "weekly", 0.7);
    push(catalog.products, "/shop", "weekly", 0.8);
    push(jobs, "/jobs", "weekly", 0.8);
    push(packages, "/packages", "weekly", 0.8);
    push(properties, "/properties", "weekly", 0.8);
    push(services, "/services", "monthly", 0.7);
    push(team, "/team", "monthly", 0.4);
  } catch (err) {
    log.warn("site-seo: sitemap detail queries failed, serving static entries only", { tenantId: tid, ...errorFields(err) });
  }

  return entries.slice(0, MAX_ENTRIES);
}

/**
 * Sitemap entries in every language the site publishes: each entry (built on one host, unprefixed) becomes one entry
 * per language — the default language unprefixed, the other under `/ur` or `/en` — each carrying the hreflang set
 * (`en`, `ur`, `x-default`) as `alternates.languages` (written as `xhtml:link` by `sitemapXml`). English-only sites are
 * returned unchanged. Stays within the entry cap (pairs are never split).
 */
export function localizeSitemap(tc: TenantContext, entries: MetadataRoute.Sitemap): MetadataRoute.Sitemap {
  const site = tc.settings.languages;
  const langs = siteLangs(site);
  if (langs.length < 2) return entries;
  const out: MetadataRoute.Sitemap = [];
  for (const e of entries.slice(0, Math.floor(MAX_ENTRIES / langs.length))) {
    let u: URL;
    try {
      u = new URL(e.url);
    } catch {
      continue;
    }
    const path = `${u.pathname}${u.search}`;
    const languages = Object.fromEntries(Object.entries(languageAlternates(path, site)).map(([k, p]) => [k, `${u.origin}${p}`]));
    for (const l of langs) out.push({ ...e, url: `${u.origin}${localizePath(path, l, site)}`, alternates: { languages } });
  }
  return out;
}

/** robots.txt rules for a tenant host: everything for live tenants except transactional paths; nothing otherwise. */
export function buildTenantRobots(tc: TenantContext, host: string = tc.host): MetadataRoute.Robots {
  if (!tenantIsIndexable(tc)) return { rules: { userAgent: "*", disallow: "/" } };
  // the same transactional paths under the other language's prefix (/ur/cart, /ur/checkout, …)
  const other = siteLangs(tc.settings.languages).filter((l) => l !== siteDefaultLang(tc.settings.languages));
  const prefixed = other.flatMap((l) => TENANT_DISALLOW.map((p) => localizePath(p, l, tc.settings.languages)).filter((p) => p.startsWith(`/${l}/`)));
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: [...TENANT_DISALLOW, ...prefixed] }],
    sitemap: tenantUrl(tc, "/sitemap.xml", host),
  };
}

/* ───────────────────────── serialisers (route handlers) ───────────────────────── */

function xmlEscape(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");
}

function isoDate(d: Entry["lastModified"]): string | null {
  if (!d) return null;
  const date = d instanceof Date ? d : new Date(d);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

/** hreflang values a sitemap may carry (language alternates are only ever built from these). */
const HREFLANG_RE = /^(?:[a-z]{2}(?:-[A-Z]{2})?|x-default)$/;

/** `MetadataRoute.Sitemap` → sitemap.xml document (UTF-8); `alternates.languages` → `<xhtml:link rel="alternate">`. */
export function sitemapXml(entries: MetadataRoute.Sitemap): string {
  let xhtml = false;
  const body = entries
    .map((e) => {
      const parts = [`<loc>${xmlEscape(e.url)}</loc>`];
      const lm = isoDate(e.lastModified);
      if (lm) parts.push(`<lastmod>${lm}</lastmod>`);
      if (e.changeFrequency) parts.push(`<changefreq>${e.changeFrequency}</changefreq>`);
      if (typeof e.priority === "number") parts.push(`<priority>${Math.min(1, Math.max(0, e.priority)).toFixed(1)}</priority>`);
      // after the sitemap elements: the 0.9 schema allows other namespaces only at the end of <url>
      for (const [lang, href] of Object.entries(e.alternates?.languages ?? {})) {
        if (typeof href !== "string" || !HREFLANG_RE.test(lang)) continue;
        parts.push(`<xhtml:link rel="alternate" hreflang="${lang}" href="${xmlEscape(href)}"/>`);
        xhtml = true;
      }
      return `  <url>${parts.join("")}</url>`;
    })
    .join("\n");
  const ns = `xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"${xhtml ? ' xmlns:xhtml="http://www.w3.org/1999/xhtml"' : ""}`;
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset ${ns}>\n${body}\n</urlset>\n`;
}

/** `MetadataRoute.Robots` → robots.txt text. */
export function robotsTxt(r: MetadataRoute.Robots): string {
  const rules = Array.isArray(r.rules) ? r.rules : [r.rules];
  const list = (v: string | string[] | undefined) => (v == null ? [] : Array.isArray(v) ? v : [v]);
  const lines: string[] = [];
  for (const rule of rules) {
    for (const ua of list(rule.userAgent).length ? list(rule.userAgent) : ["*"]) lines.push(`User-agent: ${ua}`);
    for (const a of list(rule.allow)) lines.push(`Allow: ${a}`);
    for (const d of list(rule.disallow)) lines.push(`Disallow: ${d}`);
    if (rule.crawlDelay != null) lines.push(`Crawl-delay: ${rule.crawlDelay}`);
    lines.push("");
  }
  if (r.host) lines.push(`Host: ${r.host}`);
  for (const s of list(r.sitemap)) lines.push(`Sitemap: ${s}`);
  return `${lines.join("\n").trim()}\n`;
}

/* ───────────────────────── manifest ───────────────────────── */

/** Web app manifest for a tenant host: the tenant's name, colours and icon so "Add to home screen" looks like their brand. */
export function buildTenantManifest(tc: TenantContext, lang: Lang = "en"): MetadataRoute.Manifest {
  const meta = getTemplateMeta(tc.tenant.templateId);
  const primary = themePrimary(meta?.theme, tc.settings.branding);
  const bg = safeHex(meta?.theme.colors.bg) ?? "#ffffff";
  const icon = safeImageSrc(tc.settings.branding.faviconUrl);
  const name = displayName(tc, lang).trim() || brand.name;
  return {
    name,
    short_name: truncate(name, 12).replace(/\.\.\.$/, ""),
    description: describeTenant(tc, lang),
    id: "/",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: bg,
    theme_color: primary,
    lang: lang === "ur" ? "ur" : "en",
    dir: lang === "ur" ? "rtl" : "ltr",
    icons: icon ? [{ src: icon, sizes: "any", purpose: "any" }] : [],
  };
}

/* ───────────────────────── metadata ───────────────────────── */

/**
 * Kind of business for default titles/descriptions in `lang`: the template's niche label when it has one (a chef-knife
 * store is not "Swords & Knives", a yoga studio not "Gym & Fitness"), else the category's site label ("Shoe Store",
 * not the catalogue's "Shoes Brand"), else the category name.
 */
function categoryName(tc: TenantContext, lang: Lang): string {
  const label = getTemplateMeta(tc.tenant.templateId)?.businessType ?? tc.category.businessType;
  if (label) return (lang === "ur" && label.ur?.trim()) || label.en;
  return lang === "ur" ? tc.category.nameUr : tc.category.name;
}

/** Business name in `lang`: the Urdu name (Settings › Business) on Urdu pages when set, else `Tenant.name`. */
export function displayName(tc: TenantContext, lang: Lang): string {
  return businessName(tc.tenant.name, tc.settings, lang);
}

/** A business name inside a sentence: no trailing period, so "Corporate Travel Co." + "." does not read "Co..". */
export function nameInSentence(name: string): string {
  return name.trim().replace(/[.۔\s]+$/u, "");
}

/** The tenant's city in `lang` (Urdu pages: `cityUr`, else the Urdu name of a known city). */
function cityName(tc: TenantContext, lang: Lang): string {
  return contactPlace(tc.settings.contact, lang).city;
}

/**
 * Settings › SEO title/description are one plain string, normally English. They apply to English pages, and to
 * Urdu pages only when written in Urdu script; otherwise the localized fallback is used so Urdu pages do not
 * carry English meta.
 */
export function customSeoText(value: string | undefined, lang: Lang): string | undefined {
  const v = value?.trim();
  if (!v) return undefined;
  return lang === "ur" && !/[؀-ۿ]/.test(v) ? undefined : v;
}

/** A sentence saying what a visitor can do on the site, and (`said`) the words that show page copy already says it. */
type SiteAction = { text: string; said?: RegExp };

/** "…Order online, or book boxes…" / "آن لائن آرڈر کریں…": the copy already tells visitors to order online. */
const ORDER_ONLINE = /\border(?:ing)? online\b|\bonline order|آن لائن آرڈر/iu;

/**
 * Copy that already says where a store delivers ("delivered the same day in the city", "nationwide", "پاکستان بھر میں"):
 * the action then makes no area claim of its own, so a same-day city florist's meta does not end "…across Pakistan".
 */
const DELIVERY_AREA =
  /\bsame[- ]day\b|\b(?:in|across|within) the city\b|\bcity[- ]wide\b|\bnationwide\b|\bacross Pakistan\b|\banywhere in Pakistan\b|\bworldwide\b|اسی دن|شہر میں|شہر بھر|پاکستان بھر|پورے پاکستان|ملک بھر|دنیا بھر|پاکستان میں کہیں بھی/iu;

/**
 * What a visitor can do on the site, by category module (first match wins), in `lang`. Commerce sites say how to
 * order (cash on delivery only when it is on); nothing promises opening hours, which several templates hide.
 * `intro` is the page copy the sentence follows (if any): a cash-on-delivery or delivery-area promise it already
 * makes is not repeated.
 */
function siteAction(tc: TenantContext, lang: Lang, intro = ""): SiteAction {
  const ur = lang === "ur";
  // Copy that already promises cash on delivery gets the plain "order online" sentence, not a second COD mention.
  const codSaid = /cash on delivery|کیش آن ڈیلیوری|\bCOD\b/i.test(intro);
  const cod = tc.settings.commerce.codEnabled && !codSaid;
  if (hasModule(tc, "restaurant")) {
    const { delivery, pickup } = tc.settings.restaurant;
    if (delivery && pickup) return { text: ur ? "آن لائن آرڈر کریں — ڈیلیوری یا پک اپ۔" : "Order online for delivery or pickup.", said: ORDER_ONLINE };
    if (delivery) return { text: ur ? "آن لائن آرڈر کریں، گھر پر ڈیلیوری۔" : "Order online for home delivery.", said: ORDER_ONLINE };
    if (pickup) return { text: ur ? "آن لائن آرڈر کریں اور خود لے جائیں۔" : "Order online for pickup.", said: ORDER_ONLINE };
    return { text: ur ? "مینو اور ڈیلز دیکھیں۔" : "See the menu and deals." };
  }
  if (hasModule(tc, "medical")) {
    if (ur) return { text: cod ? "دوائیں آن لائن آرڈر کریں یا نسخہ اپلوڈ کریں، کیش آن ڈیلیوری۔" : "دوائیں آن لائن آرڈر کریں یا نسخہ اپلوڈ کریں۔" };
    return { text: cod ? "Order medicines online or upload a prescription, with cash on delivery." : "Order medicines online or upload a prescription." };
  }
  if (hasModule(tc, "ecommerce")) {
    if (codSaid) return { text: ur ? "ابھی آن لائن آرڈر کریں۔" : "Order online today.", said: ORDER_ONLINE };
    if (DELIVERY_AREA.test(intro)) {
      if (ur) return { text: cod ? "کیش آن ڈیلیوری کے ساتھ آن لائن آرڈر کریں۔" : "آن لائن آرڈر کریں، گھر پر ڈیلیوری۔" };
      return { text: cod ? "Order online with cash on delivery." : "Order online for home delivery." };
    }
    if (ur) return { text: cod ? "کیش آن ڈیلیوری کے ساتھ آن لائن آرڈر کریں، پورے پاکستان میں ڈیلیوری۔" : "آن لائن آرڈر کریں، پورے پاکستان میں ڈیلیوری۔" };
    return { text: cod ? "Order online with cash on delivery across Pakistan." : "Order online with delivery across Pakistan." };
  }
  if (hasModule(tc, "recruiting")) return { text: ur ? "تازہ نوکریاں دیکھیں اور آن لائن اپلائی کریں۔" : "Browse current jobs and apply online.", said: /\bapply online\b|آن لائن اپلائی|آن لائن درخواست/iu };
  if (hasModule(tc, "travel")) return { text: ur ? "ٹور پیکجز دیکھیں اور آن لائن یا واٹس ایپ پر بکنگ کریں۔" : "Browse tour packages and book online or on WhatsApp.", said: /\bbook (?:online|on whatsapp)\b|آن لائن بک/iu };
  if (hasModule(tc, "realestate")) return { text: ur ? "فروخت اور کرایے کی جائیدادیں دیکھیں۔" : "Browse properties for sale and rent." };
  if (hasModule(tc, "gym")) return { text: ur ? "ممبرشپ پلانز اور کلاسز دیکھیں اور آن لائن جوائن کریں۔" : "See membership plans and classes, and join online.", said: /\bjoin online\b|آن لائن جوائن/iu };
  if (hasModule(tc, "law")) return { text: ur ? "آن لائن مشاورت بک کریں۔" : "Book a consultation online.", said: /\bbook (?:a |an |your )?(?:free |online )?consultation|مشاورت بک/iu };
  // "…get a quote in minutes." / "…منٹوں میں کوٹ حاصل کریں۔" (not "کوٹنگ", a print finish)
  if (hasModule(tc, "printing")) return { text: ur ? "آن لائن پرنٹنگ کا کوٹ حاصل کریں۔" : "Get a printing quote online.", said: /\bquotes?\b|کوٹ(?!\p{L})/iu };
  return { text: ur ? "خدمات اور رابطے کی تفصیلات۔" : "Services and contact details." };
}

/** "How to order" sentence for a page in `lang` (category-aware; skips a cash-on-delivery promise `intro` already makes). */
export function siteActionText(tc: TenantContext, lang: Lang, intro = ""): string {
  return siteAction(tc, lang, intro).text;
}

/** Ends a sentence with a full stop in the script of `lang` unless it already ends with punctuation. */
export function sentence(text: string, lang: Lang): string {
  const v = text.trim().replace(/\s+/g, " ");
  return /[.!?۔؟]$/u.test(v) ? v : `${v}${lang === "ur" ? "۔" : "."}`;
}

/**
 * Default meta description when the tenant has not written one in Settings › SEO (or wrote it in the other
 * language). `lead` is page copy that describes the business (e.g. the home hero sub-headline, in `lang`);
 * without it the description is "<name> — <kind> in <city>, Pakistan." Both end with what a visitor can do on
 * the site (category-aware, see `siteAction`).
 */
export function describeTenant(tc: TenantContext, lang: Lang, lead?: string | null): string {
  const custom = customSeoText(tc.settings.seo.description, lang);
  if (custom) return truncate(custom, 300);
  // The name is always followed by " — " here, so it keeps its own period ("Karachi Pizza Co. — …"); the
  // trimmed form only matches copy that already names the business with or without that period.
  const name = displayName(tc, lang).trim();
  const intro = customSeoText(lead ?? undefined, lang);
  const action = siteAction(tc, lang, intro);
  if (intro) {
    const withName = intro.toLowerCase().includes(nameInSentence(name).toLowerCase()) ? intro : `${name} — ${intro}`;
    // Skip the action when the copy already says it: its keyword ("…Order online, or book boxes…" + "Order online for
    // delivery or pickup.", "…get a quote in minutes." + "Get a printing quote online."), else its first three words.
    const plain = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, "").replace(/\s+/g, " ").trim();
    const actionKey = plain(action.text).split(" ").slice(0, 3).join(" ");
    const said = !!action.said?.test(intro) || plain(intro).includes(actionKey);
    return truncate(said ? sentence(withName, lang) : `${sentence(withName, lang)} ${action.text}`, 300);
  }
  const city = cityName(tc, lang);
  const cat = categoryName(tc, lang);
  if (lang === "ur") return city ? `${name} — ${city} میں ${cat}۔ ${action.text}` : `${name} — ${cat}، پاکستان۔ ${action.text}`;
  return city ? `${name} — ${cat} in ${city}, Pakistan. ${action.text}` : `${name} — ${cat} in Pakistan. ${action.text}`;
}

/** Default document title (used when a page sets none). */
export function defaultTitle(tc: TenantContext, lang: Lang): string {
  const custom = customSeoText(tc.settings.seo.title, lang);
  if (custom) return truncate(custom, 120);
  const city = cityName(tc, lang);
  const cat = categoryName(tc, lang);
  const name = displayName(tc, lang);
  // within the ~60 characters a result shows: the city goes first, then the kind of business
  const full = city ? `${name} — ${cat}${lang === "ur" ? "،" : ","} ${city}` : `${name} — ${cat}`;
  if (full.length <= TITLE_MAX) return full;
  const short = `${name} — ${cat}`;
  return short.length <= TITLE_MAX ? short : cutAtWord(name, TITLE_MAX);
}

/** Absolute, validated share image for a tenant (Settings › SEO first, then the given fallback e.g. hero image). */
export function tenantOgImage(tc: TenantContext, fallback?: string | null, host: string = tc.host): string | null {
  for (const candidate of [tc.settings.seo.ogImageUrl, fallback]) {
    const safe = safeImageSrc(candidate);
    if (!safe || safe.startsWith("data:") || safe.startsWith("blob:")) continue;
    return safe.startsWith("/") ? tenantUrl(tc, safe, host) : safe;
  }
  return null;
}

/**
 * The site's own share photo for pages without one: the home hero image (or first slide). Read from the cached
 * section rows the page already loaded (React `cache` + tagged data cache), so it costs no extra query; null when the
 * template has no hero photo or the lookup fails.
 */
export async function siteShareImage(tc: TenantContext): Promise<string | null> {
  try {
    const meta = getTemplateMeta(tc.tenant.templateId);
    if (!meta) return null;
    const sections = await loadSections(tc.tenant.id, meta, tenantDataTtl(tc.tenant.isDemo));
    const hero = sections.hero?.enabled === false ? undefined : (sections.hero?.data as { image?: unknown; slides?: unknown } | undefined);
    const slides = Array.isArray(hero?.slides) ? hero.slides : [];
    for (const c of [hero?.image, slides[0]]) if (typeof c === "string" && safeImageSrc(c)) return c;
    return null;
  } catch {
    return null;
  }
}

/** Share image size platforms render (Facebook / WhatsApp / X large card): 1.91:1. */
const OG_W = 1200;
const OG_H = 630;

/**
 * og:image entry for an absolute image URL. A CDN photo that resizes by URL (Unsplash) is requested at exactly
 * 1200×630 (centre crop, as the platforms crop anyway), so the declared size is true; other images carry no size.
 */
export function ogImageEntry(url: string, alt: string): { url: string; width?: number; height?: number; alt: string } {
  const sized = resizeImageUrl(url, OG_W, { ratio: OG_W / OG_H });
  return sized ? { url: sized, width: OG_W, height: OG_H, alt } : { url, alt };
}

/**
 * Share image for a page, absolute: the page's own photo (product, category, post…), else Settings › SEO, else the
 * site's hero photo, else the logo. Unsafe values (javascript:, data:, blob:) are skipped.
 */
export function pageShareImage(tc: TenantContext, pageImage: string | null | undefined, siteImage: string | null | undefined, host: string = tc.host): string | null {
  for (const candidate of [pageImage, tc.settings.seo.ogImageUrl, siteImage, tc.settings.branding.logoUrl]) {
    const safe = safeImageSrc(candidate);
    if (!safe || safe.startsWith("data:") || safe.startsWith("blob:")) continue;
    return safe.startsWith("/") ? tenantUrl(tc, safe, host) : safe;
  }
  return null;
}

const NOINDEX = { index: false, follow: false, noarchive: true, googleBot: { index: false, follow: false } } as const;
const NOINDEX_FOLLOW = { index: false, follow: true, googleBot: { index: false, follow: true } } as const;

const GOOGLEBOT = { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1, "max-video-preview": -1 } as const;

/**
 * Base metadata for every page on a tenant host (set in the tenant root layout). Pages add `title`,
 * `description`, `alternates` (canonical + hreflang) and OG images; `metadataBase` makes relative values absolute.
 * DRAFT / SUSPENDED / demo tenants are `noindex`. `host` defaults to the canonical host (`canonicalHost`).
 */
export async function tenantMetadata(tc: TenantContext, lang: Lang, host?: string, siteImage: string | null = null): Promise<Metadata> {
  return buildTenantMetadata(tc, lang, host ?? (await canonicalHost(tc)), siteImage);
}

/** Pure part of `tenantMetadata`: metadataBase and og:url on `host`, og:url = the home page in `lang`. */
export function buildTenantMetadata(tc: TenantContext, lang: Lang, host: string = tc.host, siteImage: string | null = null): Metadata {
  const origin = tenantOrigin(tc, host);
  const name = displayName(tc, lang);
  const title = defaultTitle(tc, lang);
  const description = clampDescription(describeTenant(tc, lang));
  const image = pageShareImage(tc, null, siteImage, host);
  const icon = safeImageSrc(tc.settings.branding.faviconUrl);
  const indexable = tenantIsIndexable(tc);
  const urdu = tc.settings.languages.urduEnabled;
  return {
    metadataBase: new URL(origin),
    title: { default: title, template: `%s | ${name}` },
    description,
    applicationName: name,
    generator: brand.name,
    manifest: "/manifest.webmanifest",
    icons: icon ? { icon: [{ url: icon }], apple: [{ url: icon }] } : undefined,
    formatDetection: { telephone: true, email: true, address: false },
    openGraph: {
      type: "website",
      siteName: name,
      locale: ogLocale(lang),
      alternateLocale: urdu ? [ogLocale(otherLang(lang))] : undefined,
      title,
      description,
      url: tenantLangUrl(tc, "/", lang, host),
      images: image ? [ogImageEntry(image, name)] : undefined,
    },
    twitter: {
      card: image ? "summary_large_image" : "summary",
      title,
      description,
      images: image ? [{ url: ogImageEntry(image, name).url, alt: name }] : undefined,
    },
    robots: indexable ? { index: true, follow: true, googleBot: GOOGLEBOT } : NOINDEX,
  };
}

export interface TenantPageMetadataInput {
  /** Page title without the business name (the layout template appends ` | <name>`), or a full title with `absoluteTitle`. */
  title?: string;
  absoluteTitle?: boolean;
  description?: string;
  /** Path of this page, e.g. "/shop/lawn-3pc" — becomes the canonical URL and og:url. */
  path: string;
  /** Page-specific share image (product photo, post cover…); falls back to Settings › SEO, the hero photo, the logo. */
  image?: string | null;
  /**
   * What the page is about, for a fuller description when the page's own one is under ~50 characters (e.g. a product
   * whose short text is "Hand-made, gift boxed."): "<store>: <name> — <category>. <own text> <how to order>".
   */
  subject?: { name: string; category?: string | null };
  type?: "website" | "article";
  publishedTime?: string;
  modifiedTime?: string;
  /** `true`: noindex, nofollow (cart, checkout, orders); `"follow"`: noindex but follow links (search results). */
  noIndex?: boolean | "follow";
  /** Site-wide fallback share image (hero photo); `tenantPageMetadata` looks it up when omitted. */
  siteImage?: string | null;
}

/**
 * A page's meta description: its own text when it says enough, else a fuller one in the page language, always within
 * 160 characters (whole sentences when possible, see `clampDescription`).
 *  - no own text → the site description (`describeTenant`);
 *  - own text under ~50 characters → "<store>: <subject> — <category>. <own text> <how to order>" for a page about
 *    something (product, category), else "<own text> <site description>".
 */
export function pageDescription(tc: TenantContext, lang: Lang, own: string | undefined, subject?: TenantPageMetadataInput["subject"]): string {
  const text = squash(own ?? "");
  if (!text) return clampDescription(describeTenant(tc, lang));
  if (text.length >= DESCRIPTION_MIN) return clampDescription(text);
  const name = subject?.name?.trim();
  if (!name) return clampDescription(`${sentence(text, lang)} ${describeTenant(tc, lang)}`);
  const store = nameInSentence(displayName(tc, lang));
  const cat = subject?.category?.trim();
  const lead = sentence(`${store}: ${name}${cat && cat !== name ? ` — ${cat}` : ""}`, lang);
  return clampDescription(`${lead} ${sentence(text, lang)} ${siteAction(tc, lang, text).text}`);
}

/**
 * Per-page metadata on a tenant host (pure; `tenantPageMetadata` adds the site image + canonical host lookups). Next.js
 * replaces (does not deep-merge) `openGraph`/`twitter` from the layout when a page sets them, so this builds the
 * complete objects. Titles are absolute "<page> | <store>" within 60 characters (store name shortened or dropped,
 * `composeTitle`).
 *
 * Canonical = `host` + the language prefix of `lang` when it is not the site's default + `path` (src/lib/lang-url.ts).
 * `lang` is the page's language (root param), never a cookie: a visitor with an Urdu cookie on an unprefixed URL gets
 * the Urdu page, whose canonical is the /ur URL. Pages that are not `noIndex` on a site with Urdu enabled also carry the
 * hreflang set (`en`, `ur`, `x-default` = default language). og:url = the canonical URL.
 */
export function buildTenantPageMetadata(tc: TenantContext, lang: Lang, input: TenantPageMetadataInput, host: string = tc.host): Metadata {
  const name = displayName(tc, lang);
  const rawTitle = input.title?.trim();
  const fullTitle = rawTitle ? (input.absoluteTitle ? truncate(rawTitle, 120) : composeTitle(rawTitle, name)) : defaultTitle(tc, lang);
  const description = pageDescription(tc, lang, input.description, input.subject);
  const image = pageShareImage(tc, input.image, input.siteImage, host);
  const path = input.path.startsWith("/") ? input.path : `/${input.path}`;
  const indexable = tenantIsIndexable(tc) && !input.noIndex;
  const og = image ? ogImageEntry(image, fullTitle) : null;
  const canonical = tenantLangUrl(tc, path, lang, host);
  const languages = input.noIndex ? undefined : tenantLanguageAlternates(tc, path, host);
  return {
    ...(rawTitle ? { title: { absolute: fullTitle } } : {}),
    description,
    alternates: languages ? { canonical, languages } : { canonical },
    openGraph: {
      type: input.type ?? "website",
      siteName: name,
      locale: ogLocale(lang),
      alternateLocale: tc.settings.languages.urduEnabled ? [ogLocale(otherLang(lang))] : undefined,
      url: canonical,
      title: fullTitle,
      description,
      images: og ? [og] : undefined,
      ...(input.type === "article" ? { publishedTime: input.publishedTime, modifiedTime: input.modifiedTime } : {}),
    },
    twitter: {
      card: og ? "summary_large_image" : "summary",
      title: fullTitle,
      description,
      images: og ? [{ url: og.url, alt: fullTitle }] : undefined,
    },
    ...(indexable ? {} : { robots: input.noIndex === "follow" && tenantIsIndexable(tc) ? NOINDEX_FOLLOW : NOINDEX }),
  };
}

/**
 * `buildTenantPageMetadata` with the site's hero photo as the last-resort share image, so every page has one, and the
 * canonical host (`canonicalHost`) unless `host` is given.
 */
export async function tenantPageMetadata(tc: TenantContext, lang: Lang, input: TenantPageMetadataInput, host?: string): Promise<Metadata> {
  const [siteImage, h] = await Promise.all([input.siteImage !== undefined ? input.siteImage : siteShareImage(tc), host ?? canonicalHost(tc)]);
  return buildTenantPageMetadata(tc, lang, { ...input, siteImage }, h);
}

/**
 * Head for a 404 on a tenant host, exported by `(site)/not-found.tsx`. When a page calls `notFound()`, Next
 * resolves metadata from the layouts plus the nearest not-found file and skips the page's own
 * `generateMetadata`, so without this the 404 carried the home title and description. The tenant layout's
 * title template appends " | <name>".
 */
export async function tenantNotFoundMetadata(): Promise<Metadata> {
  const tc = await getSiteTenant().catch(() => null);
  const lang: Lang = tc ? await siteLang() : "en";
  const title = t(ui.pageNotFound, lang);
  const description = t(ui.pageNotFoundText, lang);
  const image = tc ? pageShareImage(tc, null, await siteShareImage(tc)) : null;
  const og = image ? ogImageEntry(image, title) : null;
  return {
    title,
    description,
    robots: { index: false, follow: true },
    openGraph: { title, description, ...(tc ? { siteName: displayName(tc, lang) } : {}), ...(og ? { images: [og] } : {}) },
    twitter: { card: og ? "summary_large_image" : "summary", title, description, ...(og ? { images: [{ url: og.url, alt: title }] } : {}) },
  };
}

/** Viewport for tenant pages: brand colour for the browser chrome, light colour scheme (templates are light-first). */
export function tenantViewport(tc: TenantContext): Viewport {
  const meta = getTemplateMeta(tc.tenant.templateId);
  return {
    width: "device-width",
    initialScale: 1,
    themeColor: themePrimary(meta?.theme, tc.settings.branding),
    colorScheme: "light",
  };
}

/* ───────────────────────── schema.org JSON-LD ───────────────────────── */

export type JsonLdObject = Record<string, unknown>;

/** schema.org LocalBusiness subtype per business category. */
export const BUSINESS_TYPE: Record<CategoryKey, string> = {
  kitchen: "HomeGoodsStore",
  printing: "LocalBusiness",
  clothing: "ClothingStore",
  shoes: "ShoeStore",
  gifts: "Store",
  blades: "Store",
  recruiting: "EmploymentAgency",
  travel: "TravelAgency",
  pizza: "Restaurant",
  sports: "SportingGoodsStore",
  gym: "ExerciseGym",
  bakery: "Bakery",
  law: "LegalService",
  electronics: "ElectronicsStore",
  medical: "Pharmacy",
  realestate: "RealEstateAgent",
};

const DAY_URIS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"].map((d) => `https://schema.org/${d}`);
const HHMM_RE = /^([01]?\d|2[0-4]):[0-5]\d$/;

function openingHours(tc: TenantContext): JsonLdObject[] {
  const out: JsonLdObject[] = [];
  for (const h of tc.settings.hours) {
    if (h.closed || !HHMM_RE.test(h.open) || !HHMM_RE.test(h.close)) continue;
    const day = DAY_URIS[h.day];
    if (!day) continue;
    out.push({ "@type": "OpeningHoursSpecification", dayOfWeek: day, opens: h.open.padStart(5, "0"), closes: h.close.padStart(5, "0") });
  }
  return out;
}

function safeEmail(v: string | undefined): string | undefined {
  const e = (v ?? "").trim();
  return e && e.length <= 254 && /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/.test(e) ? e : undefined;
}

function compact(o: JsonLdObject): JsonLdObject {
  return Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined && v !== null && v !== "" && !(Array.isArray(v) && v.length === 0)));
}

export function businessId(tc: TenantContext, host: string = tc.host): string {
  return `${tenantOrigin(tc, host)}/#business`;
}

/**
 * LocalBusiness (category subtype) for the tenant. Only validated values are emitted: PK-normalised phone,
 * syntactically valid e-mail, http(s) social links, absolute image URLs.
 */
export function localBusinessJsonLd(tc: TenantContext, opts: { lang?: Lang; host?: string; logo?: string | null; image?: string | null } = {}): JsonLdObject {
  const lang = opts.lang ?? "en";
  const host = opts.host ?? tc.host;
  const origin = tenantOrigin(tc, host);
  const c = tc.settings.contact;
  const phone = normalizePkPhone(c.phone) ?? undefined;
  const logo = tenantOgImage({ ...tc, settings: { ...tc.settings, seo: { ...tc.settings.seo, ogImageUrl: undefined } } }, opts.logo ?? tc.settings.branding.logoUrl, host);
  const image = tenantOgImage(tc, opts.image, host) ?? logo;
  const sameAs = Object.values(tc.settings.social)
    .map((u) => safeExternalUrl(u))
    .filter((u): u is string => Boolean(u));
  // Urdu pages carry the Urdu address when the tenant entered one; street and city then stay in the same script.
  const place = contactPlace(c, lang);
  const urduStreet = lang === "ur" && !!c.addressUr?.trim();
  const street = urduStreet ? place.address : c.address.trim();
  const city = urduStreet || !street ? place.city : c.city.trim();
  const address = street || city ? compact({ "@type": "PostalAddress", streetAddress: street || undefined, addressLocality: city || undefined, addressCountry: "PK" }) : undefined;
  const sells = hasModule(tc, "ecommerce") || hasModule(tc, "restaurant");
  return compact({
    "@context": "https://schema.org",
    "@type": BUSINESS_TYPE[tc.category.key] ?? "LocalBusiness",
    "@id": businessId(tc, host),
    name: displayName(tc, lang),
    alternateName: displayName(tc, lang) !== tc.tenant.name ? tc.tenant.name : undefined,
    url: origin,
    description: describeTenant(tc, lang),
    image: image ? [image] : undefined,
    logo: logo ?? undefined,
    telephone: phone,
    email: safeEmail(c.email),
    address,
    areaServed: { "@type": "Country", name: "Pakistan" },
    openingHoursSpecification: openingHours(tc),
    sameAs,
    currenciesAccepted: sells ? "PKR" : undefined,
    paymentAccepted: sells && tc.settings.commerce.codEnabled ? "Cash on Delivery" : undefined,
    ...(tc.category.key === "pizza" ? { servesCuisine: "Pizza" } : {}),
  });
}

/** WebSite node linking to the business (enables sitelinks / knowledge panel association). */
export function webSiteJsonLd(tc: TenantContext, host: string = tc.host): JsonLdObject {
  const origin = tenantOrigin(tc, host);
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${origin}/#website`,
    url: origin,
    name: tc.tenant.name,
    inLanguage: tc.settings.languages.urduEnabled ? ["en", "ur"] : ["en"],
    publisher: { "@id": businessId(tc, host) },
  };
}

export interface BreadcrumbItem {
  name: string;
  path: string;
}

/**
 * BreadcrumbList with absolute item URLs. With `lang`, each item is the URL of that language (`/ur/…` on an
 * English-default site), so an Urdu page's trail points at Urdu pages like its canonical and hreflang do.
 */
export function breadcrumbJsonLd(tc: TenantContext, items: BreadcrumbItem[], host: string = tc.host, lang?: Lang): JsonLdObject {
  const url = (path: string) => (lang ? tenantLangUrl(tc, path, lang, host) : tenantUrl(tc, path, host));
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((it, i) => ({ "@type": "ListItem", position: i + 1, name: it.name, item: url(it.path) })),
  };
}

/** Serialise JSON-LD for an inline `<script type="application/ld+json">` (escaping: see `@/lib/json-ld`). */
export { jsonLdString } from "@/lib/json-ld";
