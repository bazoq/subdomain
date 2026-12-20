import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import { CATEGORY_MAP, type CategoryKey } from "@/lib/categories";
import { parseSettings } from "@/lib/tenant-settings";
import { setLogSink } from "@/lib/log";
import type { TenantContext } from "@/server/tenant";

/**
 * Per-tenant SEO builders (src/server/site-seo.ts): sitemap / robots / manifest / metadata / JSON-LD.
 * Prisma is replaced by an in-memory `findMany` per collection — no database. Every value that reaches
 * a URL, `<meta>` or JSON-LD must be validated, so the negative cases (bad slugs, javascript: links,
 * malformed phone/email, DB failure) matter as much as the happy path.
 */

const rows = vi.hoisted(() => ({
  sitePage: [] as Array<{ slug: string; updatedAt?: Date | null }>,
  tenantPost: [] as Array<{ slug: string; updatedAt?: Date | null }>,
  product: [] as Array<{ slug: string; updatedAt?: Date | null; categoryId?: string | null }>,
  productCategory: [] as Array<{ id: string; parentId: string | null; sortOrder: number; isActive: boolean; slug: string }>,
  job: [] as Array<{ slug: string; updatedAt?: Date | null }>,
  travelPackage: [] as Array<{ slug: string; updatedAt?: Date | null }>,
  property: [] as Array<{ slug: string; updatedAt?: Date | null }>,
  service: [] as Array<{ slug: string }>,
  teamMember: [] as Array<{ slug: string }>,
  domain: [] as Array<{ hostname: string; isPrimary: boolean }>,
  fail: false,
  calls: [] as string[],
}));

vi.mock("@/server/db", () => {
  const table = (name: keyof typeof rows) => ({
    findMany: vi.fn(async () => {
      rows.calls.push(name);
      if (rows.fail) throw new Error("connection refused");
      return rows[name];
    }),
  });
  return {
    db: {
      sitePage: table("sitePage"),
      tenantPost: table("tenantPost"),
      product: table("product"),
      productCategory: table("productCategory"),
      job: table("job"),
      travelPackage: table("travelPackage"),
      property: table("property"),
      service: table("service"),
      teamMember: table("teamMember"),
      domain: table("domain"),
    },
  };
});

// unstable_cache runs the lookup directly (no Next data cache in unit tests); revalidate.ts needs the rest.
vi.mock("next/cache", () => ({ unstable_cache: (fn: unknown) => fn, revalidatePath: vi.fn(), revalidateTag: vi.fn(), updateTag: vi.fn(), refresh: vi.fn() }));

const seo = await import("@/server/site-seo");

const logged: string[] = [];
const prevSink = setLogSink((_level, line) => {
  logged.push(line);
});
afterAll(() => setLogSink(prevSink));

const UPDATED = new Date("2026-09-01T10:00:00.000Z");

/** A product-category row as the sitemap query selects it (id = slug for readability). */
function cat(slug: string, over: { parentId?: string | null; isActive?: boolean } = {}) {
  return { id: slug, parentId: over.parentId ?? null, sortOrder: 0, isActive: over.isActive ?? true, slug };
}

function ctx(
  overrides: {
    category?: CategoryKey;
    status?: "DRAFT" | "ACTIVE" | "SUSPENDED";
    isDemo?: boolean;
    host?: string;
    settings?: Parameters<typeof parseSettings>[0];
    name?: string;
  } = {},
): TenantContext {
  const category = CATEGORY_MAP[overrides.category ?? "pizza"];
  return {
    tenant: {
      id: "t_1",
      slug: "karachi-pizza",
      name: overrides.name ?? "Karachi Pizza Co.",
      category: category.key,
      templateId: `${category.key}-01`,
      status: overrides.status ?? "ACTIVE",
      isDemo: overrides.isDemo ?? false,
      updatedAt: UPDATED,
    } as unknown as TenantContext["tenant"],
    settings: parseSettings(overrides.settings ?? {}),
    category,
    host: overrides.host ?? "karachipizza.pk",
  };
}

beforeEach(() => {
  for (const k of Object.keys(rows) as Array<keyof typeof rows>) {
    if (Array.isArray(rows[k])) (rows[k] as unknown[]).length = 0;
  }
  rows.fail = false;
  logged.length = 0;
});

describe("tenantIsIndexable / tenantOrigin / tenantUrl", () => {
  it("only live, non-demo tenants are indexable", () => {
    expect(seo.tenantIsIndexable(ctx())).toBe(true);
    expect(seo.tenantIsIndexable(ctx({ status: "DRAFT" }))).toBe(false);
    expect(seo.tenantIsIndexable(ctx({ status: "SUSPENDED" }))).toBe(false);
    expect(seo.tenantIsIndexable(ctx({ isDemo: true }))).toBe(false);
  });

  it("builds https origins for real hosts and http://…:3000 for localhost tenants", () => {
    expect(seo.tenantOrigin(ctx())).toBe("https://karachipizza.pk");
    expect(seo.tenantOrigin(ctx(), "www.karachipizza.pk")).toBe("https://www.karachipizza.pk");
    expect(seo.tenantOrigin(ctx({ host: "demo-pizza-01.localhost" }))).toBe("http://demo-pizza-01.localhost:3000");
    expect(seo.tenantUrl(ctx(), "shop")).toBe("https://karachipizza.pk/shop");
    expect(seo.tenantUrl(ctx(), "/menu/x")).toBe("https://karachipizza.pk/menu/x");
  });
});

describe("tenantPublicPaths", () => {
  it("always starts with / and /contact and follows the category modules", () => {
    const pizza = seo.tenantPublicPaths(ctx({ category: "pizza" }));
    expect(pizza.slice(0, 2)).toEqual(["/", "/contact"]);
    expect(pizza).toContain("/menu");
    expect(pizza).not.toContain("/shop");
    expect(pizza).not.toContain("/reserve");
    expect(pizza).not.toContain("/jobs");

    const shop = seo.tenantPublicPaths(ctx({ category: "clothing" }));
    expect(shop).toContain("/shop");
    expect(shop).not.toContain("/menu");

    const jobs = seo.tenantPublicPaths(ctx({ category: "recruiting" }));
    expect(jobs).toEqual(expect.arrayContaining(["/jobs", "/employers", "/services", "/team"]));
  });

  it("adds /reserve only when the restaurant has reservations switched on", () => {
    expect(seo.tenantPublicPaths(ctx({ category: "pizza", settings: { restaurant: { reservations: true } } }))).toContain("/reserve");
    expect(seo.tenantPublicPaths(ctx({ category: "clothing", settings: { restaurant: { reservations: true } } }))).not.toContain("/reserve");
  });

  it("has no duplicates", () => {
    for (const key of Object.keys(CATEGORY_MAP) as CategoryKey[]) {
      const paths = seo.tenantPublicPaths(ctx({ category: key }));
      expect(new Set(paths).size, key).toBe(paths.length);
    }
  });
});

