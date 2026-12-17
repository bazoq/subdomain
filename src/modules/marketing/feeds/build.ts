/**
 * Product feeds for Google Merchant Center (RSS 2.0 + `g:` namespace), TikTok Catalog (same Google format) and Meta
 * Commerce Manager (CSV, Meta's primary template). Pure: data in, string out (unit-tested in tests/unit/feeds.test.ts).
 *
 * Rules
 *  - one item per product, or one per active variant (`item_group_id` = product id, id = variant id: the same ids the
 *    browser events use, so catalog ads match);
 *  - availability: "in stock" / "out of stock"; made-to-order products are "preorder" with `availability_date`
 *    = now + lead time (Meta / TikTok have no "backorder");
 *  - price "N PKR"; a higher compare-at price becomes `price` and the selling price `sale_price`;
 *  - brand (attribute "brand", else the store name), condition new, identifier_exists no (handmade, no GTIN);
 *  - product_type = category path ("Swords > Katanas"), google_product_category (numeric taxonomy id) and
 *    custom_label_0 = ad-policy group (kitchen / accessory / outdoor / folding / sword / dagger / other) so campaigns and
 *    product sets can include only what each platform allows (see docs/work-log/.../marketing.md "Ad policy");
 *  - absolute URLs only; at most 10 additional images.
 */

export type AdGroup = "kitchen" | "accessory" | "outdoor" | "folding" | "sword" | "dagger" | "other";
export const AD_GROUPS: readonly AdGroup[] = ["kitchen", "accessory", "outdoor", "folding", "sword", "dagger", "other"];

export interface FeedVariant {
  id: string;
  name: string;
  options: Record<string, string>;
  price: number | null;
  sku: string | null;
  stock: number;
  imageUrl: string | null;
}

export interface FeedProduct {
  id: string;
  slug: string;
  /** English name / description (feeds are submitted in English) */
  name: string;
  description: string;
  price: number;
  comparePrice: number | null;
  sku: string | null;
  stock: number;
  trackStock: boolean;
  madeToOrder: boolean;
  leadTimeDays: number | null;
  images: string[];
  brand: string | null;
  /** English category names from the root down, e.g. ["Swords", "Katanas"] (empty when uncategorised) */
  categoryPath: string[];
  categorySlugs: string[];
  variants: FeedVariant[];
}

export interface FeedContext {
  /** absolute origin of the store, e.g. https://damascusforge.pk */
  origin: string;
  storeName: string;
  now: Date;
}

export interface FeedItem {
  id: string;
  itemGroupId: string | null;
  title: string;
  description: string;
  link: string;
  imageLink: string | null;
  additionalImageLinks: string[];
  availability: "in stock" | "out of stock" | "preorder";
  availabilityDate: string | null;
  price: string;
  salePrice: string | null;
  brand: string;
  productType: string | null;
  googleProductCategory: string | null;
  adGroup: AdGroup;
  color: string | null;
  size: string | null;
  material: string | null;
  mpn: string | null;
}

/* ───────────── text helpers ───────────── */

