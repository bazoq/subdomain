/**
 * Check 7: document metadata. <html lang/dir> vs language (error), title 15–65 (warn), meta description 50–165
 * (warn), canonical absolute (warn), og:title/description/image (+ image URL answers 200 image/*) (warn),
 * twitter:card (info), noindex on the 404 page (warn). Uniqueness across pages is checked in `crossPage`.
 */
import { httpGetFollow } from "../lib.mjs";

const imageCache = new Map();

async function probeImage(url) {
  if (!imageCache.has(url)) imageCache.set(url, httpGetFollow(url, { timeout: 20_000 }));
  return imageCache.get(url);
}

const check = {
  name: "document",
  scope: "pageLang",
  async run(ctx) {
    const { page, add, lang, kind, shared } = ctx;
    const m = await page.evaluate(() => {
      const meta = (sel) => document.querySelector(sel)?.getAttribute("content")?.trim() ?? null;
      return {
        lang: document.documentElement.getAttribute("lang") ?? "",
        dir: (document.documentElement.getAttribute("dir") || getComputedStyle(document.documentElement).direction || "").toLowerCase(),
        title: document.title.trim(),
        description: meta('meta[name="description"]'),
        canonical: document.querySelector('link[rel="canonical"]')?.getAttribute("href") ?? null,
        ogTitle: meta('meta[property="og:title"]'),
        ogDescription: meta('meta[property="og:description"]'),
        ogImage: meta('meta[property="og:image"]'),
        twitterCard: meta('meta[name="twitter:card"]'),
        robots: meta('meta[name="robots"]') ?? "",
      };
    });

    // language + direction
    const wantUr = lang === "ur";
    if (wantUr ? !/^ur/i.test(m.lang) : !/^en/i.test(m.lang)) add({ severity: "error", rule: "html-lang", message: `<html lang="${m.lang}"> on a ${lang.toUpperCase()} page` });
    if (wantUr ? m.dir !== "rtl" : m.dir === "rtl") add({ severity: "error", rule: "html-dir", message: `<html dir="${m.dir}"> on a ${lang.toUpperCase()} page (expected ${wantUr ? "rtl" : "ltr"})` });

    // title / description
    if (!m.title) add({ severity: "error", rule: "title", message: "document has no <title>" });
    else if (m.title.length < 15 || m.title.length > 65) add({ severity: "warn", rule: "title-length", message: `title is ${m.title.length} chars (15–65): "${m.title}"`, key: `document|title-length|${m.title}` });
    if (!m.description) add({ severity: "warn", rule: "meta-description", message: "no meta description" });
    else if (m.description.length < 50 || m.description.length > 165) {
      add({ severity: "warn", rule: "description-length", message: `meta description is ${m.description.length} chars (50–165): "${m.description.slice(0, 90)}"`, key: `document|description-length|${m.description}` });
    }

    // the 404 page is noindex: it needs no canonical / social preview (a canonical on a 404 is discouraged)
    if (kind === "notfound") {
      if (!/noindex/i.test(m.robots)) add({ severity: "warn", rule: "robots-404", message: `404 page robots="${m.robots}" (expected noindex)` });
      shared.meta.push({ path: ctx.key, lang, kind, title: m.title, description: m.description, canonical: m.canonical, url: ctx.url, viewport: ctx.viewport });
      return;
    }

    // canonical
    if (!m.canonical) add({ severity: "warn", rule: "canonical", message: "no <link rel=canonical>" });
    else if (!/^https?:\/\//i.test(m.canonical)) add({ severity: "warn", rule: "canonical", message: `canonical is not absolute: ${m.canonical}` });

    // open graph / twitter
    if (!m.ogTitle) add({ severity: "warn", rule: "og:title", message: "no og:title" });
    if (!m.ogDescription) add({ severity: "warn", rule: "og:description", message: "no og:description" });
    if (!m.ogImage) add({ severity: "warn", rule: "og:image", message: "no og:image" });
    else if (!/^https?:\/\//i.test(m.ogImage)) add({ severity: "warn", rule: "og:image", message: `og:image is not absolute: ${m.ogImage.slice(0, 120)}` });
    else {
      const res = await probeImage(m.ogImage);
      if (res.status !== 200 || !/^image\//i.test(res.contentType)) {
        add({ severity: "warn", rule: "og:image", message: `og:image answers ${res.status || res.error} ${res.contentType || ""}: ${m.ogImage.slice(0, 140)}`, key: `document|og-image|${m.ogImage}` });
      }
    }
    if (!m.twitterCard) add({ severity: "info", rule: "twitter:card", message: "no twitter:card" });


    // remembered for the cross-page uniqueness pass
    shared.meta.push({ path: ctx.key, lang, kind, title: m.title, description: m.description, canonical: m.canonical, url: ctx.url, viewport: ctx.viewport });
  },

  /** Titles / descriptions must be unique per language across pages with different canonicals. */
  crossPage(shared, addGlobal) {
    const byLang = new Map();
    for (const p of shared.meta) {
      if (p.kind === "notfound") continue;
      if (!byLang.has(p.lang)) byLang.set(p.lang, []);
      byLang.get(p.lang).push(p);
    }
    for (const [lang, pages] of byLang) {
      for (const field of ["title", "description"]) {
        const groups = new Map();
        for (const p of pages) {
          const v = p[field];
          if (!v) continue;
          if (!groups.has(v)) groups.set(v, new Map());
          groups.get(v).set(p.canonical ?? p.path, p);
        }
        for (const [v, canon] of groups) {
          if (canon.size < 2) continue;
          const paths = [...canon.values()].map((p) => p.path);
          addGlobal({
            check: "document",
            severity: "warn",
            rule: `duplicate-${field}`,
            message: `${field} shared by ${paths.length} pages (${paths.join(", ")}): "${v.slice(0, 90)}"`,
            path: paths[0],
            url: [...canon.values()][0].url,
            lang,
            viewport: [...canon.values()][0].viewport,
            key: `document|dup-${field}|${lang}|${v}`,
          });
        }
      }
    }
  },
};

export default check;