describe("buildTenantSitemap", () => {
  it("is empty for draft / demo tenants and never touches the database", async () => {
    expect(await seo.buildTenantSitemap(ctx({ status: "DRAFT" }))).toEqual([]);
    expect(await seo.buildTenantSitemap(ctx({ isDemo: true }))).toEqual([]);
    expect(rows.calls).toEqual([]);
  });

  it("lists static paths first with the tenant updatedAt, then detail pages with their own dates", async () => {
    rows.sitePage.push({ slug: "about", updatedAt: new Date("2026-09-10T00:00:00Z") });
    rows.tenantPost.push({ slug: "opening-week", updatedAt: null });
    const map = await seo.buildTenantSitemap(ctx({ category: "pizza" }));
    const urls = map.map((e) => e.url);
    expect(urls[0]).toBe("https://karachipizza.pk/");
    expect(map[0]).toMatchObject({ priority: 1, changeFrequency: "weekly", lastModified: UPDATED });
    expect(urls).toContain("https://karachipizza.pk/menu");
    expect(urls).toContain("https://karachipizza.pk/p/about");
    expect(urls).toContain("https://karachipizza.pk/blog/opening-week");
    expect(map.find((e) => e.url.endsWith("/p/about"))?.lastModified).toEqual(new Date("2026-09-10T00:00:00Z"));
    expect(map.find((e) => e.url.endsWith("/blog/opening-week"))?.lastModified).toEqual(UPDATED);
  });

  it("only queries collections the category actually has", async () => {
    await seo.buildTenantSitemap(ctx({ category: "pizza" }));
    expect(rows.calls).toContain("sitePage");
    expect(rows.calls).toContain("tenantPost");
    expect(rows.calls).not.toContain("product");
    expect(rows.calls).not.toContain("job");
    rows.calls.length = 0;
    await seo.buildTenantSitemap(ctx({ category: "clothing" }));
    expect(rows.calls).toEqual(expect.arrayContaining(["product", "productCategory"]));
    expect(rows.calls).not.toContain("travelPackage");
  });

  it("drops slugs that could break out of the path and encodes the rest", async () => {
    rows.product.push({ slug: "lawn-3pc" }, { slug: "../admin" }, { slug: "a b" }, { slug: "" }, { slug: "x".repeat(200) });
    const map = await seo.buildTenantSitemap(ctx({ category: "clothing" }));
    const shop = map.filter((e) => e.url.includes("/shop/")).map((e) => e.url);
    expect(shop).toEqual(["https://karachipizza.pk/shop/lawn-3pc"]);
  });

  it("degrades to the static entries (and logs a warning) when the database fails", async () => {
    rows.fail = true;
    const tc = ctx({ category: "pizza" });
    const map = await seo.buildTenantSitemap(tc);
    expect(map.map((e) => e.url)).toEqual(seo.tenantPublicPaths(tc).map((p) => seo.tenantUrl(tc, p)));
    expect(logged.some((l) => l.includes("sitemap detail queries failed"))).toBe(true);
    expect(logged.join("\n")).not.toContain("postgres");
  });

  it("a live (non-demo) blades store gets home, shop, contact, every category and every product, and robots points at it", async () => {
    rows.productCategory.push(cat("damascus"), cat("swords"), cat("hunting"));
    rows.product.push({ slug: "damascus-chef-knife-8-rosewood-handle", updatedAt: new Date("2026-12-01T00:00:00Z") }, { slug: "damascus-kitchen-set-3-pcs" });
    rows.sitePage.push({ slug: "warranty" });
    const tc = ctx({ category: "blades", host: "damascusforge.pk" });
    const urls = (await seo.buildTenantSitemap(tc)).map((e) => e.url);
    expect(urls.slice(0, 3)).toEqual(["https://damascusforge.pk/", "https://damascusforge.pk/contact", "https://damascusforge.pk/shop"]);
    for (const path of ["/shop/c/damascus", "/shop/c/swords", "/shop/c/hunting", "/shop/damascus-chef-knife-8-rosewood-handle", "/shop/damascus-kitchen-set-3-pcs", "/p/warranty"]) {
      expect(urls).toContain(`https://damascusforge.pk${path}`);
    }
    expect(urls.some((u) => /\/(cart|checkout|order)\b/.test(u))).toBe(false);
    const robots = seo.robotsTxt(seo.buildTenantRobots(tc));
    expect(robots).toContain("Sitemap: https://damascusforge.pk/sitemap.xml");
    expect(robots).toContain("Disallow: /checkout");
    // customer accounts (login, orders, profile …) are private: robots blocks every /account path
    expect(robots).toContain("Disallow: /account\n");
    // the same tenant as a demo: empty sitemap and Disallow: / (demo sites are noindex by design)
    const demo = ctx({ category: "blades", host: "demo-blades-01.baxoq.com", isDemo: true });
    expect(await seo.buildTenantSitemap(demo)).toEqual([]);
    expect(seo.robotsTxt(seo.buildTenantRobots(demo))).toBe("User-agent: *\nDisallow: /\n");
  });

  it("leaves out paused categories, every sub-category under a paused parent and their products; uncategorised stay", async () => {
    rows.productCategory.push(
      cat("damascus"),
      cat("kitchen", { parentId: "damascus" }),
      cat("swords", { isActive: false }),
      cat("katana", { parentId: "swords" }),
      cat("tanto", { parentId: "katana" }),
      cat("hunting"),
      cat("skinners", { parentId: "hunting", isActive: false }),
    );
    // pausing a category stops selling its products: their pages 404, so they leave the sitemap too (product-visibility.ts)
    rows.product.push(
      { slug: "chef-knife", categoryId: "kitchen" },
      { slug: "scimitar", categoryId: "swords" },
      { slug: "handmade-katana", categoryId: "katana" },
      { slug: "tanto-blade", categoryId: "tanto" },
      { slug: "skinner-knife", categoryId: "skinners" },
      { slug: "hatchet", categoryId: "hunting" },
      { slug: "gift-card", categoryId: null },
    );
    const tc = ctx({ category: "blades", host: "damascusforge.pk" });
    const urls = (await seo.buildTenantSitemap(tc)).map((e) => e.url);
    const cats = urls.filter((u) => u.includes("/shop/c/")).map((u) => u.replace("https://damascusforge.pk/shop/c/", ""));
    expect(cats).toEqual(["damascus", "kitchen", "hunting"]);
    const products = urls.filter((u) => /\/shop\/(?!c\/)/.test(u)).map((u) => u.replace("https://damascusforge.pk/shop/", ""));
    expect(products).toEqual(["chef-knife", "hatchet", "gift-card"]);
  });

  it("sitemapCatalog: categories active with every ancestor active; unknown parents and cycles do not throw", () => {
    const list = [
      cat("a"),
      cat("b", { parentId: "a" }),
      cat("c", { parentId: "b", isActive: false }),
      cat("d", { parentId: "c" }),
      cat("orphan", { parentId: "missing" }),
      cat("x", { parentId: "y" }),
      cat("y", { parentId: "x" }),
    ];
    const products = [{ slug: "in-d", categoryId: "d" }, { slug: "in-b", categoryId: "b" }, { slug: "loose" }];
    const out = seo.sitemapCatalog(list, products);
    expect(out.categories.map((r) => r.slug)).toEqual(["a", "b", "orphan", "x", "y"]);
    expect(out.products.map((p) => p.slug)).toEqual(["in-b", "loose"]);
    expect(seo.sitemapCatalog([], [])).toEqual({ categories: [], products: [] });
  });

  it("uses the requested host when the sitemap is served from an alias", async () => {
    const map = await seo.buildTenantSitemap(ctx(), "www.karachipizza.pk");
    expect(map.every((e) => e.url.startsWith("https://www.karachipizza.pk/"))).toBe(true);
  });
});