/** Markdown / HTML → plain text on one line per paragraph. */
export function feedText(value: string, max: number): string {
  const s = value
    .replace(/<[^>]*>/g, " ")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/^\s*(?:#{1,6}|>|[-*+]|\d+\.)\s+/gm, "")
    .replace(/\*\*|__|[*`~]/g, "")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F￾￿]/g, "")
    .replace(/[ \t]+/g, " ")
    .replace(/\s*\n\s*/g, "\n")
    .replace(/\n{2,}/g, "\n")
    .trim();
  if (s.length <= max) return s;
  const cut = s.slice(0, max - 1);
  const at = cut.lastIndexOf(" ");
  return `${(at > max * 0.6 ? cut.slice(0, at) : cut).trimEnd()}…`;
}

export const pkr = (n: number) => `${Math.round(n)} PKR`;

function absoluteUrl(origin: string, raw: string | null | undefined): string | null {
  const v = (raw ?? "").trim();
  if (!v || /\s/.test(v)) return null;
  if (v.startsWith("/") && !v.startsWith("//")) return `${origin}${v}`;
  try {
    const u = new URL(v);
    return u.protocol === "https:" || u.protocol === "http:" ? u.toString() : null;
  } catch {
    return null;
  }
}

/* ───────────── classification ───────────── */

/** Whole-word match (plural / -er / -ing forms allowed): "sword" matches "Swords", not "Swordfish". */
const has = (text: string, words: readonly string[]) =>
  words.some((w) => new RegExp(`(^|[^a-z])${w}(?:s|es|er|ers|ing)?(?![a-z])`, "i").test(text));

const W = {
  kitchen: ["kitchen", "chef", "cleaver", "santoku", "nakiri", "gyuto", "paring", "bread knife", "bread knives", "carving", "steak knife", "steak knives", "culinary", "cook", "bbq", "butcher"],
  sharpener: ["sharpen", "whetstone", "honing", "strop"],
  sheath: ["sheath", "scabbard", "holster", "pouch"],
  stand: ["stand", "display", "wall mount", "rack"],
  block: ["knife block", "knife holder", "magnetic strip"],
  care: ["knife oil", "blade oil", "camellia oil", "care kit", "cleaning kit", "polish", "wax", "gift box", "lanyard"],
  machete: ["machete"],
  axe: ["axe", "hatchet", "tomahawk"],
  outdoor: ["hunting", "survival", "outdoor", "bushcraft", "camping", "skinning", "skinner", "fishing", "fillet", "bowie"],
  folding: ["folding", "pocket", "edc", "multitool", "multi-tool", "flipper", "jackknife"],
  sword: ["sword", "katana", "sabre", "saber", "talwar", "tulwar", "scimitar", "claymore", "wakizashi", "longsword", "rapier", "gladius", "shamshir"],
  dagger: ["dagger", "kukri", "khukri", "karambit", "combat", "tactical", "throwing", "stiletto", "push knife", "kunai", "dirk"],
} as const;
const ACCESSORY = [...W.sharpener, ...W.sheath, ...W.block, ...W.care];
/** stands only when they are the product ("Katana Display Stand"), not an adjective ("Display Katana") */
const STAND_NOUN = /(?:^|[^a-z])(?:stand|display|rack|wall mount)s?\s*$/i;

/** The product itself, without what comes with it: "Chef Knife with Leather Sheath" → "Chef Knife". */
const headPhrase = (name: string) => name.split(/\s(?:with|and|plus|incl\.?|including|\+|&)\s|\s[–—-]\s|[,(]/i)[0];

function groupOfText(text: string): AdGroup | null {
  if (has(text, ACCESSORY) || text.split("|").some((part) => STAND_NOUN.test(part))) return "accessory";
  if (has(text, W.kitchen)) return "kitchen";
  if (has(text, W.dagger)) return "dagger";
  if (has(text, W.sword)) return "sword";
  if (has(text, W.folding)) return "folding";
  if (has(text, [...W.outdoor, ...W.machete, ...W.axe])) return "outdoor";
  return null;
}

const categoryText = (p: Pick<FeedProduct, "categoryPath" | "categorySlugs">) =>
  [...p.categoryPath, ...p.categorySlugs.map((s) => s.replace(/-/g, " "))].join(" | ");

/**
 * Ad-policy group of a product: from its name (what the product is: accessories first, so "Katana Display Stand" is an
 * accessory), else from its category path; "other" when neither says.
 */
export function adGroupOf(p: Pick<FeedProduct, "categoryPath" | "categorySlugs" | "name">): AdGroup {
  return groupOfText(headPhrase(p.name)) ?? groupOfText(categoryText(p)) ?? "other";
}

/** Google product taxonomy id (works for Google, Meta and TikTok), only where the match is clear. */
export function googleCategoryOf(p: Pick<FeedProduct, "categoryPath" | "categorySlugs" | "name">, group: AdGroup = adGroupOf(p)): string | null {
  const text = `${headPhrase(p.name)} | ${categoryText(p)}`;
  switch (group) {
    case "kitchen":
      if (has(text, W.block)) return "5157"; // Home & Garden > Kitchen & Dining > Kitchen Tools & Utensils > Kitchen Organizers > Knife Blocks & Holders
      if (has(text, W.sharpener)) return "752"; // Home & Garden > Kitchen & Dining > Kitchen Appliances > Knife Sharpeners
      return "665"; // Home & Garden > Kitchen & Dining > Kitchen Tools & Utensils > Kitchen Knives
    case "accessory":
      if (has(text, W.sharpener)) return has(text, W.kitchen) ? "752" : "1644"; // … > Knife Sharpeners | Hardware > Tools > Sharpeners
      if (has(text, W.block)) return "5157";
      if (has(text, W.sheath)) return "4031"; // Hardware > Hardware Accessories > Tool Storage & Organization > Tool Sheaths
      if (has(text, W.stand)) return "1340"; // Arts & Entertainment > … > Collectible Weapons > Sword Stands & Displays
      return null;
    case "outdoor":
      if (has(text, W.machete)) return "505292"; // Home & Garden > Lawn & Garden > Gardening > Gardening Tools > Gardening Sickles & Machetes
      if (has(text, W.axe)) return "1171"; // Hardware > Tools > Axes
      return "3495"; // Sporting Goods > Outdoor Recreation > Camping & Hiking > Camping Tools > Hunting & Survival Knives
    case "folding":
      return "4095"; // Sporting Goods > Outdoor Recreation > Camping & Hiking > Camping Tools > Multifunction Tools & Knives
    case "sword":
      return "221"; // Arts & Entertainment > Hobbies & Creative Arts > Collectibles > Collectible Weapons > Collectible Swords
    case "dagger":
      return "5311"; // Arts & Entertainment > Hobbies & Creative Arts > Collectibles > Collectible Weapons > Collectible Knives
    default:
      return null;
  }
}

/* ───────────── items ───────────── */

const OPTION_KEYS: Record<"color" | "size" | "material", RegExp> = {
  color: /^(colou?r|رنگ)$/i,
  size: /^(size|length|سائز|لمبائی)$/i,
  material: /^(material|steel|handle|میٹیریل)$/i,
};

function option(v: FeedVariant | null, key: keyof typeof OPTION_KEYS): string | null {
  if (!v) return null;
  for (const [k, val] of Object.entries(v.options)) if (OPTION_KEYS[key].test(k.trim()) && val) return String(val).slice(0, 100);
  return null;
}

function availabilityFor(p: FeedProduct, v: FeedVariant | null): FeedItem["availability"] {
  if (p.madeToOrder) return "preorder";
  if (!p.trackStock) return "in stock";
  const stock = v ? v.stock : p.variants.length ? p.variants.reduce((n, x) => n + Math.max(0, x.stock), 0) : p.stock;
  return stock > 0 ? "in stock" : "out of stock";
}

/** Feed items of one product (one per variant when it has variants). */
export function productFeedItems(p: FeedProduct, ctx: FeedContext): FeedItem[] {
  const group = adGroupOf(p);
  const googleCategory = googleCategoryOf(p, group);
  const productType = p.categoryPath.length ? p.categoryPath.map((c) => feedText(c, 120)).join(" > ").slice(0, 750) : null;
  const link = `${ctx.origin}/shop/${encodeURIComponent(p.slug)}`;
  const images = Array.from(new Set(p.images.map((u) => absoluteUrl(ctx.origin, u)).filter((u): u is string => !!u)));
  const brand = feedText(p.brand?.trim() || ctx.storeName, 70) || ctx.storeName;
  const description = feedText(p.description, 5000) || feedText(p.name, 150);
  const leadDays = Math.min(120, Math.max(1, p.leadTimeDays ?? 14));
  const availabilityDate = p.madeToOrder ? `${new Date(ctx.now.getTime() + leadDays * 86_400_000).toISOString().slice(0, 16)}Z` : null;

  const build = (v: FeedVariant | null): FeedItem => {
    const selling = v?.price ?? p.price;
    // the compare-at price belongs to the product price (as on the product page)
    const compare = p.comparePrice && p.comparePrice > selling && selling === p.price ? p.comparePrice : null;
    const vImage = v ? absoluteUrl(ctx.origin, v.imageUrl) : null;
    const allImages = vImage ? [vImage, ...images.filter((i) => i !== vImage)] : images;
    return {
      id: v ? v.id : p.id,
      itemGroupId: v ? p.id : null,
      title: feedText(v ? `${p.name} – ${v.name}` : p.name, 150),
      description,
      // the product page has no variant pre-selection yet (?variant=… would be ignored), so all variants share it
      link,
      imageLink: allImages[0] ?? null,
      additionalImageLinks: allImages.slice(1, 11),
      availability: availabilityFor(p, v),
      availabilityDate,
      price: pkr(compare ?? selling),
      salePrice: compare ? pkr(selling) : null,
      brand,
      productType,
      googleProductCategory: googleCategory,
      adGroup: group,
      color: option(v, "color"),
      size: option(v, "size"),
      material: option(v, "material"),
      mpn: (v?.sku ?? p.sku)?.trim().slice(0, 70) || null,
    };
  };
  return p.variants.length ? p.variants.map((v) => build(v)) : [build(null)];
}

/** Every feed item; items without an image are dropped (all three platforms reject them). Optional ad-group filter. */
export function buildFeedItems(products: FeedProduct[], ctx: FeedContext, opts: { groups?: readonly AdGroup[] } = {}): FeedItem[] {
  const allow = opts.groups?.length ? new Set(opts.groups) : null;
  return products.flatMap((p) => productFeedItems(p, ctx)).filter((i) => i.imageLink && (!allow || allow.has(i.adGroup)));
}

/** `?groups=kitchen,accessory` → valid groups (unknown values ignored). */
export function parseGroups(raw: string | null | undefined): AdGroup[] {
  if (!raw) return [];
  const want = raw.toLowerCase().split(/[\s,]+/);
  return AD_GROUPS.filter((g) => want.includes(g));
}

/* ───────────── Google / TikTok XML ───────────── */

export function xmlEscape(s: string): string {
  return (
    s
        .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F￾￿]/g, "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&apos;")
  );
}

const tag = (name: string, value: string | null | undefined) => (value ? `<${name}>${xmlEscape(value)}</${name}>` : "");

/** RSS 2.0 feed with the Google Merchant `g:` namespace (also accepted by TikTok Catalog). */
export function googleFeedXml(items: FeedItem[], channel: { title: string; link: string; description: string }): string {
  const body = items
    .map((i) =>
      [
        "<item>",
        tag("g:id", i.id),
        tag("title", i.title),
        tag("description", i.description),
        tag("link", i.link),
        tag("g:image_link", i.imageLink),
        ...i.additionalImageLinks.map((u) => tag("g:additional_image_link", u)),
        tag("g:availability", i.availability.replace(/ /g, "_")),
        tag("g:availability_date", i.availabilityDate),
        tag("g:price", i.price),
        tag("g:sale_price", i.salePrice),
        tag("g:brand", i.brand),
        tag("g:condition", "new"),
        tag("g:identifier_exists", "no"),
        tag("g:mpn", i.mpn),
        tag("g:product_type", i.productType),
        tag("g:google_product_category", i.googleProductCategory),
        tag("g:item_group_id", i.itemGroupId),
        tag("g:color", i.color),
        tag("g:size", i.size),
        tag("g:material", i.material),
        tag("g:custom_label_0", i.adGroup),
        "</item>",
      ]
        .filter(Boolean)
        .join(""),
    )
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">
<channel>
${tag("title", channel.title)}
${tag("link", channel.link)}
${tag("description", channel.description)}
${body}
</channel>
</rss>
`;
}

/* ───────────── Meta CSV ───────────── */

export const META_COLUMNS = [
  "id",
  "title",
  "description",
  "availability",
  "availability_date",
  "condition",
  "price",
  "sale_price",
  "link",
  "image_link",
  "additional_image_link",
  "brand",
  "item_group_id",
  "google_product_category",
  "product_type",
  "color",
  "size",
  "material",
  "custom_label_0",
] as const;

/** RFC 4180 field: quoted when it contains a comma, quote or line break; leading = + - @ neutralised (CSV injection). */
export function csvField(value: string | null | undefined): string {
  let v = (value ?? "").replace(/\r\n?/g, "\n");
  if (/^[=+\-@\t]/.test(v)) v = `'${v}`;
  return /[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v;
}

/** Meta Commerce Manager data feed (CSV, header row + one row per item). */
export function metaFeedCsv(items: FeedItem[]): string {
  const rows = items.map((i) => {
    const values: Record<(typeof META_COLUMNS)[number], string | null> = {
      id: i.id,
      title: i.title,
      description: i.description,
      availability: i.availability,
      availability_date: i.availabilityDate,
      condition: "new",
      price: i.price,
      sale_price: i.salePrice,
      link: i.link,
      image_link: i.imageLink,
      additional_image_link: i.additionalImageLinks.join(","),
      brand: i.brand,
      item_group_id: i.itemGroupId,
      google_product_category: i.googleProductCategory,
      product_type: i.productType,
      color: i.color,
      size: i.size,
      material: i.material,
      custom_label_0: i.adGroup,
    };
    return META_COLUMNS.map((c) => csvField(values[c])).join(",");
  });
  return `${META_COLUMNS.join(",")}\n${rows.join("\n")}${rows.length ? "\n" : ""}`;
}
