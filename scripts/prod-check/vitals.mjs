/**
 * --vitals: lab Core Web Vitals for home, one listing page and one detail page, in a fresh context (no cache) per
 * measurement. Mobile = 390×844 @1x with Lighthouse-like throttling (150 ms RTT, 1.6 Mbps down, 750 Kbps up,
 * CPU ×4); desktop = 1440×900 unthrottled. Intended for a production server (`next start`); skipped on `next dev`.
 */
import { httpGet, sleep } from "./lib.mjs";

export const THRESHOLDS = { lcp: 2500, cls: 0.1, tbt: 200, jsKB: 350, imageKB: 300 };

const PROFILES = {
  mobile: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, throttle: true },
  desktop: { viewport: { width: 1440, height: 900 }, isMobile: false, hasTouch: false, throttle: false },
};

/** True when the HTML carries next dev / HMR markers. */
export async function isDevServer(base) {
  const res = await httpGet(`${base}/`, { body: true, timeout: 120_000 });
  return /hmr-client|webpack-hmr|react-refresh|__nextjs_original-stack-frame|turbopack[^"']*dev/i.test(res.body ?? "");
}

/** Observers installed before any page script runs. */
function observe() {
  const v = (window.__pcv = { lcp: 0, lcpEl: "", cls: 0, longtasks: [], fcp: 0 });
  try {
    new PerformanceObserver((l) => {
      for (const e of l.getEntries()) {
        v.lcp = e.startTime;
        v.lcpEl = e.element ? `${e.element.localName}${e.element.id ? `#${e.element.id}` : ""}${e.url ? ` ${e.url.slice(0, 100)}` : ""}` : e.url?.slice(0, 100) ?? "";
      }
    }).observe({ type: "largest-contentful-paint", buffered: true });
    new PerformanceObserver((l) => {
      for (const e of l.getEntries()) if (!e.hadRecentInput) v.cls += e.value;
    }).observe({ type: "layout-shift", buffered: true });
    new PerformanceObserver((l) => {
      for (const e of l.getEntries()) v.longtasks.push({ start: e.startTime, duration: e.duration });
    }).observe({ type: "longtask", buffered: true });
    new PerformanceObserver((l) => {
      for (const e of l.getEntries()) if (e.name === "first-contentful-paint") v.fcp = e.startTime;
    }).observe({ type: "paint", buffered: true });
  } catch {
    /* unsupported entry type */
  }
}

const TYPE = { Document: "document", Script: "script", Stylesheet: "css", Image: "image", Font: "font" };

async function measure(browser, base, path, profileName, lang) {
  const prof = PROFILES[profileName];
  const ctx = await browser.newContext({ viewport: prof.viewport, deviceScaleFactor: 1, isMobile: prof.isMobile, hasTouch: prof.hasTouch });
  await ctx.addCookies([{ name: "sf_lang", value: lang, url: base }]);
  await ctx.addInitScript(observe);
  const page = await ctx.newPage();
  const cdp = await ctx.newCDPSession(page);
  const reqs = new Map();
  const bytes = { document: 0, script: 0, css: 0, image: 0, font: 0, other: 0, total: 0 };
  const images = [];
  let requests = 0;
  try {
    await cdp.send("Network.enable");
    await cdp.send("Network.setCacheDisabled", { cacheDisabled: true });
    if (prof.throttle) {
      await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: 150, downloadThroughput: (1.6 * 1024 * 1024) / 8, uploadThroughput: (750 * 1024) / 8 });
      await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
    }
    cdp.on("Network.requestWillBeSent", () => requests++);
    cdp.on("Network.responseReceived", (e) => reqs.set(e.requestId, { type: TYPE[e.type] ?? "other", url: e.response.url }));
    cdp.on("Network.loadingFinished", (e) => {
      const r = reqs.get(e.requestId);
      const n = e.encodedDataLength ?? 0;
      const t = r?.type ?? "other";
      bytes[t] += n;
      bytes.total += n;
      if (t === "image") images.push({ url: r.url, bytes: n });
    });
    await page.goto(`${base}${path}`, { waitUntil: "domcontentloaded", timeout: 180_000 });
    await page.waitForFunction(() => document.readyState === "complete", null, { timeout: 120_000 }).catch(() => undefined);
    await sleep(5000);
    const m = await page.evaluate(() => {
      const nav = performance.getEntriesByType("navigation")[0];
      const v = window.__pcv;
      const loadEnd = nav ? nav.loadEventEnd || nav.domContentLoadedEventEnd : performance.now();
      const fcp = v.fcp || performance.getEntriesByName("first-contentful-paint")[0]?.startTime || 0;
      const tbt = v.longtasks.filter((t) => t.start >= fcp && t.start <= loadEnd + 5000).reduce((s, t) => s + Math.max(0, t.duration - 50), 0);
      return { lcp: Math.round(v.lcp), lcpEl: v.lcpEl, cls: Math.round(v.cls * 1000) / 1000, tbt: Math.round(tbt), fcp: Math.round(fcp), ttfb: nav ? Math.round(nav.responseStart - nav.startTime) : null };
    });
    return { path, profile: profileName, lang, ...m, bytes, requests, bigImages: images.filter((i) => i.bytes > 300 * 1024).map((i) => ({ url: i.url.slice(0, 160), kb: Math.round(i.bytes / 1024) })) };
  } catch (e) {
    return { path, profile: profileName, lang, error: String(e.message ?? e).split("\n")[0].slice(0, 200), bytes, requests };
  } finally {
    await ctx.close();
  }
}

