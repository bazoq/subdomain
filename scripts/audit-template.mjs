#!/usr/bin/env node
/**
 * Automated QA pass over one template's demo site (`demo-<id>.<root>`), used by the per-template audit.
 *
 *   node scripts/audit-template.mjs <templateId> [--root localhost:3000] [--out <dir>] [--max 14]
 *
 * Crawls the home page plus the internal links found in the header, footer and first content cards
 * (max N pages), at desktop (1440) and mobile (390) widths, then the home page again in Urdu. For every
 * page it records: HTTP status, console errors / page errors, failed requests, broken images, horizontal
 * overflow, suspicious text ("undefined", "NaN", "[object Object]", "Rs 0", "Lorem"), empty/"#" links and
 * images without alt. Screenshots (viewport-height slices of home, desktop + mobile + Urdu, and each page
 * top) go to <out>/<id>/. Prints a JSON report and writes <out>/<id>/report.json.
 *
 * Uses the locally installed Chrome through playwright-core (no browser download).
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "playwright-core";

const args = process.argv.slice(2);
const id = args.find((a) => !a.startsWith("--"));
const flag = (n, d) => {
  const i = args.indexOf(`--${n}`);
  return i >= 0 ? args[i + 1] : d;
};
if (!id) {
  console.error("usage: node scripts/audit-template.mjs <templateId> [--root localhost:3000] [--out dir] [--max 14]");
  process.exit(2);
}
const root = flag("root", "localhost:3000");
const isLocal = /localhost/.test(root);
const base = `${isLocal ? "http" : "https"}://demo-${id}.${root}`;
const outDir = join(flag("out", join(process.cwd(), ".audit")), id);
const maxPages = Number(flag("max", 14));
mkdirSync(outDir, { recursive: true });

const SUSPICIOUS = [/\bundefined\b/, /\bNaN\b/, /\[object Object\]/, /\bRs\.?\s?0\b(?![\d,.])/, /\blorem\b/i, /\bnull\b(?=[\s<])/];

async function inspect(page) {
  return page.evaluate((patterns) => {
    const res = { overflowX: 0, brokenImages: [], noAlt: 0, emptyLinks: [], suspicious: [] };
    res.overflowX = Math.max(0, document.documentElement.scrollWidth - window.innerWidth);
    for (const img of Array.from(document.images)) {
      if (img.complete && img.naturalWidth === 0 && img.currentSrc) res.brokenImages.push(img.currentSrc.slice(0, 160));
      if (!img.hasAttribute("alt")) res.noAlt++;
    }
    for (const a of Array.from(document.querySelectorAll("a"))) {
      const h = a.getAttribute("href");
      if (h === null || h === "" || h === "#") res.emptyLinks.push((a.textContent || a.getAttribute("aria-label") || "").trim().slice(0, 40) || "(no text)");
    }
    const text = document.body.innerText;
    for (const src of patterns) {
      const re = new RegExp(src, "i");
      const m = re.exec(text);
      if (m) res.suspicious.push(text.slice(Math.max(0, m.index - 40), m.index + 40).replace(/\s+/g, " "));
    }
    return res;
  }, SUSPICIOUS.map((r) => r.source));
}

async function collectLinks(page) {
  return page.evaluate((origin) => {
    const pick = (sel) => Array.from(document.querySelectorAll(sel)).map((a) => a.href).filter(Boolean);
    const all = [...pick("header a[href]"), ...pick("nav a[href]"), ...pick("footer a[href]"), ...pick("main a[href]")];
    const seen = new Set();
    const out = [];
    for (const href of all) {
      let u;
      try {
        u = new URL(href);
      } catch {
        continue;
      }
      if (u.origin !== origin || u.hash && u.pathname === location.pathname) continue;
      if (/\/(api|admin)(\/|$)/.test(u.pathname) || /\.(pdf|jpg|png|webp|svg)$/i.test(u.pathname)) continue;
      const key = u.pathname + u.search;
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(key);
    }
    return out;
  }, new URL(base).origin);
}

async function visit(ctx, path, label, shots) {
  const page = await ctx.newPage();
  const errors = [];
  const failed = [];
  page.on("pageerror", (e) => errors.push(`pageerror: ${e.message.slice(0, 200)}`));
  page.on("console", (m) => {
    if (m.type() === "error" && !/Download the React DevTools|favicon|\[HMR\]|Fast Refresh/.test(m.text())) errors.push(m.text().slice(0, 200));
  });
  page.on("response", (r) => {
    const u = r.url();
    if (r.status() >= 400 && !/favicon|__nextjs|_next\/webpack|hot-update/.test(u)) failed.push(`${r.status()} ${u.slice(0, 140)}`);
  });
  let status = 0;
  try {
    const res = await page.goto(base + path, { waitUntil: "networkidle", timeout: 90_000 });
    status = res?.status() ?? 0;
  } catch (e) {
    errors.push(`navigation: ${String(e).slice(0, 160)}`);
  }
  await page.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += 700) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 60));
    }
    window.scrollTo(0, 0);
  }).catch(() => undefined);
  await page.waitForTimeout(600);
  const found = await inspect(page).catch(() => ({}));
  const title = await page.title().catch(() => "");
  const files = [];
  if (shots) {
    const safe = (path === "/" ? "home" : path.replace(/[^a-z0-9]+/gi, "_").replace(/^_|_$/g, "")).slice(0, 60);
    const vp = page.viewportSize();
    const height = await page.evaluate(() => document.documentElement.scrollHeight).catch(() => vp.height);
    const slices = shots === "full" ? Math.min(6, Math.ceil(height / vp.height)) : 1;
    for (let i = 0; i < slices; i++) {
      await page.evaluate((y) => window.scrollTo(0, y), i * vp.height);
      await page.waitForTimeout(250);
      const file = join(outDir, `${label}-${safe}-${i + 1}.jpg`);
      // JPEG keeps the shots small enough for audit agents to read many of them
      await page.screenshot({ path: file, type: "jpeg", quality: 55 });
      files.push(file);
    }
  }
  await page.close();
  return { path, label, status, title, errors, failed, ...found, screenshots: files };
}

const browser = await chromium.launch({ channel: "chrome" }).catch(() => chromium.launch({ channel: "msedge" }));
const desktop = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });
const mobile = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, reducedMotion: "reduce" });
const urdu = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });
await urdu.addCookies([{ name: "sf_lang", value: "ur", url: base }]);

const report = { id, base, pages: [] };
try {
  const home = await visit(desktop, "/", "desktop", "full");
  report.pages.push(home);
  const probe = await desktop.newPage();
  await probe.goto(base + "/", { waitUntil: "networkidle", timeout: 90_000 }).catch(() => undefined);
  const links = (await collectLinks(probe).catch(() => [])).filter((p) => p !== "/").slice(0, maxPages - 1);
  await probe.close();
  report.links = links;
  for (const p of links) report.pages.push(await visit(desktop, p, "desktop", "top"));
  report.pages.push(await visit(mobile, "/", "mobile", "full"));
  for (const p of links.slice(0, 4)) report.pages.push(await visit(mobile, p, "mobile", "top"));
  report.pages.push(await visit(urdu, "/", "urdu", "full"));
} finally {
  await browser.close();
}

const problems = [];
for (const p of report.pages) {
  const where = `${p.label} ${p.path}`;
  if (p.status >= 400 || p.status === 0) problems.push(`${where}: HTTP ${p.status}`);
  for (const e of p.errors ?? []) problems.push(`${where}: ${e}`);
  for (const f of p.failed ?? []) problems.push(`${where}: request ${f}`);
  for (const b of p.brokenImages ?? []) problems.push(`${where}: broken image ${b}`);
  if (p.overflowX > 1) problems.push(`${where}: horizontal overflow ${p.overflowX}px`);
  for (const s of p.suspicious ?? []) problems.push(`${where}: suspicious text "…${s}…"`);
  if (p.emptyLinks?.length) problems.push(`${where}: ${p.emptyLinks.length} empty/# links (${p.emptyLinks.slice(0, 3).join(", ")})`);
  if (p.noAlt) problems.push(`${where}: ${p.noAlt} images without alt`);
}
report.problems = [...new Set(problems)];
writeFileSync(join(outDir, "report.json"), JSON.stringify(report, null, 2));
console.log(JSON.stringify({ id, pagesVisited: report.pages.length, links: report.links, problems: report.problems, screenshotsDir: outDir }, null, 2));
