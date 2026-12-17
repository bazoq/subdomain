/**
 * Page discovery: home, header/nav/drawer/footer links, sitemap.xml, plus ecommerce essentials (category, two
 * products incl. one with variants, search+sort, cart, checkout) and a 404 probe. Works for every template family:
 * listing pages (/menu, /packages, /jobs, /properties, /services, /plans, /team, ...) are found from links, and
 * one detail page per listing section is taken from the home page content.
 */
import { gotoPage, httpGet } from "./lib.mjs";

const SKIP_PATH = /^\/(api|admin|_next|_sites|media)(\/|$)|\.(pdf|jpe?g|png|webp|avif|gif|svg|ico|xml|txt|webmanifest|zip)$/i;
const LISTING = /^\/(shop|menu|packages|jobs|properties|services|plans|team|blog|gallery|classes|products|courses|doctors|projects)$/;
export const NOT_FOUND_PATH = "/prod-check-404";

/** Classifies a path (+search) into a page kind used by checks, vitals and flows. */
export function classify(key) {
  const [path] = key.split("?");
  if (path === "/") return "home";
  if (path === NOT_FOUND_PATH) return "notfound";
  if (path === "/cart") return "cart";
  if (path === "/checkout" || path === "/menu/checkout") return "checkout";
  if (path === "/contact") return "contact";
  if (/^\/shop\/c\/[^/]+$/.test(path)) return "listing";
  if (/^\/shop\/[^/]+$/.test(path)) return "product";
  if (/^\/order\//.test(path)) return "order";
  if (LISTING.test(path)) return "listing";
  if (/^\/(menu|packages|jobs|properties|services|team|blog|classes|p)\/[^/]+(\/[^/]+)?$/.test(path)) return "detail";
  return "other";
}

/** Returns "/path?search" for a same-origin href worth visiting, else null. */
function normalize(href, origin) {
  let u;
  try {
    u = new URL(href, origin);
  } catch {
    return null;
  }
  if (u.origin !== origin || !/^https?:$/.test(u.protocol)) return null;
  if (SKIP_PATH.test(u.pathname)) return null;
  const path = u.pathname.replace(/\/+$/, "") || "/";
  return path + u.search;
}

/** Collects link hrefs grouped by region on the current page. */
async function regionLinks(page) {
  return page.evaluate(() => {
    const pick = (root) => (root ? Array.from(root.querySelectorAll("a[href]")).map((a) => a.href) : []);
    const all = (sel) => Array.from(document.querySelectorAll(sel)).flatMap((r) => pick(r));
    return {
      header: [...all("header"), ...all("nav")],
      drawer: all('[role="dialog"], [id*="mobile" i], [id*="drawer" i], [class*="drawer" i]'),
      footer: all("footer"),
      main: all("main"),
    };
  });
}

/** Opens the hamburger (if one is visible) and returns the links inside the controlled drawer. */
async function drawerLinks(page) {
  const toggle = await page.$('header button[aria-controls][aria-expanded="false"]:visible, button[aria-expanded="false"][aria-label*="menu" i]:visible');
  if (!toggle) return [];
  const controls = await toggle.getAttribute("aria-controls");
  await toggle.click().catch(() => undefined);
  await page.waitForTimeout(500);
  const links = await page.evaluate((id) => {
    const root = (id && document.getElementById(id)) || document.querySelector('[role="dialog"][aria-modal="true"]');
    return root ? Array.from(root.querySelectorAll("a[href]")).map((a) => a.href) : [];
  }, controls);
  await page.keyboard.press("Escape").catch(() => undefined);
  return links;
}

/**
 * Discovers the pages to audit. Returns { pages: [{ key, kind, source, hasVariants? }], ecommerce, notes, brand }.
 */
export async function discover(browser, base, { maxPages = 40, lang = "en" } = {}) {
  const origin = new URL(base).origin;
  const notes = [];
  const ordered = new Map(); // key -> { key, kind, source }
  const add = (key, source, extra = {}) => {
    if (!key || ordered.has(key)) return;
    ordered.set(key, { key, kind: classify(key), source, ...extra });
  };

  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });
  await ctx.addCookies([{ name: "sf_lang", value: lang, url: base }]);
  const page = await ctx.newPage();
  let home = { header: [], drawer: [], footer: [], main: [] };
  let brand = "";
  try {
    const nav = await gotoPage(page, `${base}/`);
    if (nav.error) notes.push(`home navigation: ${nav.error}`);
    home = await regionLinks(page).catch(() => home);
    brand = await page
      .evaluate(() => {
        for (const s of document.querySelectorAll('script[type="application/ld+json"]')) {
          try {
            const j = JSON.parse(s.textContent ?? "");
            const arr = Array.isArray(j) ? j : j["@graph"] ?? [j];
            for (const o of arr) if (o && typeof o.name === "string" && o.url) return o.name;
          } catch {
            /* ignore */
          }
        }
        return document.querySelector('meta[property="og:site_name"]')?.getAttribute("content") ?? "";
      })
      .catch(() => "");
  } finally {
    await page.close();
  }

  // mobile drawer (some templates only render drawer links once opened)
  const mctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: "reduce" });
  await mctx.addCookies([{ name: "sf_lang", value: lang, url: base }]);
  const mpage = await mctx.newPage();
  let drawer = [];
  try {
    await gotoPage(mpage, `${base}/`);
    drawer = await drawerLinks(mpage).catch(() => []);
  } finally {
    await mctx.close();
  }

  const norm = (list) => list.map((h) => normalize(h, origin)).filter(Boolean);
  const navKeys = [...new Set([...norm(home.header), ...norm(drawer), ...norm(home.drawer), ...norm(home.footer)])];
  const mainKeys = [...new Set(norm(home.main))];
  const allHomeKeys = new Set([...navKeys, ...mainKeys]);
  const linked = (p) => [...allHomeKeys].some((k) => k.split("?")[0] === p);

  // sitemap (same host only). Longer timeout: under `next dev` the first sitemap request compiles the route and
  // regularly takes 15-25 s, which the 20 s default turned into a false "sitemap.xml HTTP 0" note.
  const sm = await httpGet(`${base}/sitemap.xml`, { body: true, timeout: 60_000 });
  const sitemapKeys = [];
  if (sm.status === 200 && sm.body) {
    for (const m of sm.body.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g)) {
      const k = normalize(m[1].replace(/&amp;/g, "&"), origin);
      if (k) sitemapKeys.push(k);
    }
    if (!sitemapKeys.length) notes.push("sitemap.xml has no same-host URLs (demo hosts serve an empty sitemap)");
  } else notes.push(`sitemap.xml HTTP ${sm.status}`);

  // ecommerce essentials
  const ecommerce = linked("/shop") || [...allHomeKeys].some((k) => /^\/shop\//.test(k));
  add("/", "home");
  if (ecommerce) {
    const shop = await ctx.newPage();
    try {
      await gotoPage(shop, `${base}/shop`);
      const info = await shop.evaluate(() => {
        const hrefs = Array.from(document.querySelectorAll("main a[href]")).map((a) => a.href);
        const sort = document.querySelector('select[name="sort"], select[id*="sort" i]');
        const sortValues = sort ? Array.from(sort.options).map((o) => o.value).filter(Boolean) : [];
        return { hrefs, sortValues };
      });
      const keys = [...new Set([...mainKeys, ...norm(info.hrefs)])];
      const products = keys.filter((k) => classify(k) === "product" && !k.includes("?"));
      const categories = keys.filter((k) => /^\/shop\/c\/[^/?]+$/.test(k));
      if (categories[0]) add(categories[0], "category");
      else notes.push("no /shop/c/<category> link found");
      // one product with variants (fieldset of aria-pressed option buttons in the SSR HTML), plus one more product
      let variant = null;
      for (const p of products.slice(0, 10)) {
        const res = await httpGet(`${base}${p}`, { body: true, timeout: 60_000 });
        if (res.body && /<fieldset[\s\S]{0,2000}?aria-pressed=/.test(res.body)) {
          variant = p;
          break;
        }
      }
      if (variant) add(variant, "product-variant", { hasVariants: true });
      else notes.push("no product with variant options found in the first 10 products");
      // two product pages in total (the variant one counts when found)
      for (const p of products.filter((x) => x !== variant).slice(0, variant ? 1 : 2)) add(p, "product");
      if (!products.length) notes.push("no product links found on /shop");
      // search + sort (a word from the first product slug keeps the result set non-empty)
      const term = (products[0] ?? "/shop/item").split("/").pop().split("-").find((w) => w.length >= 4) ?? "a";
      const sortValue = info.sortValues.find((v) => /price/i.test(v)) ?? info.sortValues.find((v) => v !== "featured") ?? "newest";
      add(`/shop?q=${encodeURIComponent(term)}&sort=${encodeURIComponent(sortValue)}`, "search+sort");
      add("/shop", "shop");
      add("/cart", "ecommerce");
      add("/checkout", "ecommerce");
    } finally {
      await shop.close();
    }
  }
  if (ecommerce || linked("/contact")) add("/contact", ecommerce ? "ecommerce" : "linked");
  for (const p of ["/faq", "/about"]) if (linked(p)) add(p, "linked");

  // nav / drawer / footer links
  for (const k of navKeys) add(k, "nav");
  // one detail page per listing section, from the home page content (e.g. /team/<slug>, /services/<slug>)
  const sections = new Set([...ordered.keys()].filter((k) => classify(k) === "listing").map((k) => k.split("?")[0]));
  for (const k of mainKeys) {
    const first = `/${k.split("?")[0].split("/")[1] ?? ""}`;
    if (classify(k) === "detail" && sections.has(first)) {
      add(k, "detail");
      sections.delete(first);
    }
  }
  for (const k of sitemapKeys) add(k, "sitemap");
  await ctx.close();

  // cap, always keeping the 404 probe
  const list = [...ordered.values()].slice(0, Math.max(1, maxPages - 1));
  list.push({ key: NOT_FOUND_PATH, kind: "notfound", source: "probe" });
  return { pages: list, ecommerce, notes, brand };
}