/**
 * Measures the pages (home, first listing, first detail/product) for both profiles in the first language.
 * Returns { results, findings } where findings use the shared finding shape.
 */
export async function runVitals(browser, base, pages, langs) {
  const pick = (kinds) => pages.find((p) => kinds.includes(p.kind) && !p.key.includes("?"));
  const targets = [pick(["home"]), pick(["listing"]), pick(["product", "detail"])].filter(Boolean);
  const lang = langs.includes("en") ? "en" : langs[0];
  const results = [];
  const findings = [];
  for (const t of targets) {
    for (const profile of ["mobile", "desktop"]) {
      const r = await measure(browser, base, t.key, profile, lang);
      results.push(r);
      const vp = profile === "mobile" ? "390" : "1440";
      const f = (severity, rule, message, data) => findings.push({ check: "vitals", severity, rule, message, url: `${base}${t.key}`, path: t.key, lang, viewport: vp, key: `vitals|${rule}|${t.key}|${profile}|${data?.url ?? ""}`, data });
      if (r.error) {
        f("error", "measure", `${profile}: measurement failed: ${r.error}`);
        continue;
      }
      const sev = profile === "mobile" ? "error" : "warn";
      if (r.lcp > THRESHOLDS.lcp) f(sev, "lcp", `${profile} LCP ${r.lcp} ms > ${THRESHOLDS.lcp} ms (element: ${r.lcpEl || "?"})`);
      if (r.cls > THRESHOLDS.cls) f(sev, "cls", `${profile} CLS ${r.cls} > ${THRESHOLDS.cls}`);
      if (r.tbt > THRESHOLDS.tbt) f(sev, "tbt", `${profile} TBT ${r.tbt} ms > ${THRESHOLDS.tbt} ms`);
      if (r.bytes.script / 1024 > THRESHOLDS.jsKB) f("warn", "js-bytes", `${profile} JS transfer ${Math.round(r.bytes.script / 1024)} KB > ${THRESHOLDS.jsKB} KB`);
      for (const img of r.bigImages) f("warn", "image-bytes", `${profile} image ${img.kb} KB > ${THRESHOLDS.imageKB} KB: ${img.url}`, img);
    }
  }
  return { results, findings };
}