describe("buildTenantRobots / robotsTxt", () => {
  it("blocks everything for non-indexable tenants", () => {
    const r = seo.buildTenantRobots(ctx({ status: "DRAFT" }));
    expect(r).toEqual({ rules: { userAgent: "*", disallow: "/" } });
    expect(seo.robotsTxt(r)).toBe("User-agent: *\nDisallow: /\n");
  });

  it("allows live tenants but hides transactional and internal paths and points at the sitemap", () => {
    const r = seo.buildTenantRobots(ctx());
    const txt = seo.robotsTxt(r);
    expect(txt).toMatch(/^User-agent: \*\nAllow: \/\n/);
    for (const p of ["/admin", "/api/", "/cart", "/checkout", "/_sites/", "/_next/"]) expect(txt).toContain(`Disallow: ${p}\n`);
    expect(txt.trimEnd().split("\n").at(-1)).toBe("Sitemap: https://karachipizza.pk/sitemap.xml");
  });

  it("serialises multiple rules, crawl delay and host", () => {
    const txt = seo.robotsTxt({
      rules: [
        { userAgent: ["Googlebot", "Bingbot"], allow: "/", crawlDelay: 5 },
        { userAgent: "BadBot", disallow: "/" },
      ],
      host: "karachipizza.pk",
      sitemap: ["https://karachipizza.pk/sitemap.xml"],
    });
    expect(txt).toBe(
      ["User-agent: Googlebot", "User-agent: Bingbot", "Allow: /", "Crawl-delay: 5", "", "User-agent: BadBot", "Disallow: /", "", "Host: karachipizza.pk", "Sitemap: https://karachipizza.pk/sitemap.xml", ""].join("\n"),
    );
  });
});

describe("sitemapXml", () => {
  it("emits a valid urlset with escaped locs, ISO dates and clamped priorities", () => {
    const xml = seo.sitemapXml([
      { url: "https://karachipizza.pk/shop?a=1&b=<x>", lastModified: new Date("2026-09-01T10:00:00.000Z"), changeFrequency: "weekly", priority: 1.7 },
      { url: "https://karachipizza.pk/x", lastModified: "not-a-date", priority: -1 },
      { url: "https://karachipizza.pk/y" },
    ]);
    expect(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">')).toBe(true);
    expect(xml).toContain("<loc>https://karachipizza.pk/shop?a=1&amp;b=&lt;x&gt;</loc>");
    expect(xml).toContain("<lastmod>2026-09-01T10:00:00.000Z</lastmod>");
    expect(xml).toContain("<changefreq>weekly</changefreq>");
    expect(xml).toContain("<priority>1.0</priority>");
    expect(xml).toContain("<priority>0.0</priority>");
    expect(xml).not.toContain("not-a-date");
    expect(xml.match(/<url>/g)).toHaveLength(3);
    expect(xml.endsWith("</urlset>\n")).toBe(true);
  });

  it("handles an empty sitemap", () => {
    expect(seo.sitemapXml([])).toContain("<urlset");
    expect(seo.sitemapXml([])).not.toContain("<url>");
  });
});

describe("buildTenantManifest", () => {
  it("uses the tenant name, template colours and a validated icon; Urdu switches lang/dir", () => {
    const m = seo.buildTenantManifest(ctx({ settings: { branding: { faviconUrl: "https://media.siteforge.pk/t_1/icon.png" } } }));
    expect(m.name).toBe("Karachi Pizza Co.");
    expect(m.short_name?.length).toBeLessThanOrEqual(12);
    expect(m.start_url).toBe("/");
    expect(m.display).toBe("standalone");
    expect(m.theme_color).toMatch(/^#[0-9a-f]{6}$/i);
    expect(m.background_color).toMatch(/^#[0-9a-f]{6}$/i);
    expect(m.icons).toEqual([{ src: "https://media.siteforge.pk/t_1/icon.png", sizes: "any", purpose: "any" }]);
    expect(m.lang).toBe("en");
    expect(m.dir).toBe("ltr");

    const ur = seo.buildTenantManifest(ctx(), "ur");
    expect(ur.lang).toBe("ur");
    expect(ur.dir).toBe("rtl");
  });

  it("drops an unsafe favicon URL instead of shipping it", () => {
    const m = seo.buildTenantManifest(ctx({ settings: { branding: { faviconUrl: "javascript:alert(1)" } } }));
    expect(m.icons).toEqual([]);
  });
});

describe("describeTenant / defaultTitle / tenantMetadata", () => {
  it("prefers the tenant's own SEO text, else builds one from category + city (EN and UR)", () => {
    const withCity = ctx({ settings: { contact: { city: "Karachi" } } });
    // Ends with the category's action sentence (pizza → restaurant module, delivery + pickup on by default).
    expect(seo.describeTenant(withCity, "en")).toBe("Karachi Pizza Co. — Pizza Shop in Karachi, Pakistan. Order online for delivery or pickup.");
    expect(seo.describeTenant(withCity, "ur")).toContain("پیزا شاپ");
    expect(seo.describeTenant(ctx(), "en")).toBe("Karachi Pizza Co. — Pizza Shop in Pakistan. Order online for delivery or pickup.");
    expect(seo.defaultTitle(withCity, "en")).toBe("Karachi Pizza Co. — Pizza Shop, Karachi");
    expect(seo.defaultTitle(ctx(), "en")).toBe("Karachi Pizza Co. — Pizza Shop");

    const custom = ctx({ settings: { seo: { title: "  Best pizza in town  ", description: "x".repeat(400) } } });
    expect(seo.defaultTitle(custom, "en")).toBe("Best pizza in town");
    const desc = seo.describeTenant(custom, "en");
    expect(desc.endsWith("...")).toBe(true);
    expect(desc.length).toBe(302); // truncate(s, 300) keeps 299 chars + ellipsis
  });

  it("builds on page copy (lead): adds the name unless the copy has it, and skips an action the copy already says", () => {
    expect(seo.describeTenant(ctx(), "en", "Wood-fired pizza made fresh every day")).toBe(
      "Karachi Pizza Co. — Wood-fired pizza made fresh every day. Order online for delivery or pickup.",
    );
    // The copy names the business (with or without the abbreviation period): the name is not added again.
    expect(seo.describeTenant(ctx(), "en", "Karachi Pizza Co bakes wood-fired pizza")).toBe("Karachi Pizza Co bakes wood-fired pizza. Order online for delivery or pickup.");
    // The copy already says how to order: the action is not repeated.
    expect(seo.describeTenant(ctx(), "en", "Fresh pizza. Order online for delivery in 30 minutes.")).toBe("Karachi Pizza Co. — Fresh pizza. Order online for delivery in 30 minutes.");
    // English copy is not used on Urdu pages.
    expect(seo.describeTenant(ctx(), "ur", "Wood-fired pizza")).toContain("پیزا شاپ");
  });

  it("Urdu titles use the Urdu city (cityUr, else the known-city name) and the template's niche label", () => {
    const withCity = ctx({ settings: { contact: { city: "Karachi" } } });
    expect(seo.defaultTitle(withCity, "ur")).toBe("Karachi Pizza Co. — پیزا شاپ، کراچی");
    const typed = ctx({ settings: { contact: { city: "Wazirabad", cityUr: "وزیرآباد" } } });
    expect(seo.defaultTitle(typed, "ur")).toBe("Karachi Pizza Co. — پیزا شاپ، وزیرآباد");
    expect(seo.defaultTitle(typed, "en")).toBe("Karachi Pizza Co. — Pizza Shop, Wazirabad");
    // unknown city without an Urdu name: the stored text
    expect(seo.defaultTitle(ctx({ settings: { contact: { city: "Kotli Loharan" } } }), "ur")).toBe("Karachi Pizza Co. — پیزا شاپ، Kotli Loharan");

    // blades-04 is a chef-knife store and gym-03 a yoga studio: their niche label replaces the category name
    const asTemplate = (category: CategoryKey, templateId: string) => {
      const tc = ctx({ category, name: "Demo", settings: { contact: { city: "Islamabad" } } });
      return { ...tc, tenant: { ...tc.tenant, templateId } };
    };
    expect(seo.defaultTitle(asTemplate("blades", "blades-04"), "en")).toBe("Demo — Chef Knives, Islamabad");
    expect(seo.defaultTitle(asTemplate("blades", "blades-04"), "ur")).toBe("Demo — شیف چاقو، اسلام آباد");
    expect(seo.defaultTitle(asTemplate("gym", "gym-03"), "en")).toBe("Demo — Yoga & Pilates Studio, Islamabad");
    expect(seo.describeTenant(asTemplate("gym", "gym-03"), "ur")).toContain("یوگا اور پیلاٹیز اسٹوڈیو");
    expect(seo.defaultTitle(asTemplate("blades", "blades-01"), "en")).toBe("Demo — Swords & Knives, Islamabad");
  });

  it("LocalBusiness JSON-LD carries the Urdu address on Urdu pages, in one script", () => {
    const both = ctx({ settings: { contact: { phone: "03001234567", address: "Shop 4, Main Boulevard, Gulberg III", city: "Lahore", addressUr: "دکان 4، مین بلیوارڈ، گلبرگ 3", cityUr: "لاہور" } } });
    expect(seo.localBusinessJsonLd(both, { lang: "en" }).address).toMatchObject({ streetAddress: "Shop 4, Main Boulevard, Gulberg III", addressLocality: "Lahore" });
    expect(seo.localBusinessJsonLd(both, { lang: "ur" }).address).toMatchObject({ streetAddress: "دکان 4، مین بلیوارڈ، گلبرگ 3", addressLocality: "لاہور" });
    // no Urdu address: the English street keeps the English city
    const enOnly = ctx({ settings: { contact: { phone: "03001234567", address: "Shop 4, Main Boulevard", city: "Lahore" } } });
    expect(seo.localBusinessJsonLd(enOnly, { lang: "ur" }).address).toMatchObject({ streetAddress: "Shop 4, Main Boulevard", addressLocality: "Lahore" });
  });

  it("base metadata: metadataBase on the tenant origin, title template, indexable → index, draft → noindex", () => {
    const live = seo.buildTenantMetadata(ctx(), "en");
    expect(String(live.metadataBase)).toBe("https://karachipizza.pk/");
    expect(live.title).toEqual({ default: "Karachi Pizza Co. — Pizza Shop", template: "%s | Karachi Pizza Co." });
    expect(live.manifest).toBe("/manifest.webmanifest");
    expect(live.robots).toMatchObject({ index: true, follow: true });
    expect(live.openGraph).toMatchObject({ type: "website", locale: "en_PK", siteName: "Karachi Pizza Co." });
    expect((live.openGraph as { alternateLocale?: unknown }).alternateLocale).toBeUndefined();
    expect(live.twitter).toMatchObject({ card: "summary" });

    const draft = seo.buildTenantMetadata(ctx({ status: "DRAFT" }), "en");
    expect(draft.robots).toMatchObject({ index: false, follow: false, noarchive: true });
  });

  it("advertises the Urdu alternate only when the tenant enabled it and picks up a validated OG image", () => {
    const tc = ctx({ settings: { languages: { urduEnabled: true }, seo: { ogImageUrl: "/og.png" } } });
    const md = seo.buildTenantMetadata(tc, "en");
    expect((md.openGraph as { alternateLocale?: string[] }).alternateLocale).toEqual(["ur_PK"]);
    expect((md.openGraph as { images?: Array<{ url: string }> }).images?.[0].url).toBe("https://karachipizza.pk/og.png");
    expect(md.twitter).toMatchObject({ card: "summary_large_image" });
  });

  it("tenantOgImage refuses data:/javascript: candidates and falls back in order", () => {
    expect(seo.tenantOgImage(ctx({ settings: { seo: { ogImageUrl: "javascript:alert(1)" } } }), "https://cdn.example/hero.jpg")).toBe("https://cdn.example/hero.jpg");
    expect(seo.tenantOgImage(ctx({ settings: { seo: { ogImageUrl: "data:image/png;base64,AAAA" } } }), null)).toBeNull();
    expect(seo.tenantOgImage(ctx(), "/uploads/hero.jpg")).toBe("https://karachipizza.pk/uploads/hero.jpg");
  });
});

// P3b (2026-12-16): page metadata is built by the pure `buildTenantPageMetadata`; `tenantPageMetadata` is now async
// (it looks up the site's hero photo as the last-resort share image). Intended changes covered here: the title is an
// absolute "<page> | <store>" within 60 characters, descriptions are clamped to 160 and short ones composed fuller.
describe("buildTenantPageMetadata", () => {
  const ogImages = (md: { openGraph?: unknown }) => (md.openGraph as { images?: Array<{ url: string; width?: number; height?: number }> }).images;

  it("builds complete OG/Twitter objects with a canonical path and an absolute '<page> | <store>' title", () => {
    const md = seo.buildTenantPageMetadata(ctx(), "en", { title: "Lawn 3pc", description: "Nice", path: "shop/lawn-3pc", image: "https://cdn.example/p.jpg" });
    expect(md.title).toEqual({ absolute: "Lawn 3pc | Karachi Pizza Co." });
    expect(md.alternates).toEqual({ canonical: "https://karachipizza.pk/shop/lawn-3pc" });
    // "Nice" is under 50 characters: the site description follows it
    expect(md.description).toBe("Nice. Karachi Pizza Co. — Pizza Shop in Pakistan. Order online for delivery or pickup.");
    expect(md.openGraph).toMatchObject({ url: "https://karachipizza.pk/shop/lawn-3pc", title: "Lawn 3pc | Karachi Pizza Co.", description: md.description, type: "website" });
    expect(ogImages(md)?.[0]).toEqual({ url: "https://cdn.example/p.jpg", alt: "Lawn 3pc | Karachi Pizza Co." });
    expect(md.twitter).toMatchObject({ card: "summary_large_image" });
    expect(md.robots).toBeUndefined();
  });

  it("absoluteTitle skips the suffix; article type carries the dates; noIndex adds robots", () => {
    const md = seo.buildTenantPageMetadata(ctx(), "en", { title: "Standalone", absoluteTitle: true, path: "/blog/x", type: "article", publishedTime: "2026-09-01", modifiedTime: "2026-09-02", noIndex: true });
    expect(md.title).toEqual({ absolute: "Standalone" });
    expect(md.openGraph).toMatchObject({ type: "article", title: "Standalone", publishedTime: "2026-09-01", modifiedTime: "2026-09-02" });
    expect(md.robots).toMatchObject({ index: false, follow: false });
  });

  it("falls back to the tenant defaults when a page gives no title/description", () => {
    const md = seo.buildTenantPageMetadata(ctx(), "en", { path: "/contact" });
    expect(md.title).toBeUndefined();
    expect(md.description).toBe("Karachi Pizza Co. — Pizza Shop in Pakistan. Order online for delivery or pickup.");
    expect(md.openGraph).toMatchObject({ title: "Karachi Pizza Co. — Pizza Shop" });
    expect(ogImages(md)).toBeUndefined();
    expect(md.twitter).toMatchObject({ card: "summary" });
  });

  it("shortens the store suffix to keep titles within 60 characters", () => {
    const tc = ctx({ category: "blades", name: "Damascus Forge Wazirabad" });
    const md = seo.buildTenantPageMetadata(tc, "en", { title: 'Damascus Chef Knife 8" – Rosewood Handle', path: "/shop/x" });
    expect(md.title).toEqual({ absolute: 'Damascus Chef Knife 8" – Rosewood Handle | Damascus Forge' });
  });

  it("clamps long descriptions to 160 characters at a sentence boundary", () => {
    const long = `${"Hand-forged Damascus steel knives and swords made by third-generation smiths in Wazirabad".repeat(1)}. ${"Every blade is tested and gift boxed. ".repeat(4)}`;
    const md = seo.buildTenantPageMetadata(ctx(), "en", { title: "About", description: long, path: "/p/about" });
    expect((md.description as string).length).toBeLessThanOrEqual(160);
    expect(md.description).toMatch(/\.$/);
  });

  it("composes a fuller description for a short product text, in the page language", () => {
    const tc = ctx({ category: "blades", name: "Damascus Forge Wazirabad", settings: { languages: { urduEnabled: true } } });
    const ur = seo.buildTenantPageMetadata(tc, "ur", {
      title: "دمشقی کچن سیٹ",
      description: "پاکستان میں ہاتھ سے تیار، حفاظتی ڈبے میں پیک۔",
      subject: { name: "دمشقی کچن سیٹ (3 پیس)", category: "دمشقی" },
      path: "/shop/damascus-kitchen-set-3-pcs",
    });
    const d = ur.description as string;
    expect(d.length).toBeGreaterThanOrEqual(50);
    expect(d.length).toBeLessThanOrEqual(160);
    expect(d.startsWith("Damascus Forge Wazirabad: دمشقی کچن سیٹ (3 پیس) — دمشقی۔ پاکستان میں ہاتھ سے تیار، حفاظتی ڈبے میں پیک۔")).toBe(true);
    const en = seo.buildTenantPageMetadata(tc, "en", { title: "Kitchen set", description: "Hand-made, gift boxed.", subject: { name: "Kitchen Set", category: "Damascus" }, path: "/shop/k" });
    expect(en.description).toBe("Damascus Forge Wazirabad: Kitchen Set — Damascus. Hand-made, gift boxed. Order online with cash on delivery across Pakistan.");
  });

  it("noIndex 'follow' (search results) keeps links followed; demo tenants stay nofollow", () => {
    expect(seo.buildTenantPageMetadata(ctx(), "en", { path: "/shop", noIndex: "follow" }).robots).toMatchObject({ index: false, follow: true });
    expect(seo.buildTenantPageMetadata(ctx({ isDemo: true }), "en", { path: "/shop", noIndex: "follow" }).robots).toMatchObject({ index: false, follow: false });
  });

  it("share image: page photo, then Settings › SEO, then the site (hero) photo, then the logo; Unsplash cropped to 1200×630", () => {
    const hero = "https://images.unsplash.com/photo-1?w=1600&q=80&auto=format&fit=crop";
    const withOg = ctx({ settings: { seo: { ogImageUrl: "/og.png" }, branding: { logoUrl: "https://cdn.example/logo.png" } } });
    expect(seo.pageShareImage(withOg, "https://cdn.example/p.jpg", hero)).toBe("https://cdn.example/p.jpg");
    expect(seo.pageShareImage(withOg, null, hero)).toBe("https://karachipizza.pk/og.png");
    const noOg = ctx({ settings: { branding: { logoUrl: "https://cdn.example/logo.png" } } });
    expect(seo.pageShareImage(noOg, "javascript:alert(1)", hero)).toBe(hero);
    expect(seo.pageShareImage(noOg, null, null)).toBe("https://cdn.example/logo.png");
    const md = seo.buildTenantPageMetadata(ctx(), "en", { title: "Cart", path: "/cart", siteImage: hero, noIndex: true });
    expect(ogImages(md)?.[0]).toEqual({
      url: "https://images.unsplash.com/photo-1?w=1200&q=80&auto=format&fit=crop&h=630",
      width: 1200,
      height: 630,
      alt: "Cart | Karachi Pizza Co.",
    });
    expect(md.twitter).toMatchObject({ card: "summary_large_image" });
  });

  it("tenantPageMetadata resolves to the same object and never throws when the hero lookup fails", async () => {
    const md = await seo.tenantPageMetadata(ctx(), "en", { title: "Contact", path: "/contact" });
    expect(md.title).toEqual({ absolute: "Contact | Karachi Pizza Co." });
    const given = await seo.tenantPageMetadata(ctx(), "en", { title: "Contact", path: "/contact", siteImage: "https://cdn.example/h.jpg" });
    expect(ogImages(given)?.[0].url).toBe("https://cdn.example/h.jpg");
  });
});

describe("JSON-LD", () => {
  it("localBusinessJsonLd emits only validated contact data and the category subtype", () => {
    const tc = ctx({
      category: "pizza",
      settings: {
        contact: { phone: "0300 1234567", email: " owner@karachipizza.pk ", address: "Shop 4, Tariq Road", city: "Karachi" },
        social: { facebook: "https://facebook.com/karachipizza", instagram: "not a url" },
        hours: [
          { day: 1, open: "9:00", close: "23:00", closed: false },
          { day: 2, open: "09:00", close: "23:00", closed: true },
          { day: 3, open: "25:00", close: "23:00", closed: false },
        ],
        branding: { logoUrl: "/logo.png" },
      },
    });
    const ld = seo.localBusinessJsonLd(tc);
    expect(ld["@type"]).toBe("Restaurant");
    expect(ld["@id"]).toBe("https://karachipizza.pk/#business");
    expect(ld.url).toBe("https://karachipizza.pk");
    expect(ld.telephone).toBe("+923001234567");
    expect(ld.email).toBe("owner@karachipizza.pk");
    expect(ld.address).toEqual({ "@type": "PostalAddress", streetAddress: "Shop 4, Tariq Road", addressLocality: "Karachi", addressCountry: "PK" });
    expect(ld.sameAs).toEqual(["https://facebook.com/karachipizza"]);
    expect(ld.openingHoursSpecification).toEqual([{ "@type": "OpeningHoursSpecification", dayOfWeek: "https://schema.org/Monday", opens: "09:00", closes: "23:00" }]);
    expect(ld.logo).toBe("https://karachipizza.pk/logo.png");
    expect(ld.image).toEqual(["https://karachipizza.pk/logo.png"]);
    expect(ld.currenciesAccepted).toBe("PKR");
    expect(ld.paymentAccepted).toBe("Cash on Delivery");
    expect(ld.servesCuisine).toBe("Pizza");
  });

  it("omits empty / invalid fields instead of emitting nulls, and non-selling categories carry no payment info", () => {
    const ld = seo.localBusinessJsonLd(ctx({ category: "law", settings: { contact: { phone: "12", email: "nope" } } }));
    expect(ld["@type"]).toBe("LegalService");
    for (const k of ["telephone", "email", "address", "logo", "image", "currenciesAccepted", "paymentAccepted", "servesCuisine"]) expect(ld, k).not.toHaveProperty(k);
    expect(ld).not.toHaveProperty("sameAs");
    expect(ld).not.toHaveProperty("openingHoursSpecification");
    expect(Object.values(ld)).not.toContain(null);
    expect(Object.values(ld)).not.toContain(undefined);
  });

  it("webSiteJsonLd links back to the business and lists the enabled languages", () => {
    expect(seo.webSiteJsonLd(ctx())).toMatchObject({ "@type": "WebSite", "@id": "https://karachipizza.pk/#website", inLanguage: ["en"], publisher: { "@id": "https://karachipizza.pk/#business" } });
    expect(seo.webSiteJsonLd(ctx({ settings: { languages: { urduEnabled: true } } })).inLanguage).toEqual(["en", "ur"]);
  });

  it("breadcrumbJsonLd numbers items from 1 with absolute URLs", () => {
    const ld = seo.breadcrumbJsonLd(ctx(), [
      { name: "Home", path: "/" },
      { name: "Menu", path: "/menu" },
    ]);
    expect(ld.itemListElement).toEqual([
      { "@type": "ListItem", position: 1, name: "Home", item: "https://karachipizza.pk/" },
      { "@type": "ListItem", position: 2, name: "Menu", item: "https://karachipizza.pk/menu" },
    ]);
  });

  it("jsonLdString escapes < > & and line separators so content can never close the script tag, and unwraps a single-item array", () => {
    const s = seo.jsonLdString({ name: "</script><script>alert(1)</script> & <!-- \u2028" });
    expect(s).not.toMatch(/[<>&\u2028]/);
    expect(s).toContain("\\u003c/script\\u003e");
    expect(JSON.parse(s).name).toBe("</script><script>alert(1)</script> & <!-- \u2028");
    expect(seo.jsonLdString([{ a: 1 }])).toBe('{"a":1}');
    expect(seo.jsonLdString([{ a: 1 }, { b: 2 }])).toBe('[{"a":1},{"b":2}]');
  });

  it("BUSINESS_TYPE covers every category", () => {
    for (const key of Object.keys(CATEGORY_MAP) as CategoryKey[]) expect(seo.BUSINESS_TYPE[key], key).toBeTruthy();
  });
});

/* ───────────── H (2026-12-18): canonical host, language URLs, hreflang, sitemap alternates ───────────── */

describe("canonical host (primary domain)", () => {
  it("pickCanonicalHost: the primary domain, else the platform subdomain, else the request host", () => {
    const root = "baxoq.pk";
    expect(seo.pickCanonicalHost([{ hostname: "damascus.baxoq.pk", isPrimary: false }, { hostname: "www.damascusforge.pk", isPrimary: true }, { hostname: "damascusforge.pk", isPrimary: false }], "damascusforge.pk", root)).toBe(
      "www.damascusforge.pk",
    );
    expect(seo.pickCanonicalHost([{ hostname: "damascusforge.pk", isPrimary: false }, { hostname: "damascus.baxoq.pk", isPrimary: false }], "damascusforge.pk", root)).toBe("damascus.baxoq.pk");
    expect(seo.pickCanonicalHost([], "req.example.pk", root)).toBe("req.example.pk");
    // a malformed stored hostname is never used
    expect(seo.pickCanonicalHost([{ hostname: "bad host", isPrimary: true }, { hostname: "x.baxoq.pk", isPrimary: false }], "req.example.pk", root)).toBe("x.baxoq.pk");
    // "baxoq.pk.evil.com" is not a platform subdomain
    expect(seo.pickCanonicalHost([{ hostname: "baxoq.pk.evil.com", isPrimary: false }], "req.example.pk", root)).toBe("req.example.pk");
  });

  it("canonicalHost reads the tenant's domains and falls back to the request host when the lookup fails", async () => {
    rows.domain.push({ hostname: "karachipizza.pk", isPrimary: false }, { hostname: "www.karachipizza.pk", isPrimary: true });
    expect(await seo.canonicalHost(ctx())).toBe("www.karachipizza.pk");
    rows.fail = true;
    expect(await seo.canonicalHost(ctx({ host: "karachipizza.pk" }))).toBe("karachipizza.pk");
    expect(logged.some((l) => l.includes("canonical host lookup failed"))).toBe(true);
  });

  it("tenantPageMetadata and tenantMetadata put canonical, og:url and metadataBase on the primary host, whatever host was asked", async () => {
    rows.domain.push({ hostname: "karachi-pizza.baxoq.pk", isPrimary: false }, { hostname: "www.karachipizza.pk", isPrimary: true });
    const tc = ctx({ host: "karachi-pizza.baxoq.pk", settings: { languages: { urduEnabled: true } } });
    const md = await seo.tenantPageMetadata(tc, "ur", { title: "Menu", path: "/menu", siteImage: null });
    expect(md.alternates).toEqual({
      canonical: "https://www.karachipizza.pk/ur/menu",
      languages: { en: "https://www.karachipizza.pk/menu", ur: "https://www.karachipizza.pk/ur/menu", "x-default": "https://www.karachipizza.pk/menu" },
    });
    expect(md.openGraph).toMatchObject({ url: "https://www.karachipizza.pk/ur/menu", locale: "ur_PK", alternateLocale: ["en_PK"] });
    const base = await seo.tenantMetadata(tc, "ur");
    expect(String(base.metadataBase)).toBe("https://www.karachipizza.pk/");
    expect(base.openGraph).toMatchObject({ url: "https://www.karachipizza.pk/ur", locale: "ur_PK" });
    // an explicit host still wins (super-site code paths)
    expect((await seo.tenantPageMetadata(tc, "en", { path: "/menu", siteImage: null }, "karachipizza.pk")).alternates).toMatchObject({ canonical: "https://karachipizza.pk/menu" });
  });
});

describe("canonical + hreflang per page language", () => {
  const enDefault = () => ctx({ category: "blades", settings: { languages: { urduEnabled: true, defaultLang: "en" } } });
  const urDefault = () => ctx({ category: "blades", settings: { languages: { urduEnabled: true, defaultLang: "ur" } } });
  const O = "https://karachipizza.pk";

  it("English-default store: English unprefixed, Urdu under /ur, x-default = English", () => {
    const en = seo.buildTenantPageMetadata(enDefault(), "en", { title: "Shop", path: "/shop" });
    const ur = seo.buildTenantPageMetadata(enDefault(), "ur", { title: "دکان", path: "/shop" });
    const languages = { en: `${O}/shop`, ur: `${O}/ur/shop`, "x-default": `${O}/shop` };
    expect(en.alternates).toEqual({ canonical: `${O}/shop`, languages });
    expect(ur.alternates).toEqual({ canonical: `${O}/ur/shop`, languages });
    expect(ur.openGraph).toMatchObject({ url: `${O}/ur/shop`, locale: "ur_PK", alternateLocale: ["en_PK"] });
    expect(en.openGraph).toMatchObject({ url: `${O}/shop`, locale: "en_PK", alternateLocale: ["ur_PK"] });
  });

  it("Urdu-default store: Urdu unprefixed, English under /en, x-default = Urdu", () => {
    const ur = seo.buildTenantPageMetadata(urDefault(), "ur", { title: "دکان", path: "/shop/c/swords" });
    const en = seo.buildTenantPageMetadata(urDefault(), "en", { title: "Swords", path: "/shop/c/swords" });
    const languages = { en: `${O}/en/shop/c/swords`, ur: `${O}/shop/c/swords`, "x-default": `${O}/shop/c/swords` };
    expect(ur.alternates).toEqual({ canonical: `${O}/shop/c/swords`, languages });
    expect(en.alternates).toEqual({ canonical: `${O}/en/shop/c/swords`, languages });
  });

  it("home page, listing query strings and policy pages", () => {
    expect(seo.buildTenantPageMetadata(enDefault(), "ur", { path: "/" }).alternates).toEqual({
      canonical: `${O}/ur`,
      languages: { en: `${O}/`, ur: `${O}/ur`, "x-default": `${O}/` },
    });
    expect(seo.buildTenantPageMetadata(enDefault(), "ur", { path: "/shop?page=2" }).alternates).toMatchObject({ canonical: `${O}/ur/shop?page=2` });
    expect(seo.buildTenantPageMetadata(urDefault(), "en", { path: "/policies/terms" }).alternates).toMatchObject({ canonical: `${O}/en/policies/terms` });
  });

  it("English-only store: canonical unprefixed, no hreflang, even if asked for Urdu", () => {
    const tc = ctx({ category: "blades" });
    expect(seo.buildTenantPageMetadata(tc, "en", { path: "/shop" }).alternates).toEqual({ canonical: `${O}/shop` });
    expect(seo.buildTenantPageMetadata(tc, "ur", { path: "/shop" }).alternates).toEqual({ canonical: `${O}/shop` });
  });

  it("noindex pages keep noindex and get no hreflang", () => {
    const md = seo.buildTenantPageMetadata(enDefault(), "ur", { title: "Cart", path: "/cart", noIndex: true });
    expect(md.robots).toMatchObject({ index: false });
    expect(md.alternates).toEqual({ canonical: `${O}/ur/cart` });
    expect(seo.buildTenantPageMetadata(enDefault(), "en", { path: "/shop?q=x", noIndex: "follow" }).alternates).toEqual({ canonical: `${O}/shop?q=x` });
  });

  it("breadcrumbJsonLd with a language points each item at the URL in that language", () => {
    const items = [
      { name: "ہوم", path: "/" },
      { name: "دکان", path: "/shop" },
      { name: "تلواریں", path: "/shop/c/swords" },
    ];
    const urls = (ld: Record<string, unknown>) => (ld.itemListElement as Array<{ item: string }>).map((i) => i.item);
    expect(urls(seo.breadcrumbJsonLd(enDefault(), items, undefined, "ur"))).toEqual([`${O}/ur`, `${O}/ur/shop`, `${O}/ur/shop/c/swords`]);
    expect(urls(seo.breadcrumbJsonLd(enDefault(), items, undefined, "en"))).toEqual([`${O}/`, `${O}/shop`, `${O}/shop/c/swords`]);
    expect(urls(seo.breadcrumbJsonLd(urDefault(), items, undefined, "en"))).toEqual([`${O}/en`, `${O}/en/shop`, `${O}/en/shop/c/swords`]);
    // without a language (other modules) the paths stay as given
    expect(urls(seo.breadcrumbJsonLd(enDefault(), items))).toEqual([`${O}/`, `${O}/shop`, `${O}/shop/c/swords`]);
  });

  it("tenantLangUrl / tenantLanguageAlternates on a given host", () => {
    expect(seo.tenantLangUrl(enDefault(), "/contact", "ur", "www.damascusforge.pk")).toBe("https://www.damascusforge.pk/ur/contact");
    expect(seo.tenantLanguageAlternates(ctx(), "/contact")).toBeUndefined();
    expect(seo.tenantLanguageAlternates(urDefault(), "/", "demo-blades-01.localhost")).toEqual({
      en: "http://demo-blades-01.localhost:3000/en",
      ur: "http://demo-blades-01.localhost:3000/",
      "x-default": "http://demo-blades-01.localhost:3000/",
    });
  });
});

describe("sitemap + robots in both languages", () => {
  const O = "https://www.karachipizza.pk";

  it("localizeSitemap: one entry per language with the hreflang set; English-only sites unchanged", () => {
    const entries = [
      { url: `${O}/`, priority: 1 },
      { url: `${O}/shop/damascus-chef?ref=a&b=1`, lastModified: UPDATED },
    ];
    expect(seo.localizeSitemap(ctx(), entries)).toEqual(entries);
    const tc = ctx({ settings: { languages: { urduEnabled: true, defaultLang: "en" } } });
    const out = seo.localizeSitemap(tc, entries);
    expect(out.map((e) => e.url)).toEqual([`${O}/`, `${O}/ur`, `${O}/shop/damascus-chef?ref=a&b=1`, `${O}/ur/shop/damascus-chef?ref=a&b=1`]);
    expect(out[1]).toMatchObject({ priority: 1, alternates: { languages: { en: `${O}/`, ur: `${O}/ur`, "x-default": `${O}/` } } });
    expect(out[3]).toMatchObject({ lastModified: UPDATED });
    const urTc = ctx({ settings: { languages: { urduEnabled: true, defaultLang: "ur" } } });
    expect(seo.localizeSitemap(urTc, [{ url: `${O}/faq` }]).map((e) => e.url)).toEqual([`${O}/faq`, `${O}/en/faq`]);
  });

  it("live store sitemap end to end: both languages, policies included, on the given (canonical) host", async () => {
    const tc = ctx({ category: "blades", settings: { languages: { urduEnabled: true, defaultLang: "en" } } });
    rows.product.push({ slug: "damascus-chef", updatedAt: UPDATED });
    const out = seo.localizeSitemap(tc, await seo.buildTenantSitemap(tc, "www.karachipizza.pk"));
    const urls = out.map((e) => e.url);
    expect(urls).toContain(`${O}/shop/damascus-chef`);
    expect(urls).toContain(`${O}/ur/shop/damascus-chef`);
    expect(urls).toContain(`${O}/ur/contact`);
    expect(urls.every((u) => u.startsWith(`${O}/`))).toBe(true);
    expect(urls.filter((u) => u.includes("/ur/")).length + urls.filter((u) => u === `${O}/ur`).length).toBe(out.length / 2);
  });

  it("sitemapXml writes xhtml:link alternates (escaped) after the sitemap elements, with the namespace", () => {
    const xml = seo.sitemapXml([
      { url: `${O}/shop?a=1&b=2`, priority: 0.9, alternates: { languages: { en: `${O}/shop?a=1&b=2`, ur: `${O}/ur/shop?a=1&b=2`, "x-default": `${O}/shop?a=1&b=2` } } },
      { url: `${O}/x`, alternates: { languages: { 'ur" onload="x': `${O}/bad` } as Record<string, string> } },
    ]);
    expect(xml).toContain('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">');
    expect(xml).toContain(`<priority>0.9</priority><xhtml:link rel="alternate" hreflang="en" href="${O}/shop?a=1&amp;b=2"/>`);
    expect(xml).toContain(`<xhtml:link rel="alternate" hreflang="ur" href="${O}/ur/shop?a=1&amp;b=2"/>`);
    expect(xml).toContain('hreflang="x-default"');
    expect(xml).not.toContain("onload");
    // no alternates → no xhtml namespace
    expect(seo.sitemapXml([{ url: `${O}/` }])).not.toContain("xmlns:xhtml");
  });

  it("robots: transactional paths are disallowed under the other language's prefix too; Sitemap on the canonical host", () => {
    const txt = seo.robotsTxt(seo.buildTenantRobots(ctx({ settings: { languages: { urduEnabled: true, defaultLang: "en" } } }), "www.karachipizza.pk"));
    for (const p of ["/cart", "/checkout", "/account", "/order/", "/ur/cart", "/ur/checkout", "/ur/account", "/ur/order/", "/ur/menu/checkout"]) expect(txt).toContain(`Disallow: ${p}\n`);
    // admin / api / internal paths are never prefixed
    expect(txt).not.toContain("Disallow: /ur/admin");
    expect(txt).not.toContain("Disallow: /ur/api");
    expect(txt).toContain("Sitemap: https://www.karachipizza.pk/sitemap.xml");
    const urTxt = seo.robotsTxt(seo.buildTenantRobots(ctx({ settings: { languages: { urduEnabled: true, defaultLang: "ur" } } })));
    expect(urTxt).toContain("Disallow: /en/cart\n");
    expect(urTxt).not.toContain("Disallow: /ur/");
    expect(seo.robotsTxt(seo.buildTenantRobots(ctx()))).not.toMatch(/Disallow: \/(?:en|ur)\//);
  });
});
