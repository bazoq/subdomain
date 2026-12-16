#!/usr/bin/env node
/**
 * Production-readiness checker for one template demo site.
 *
 *   node scripts/prod-check/run.mjs <templateId> [--base url] [--viewports 320,390,768,1024,1440] [--langs en,ur]
 *        [--pages 40] [--vitals] [--flows] [--only check,...] [--quiet]
 *
 * Discovers pages, runs the checks for every page × language × viewport (max 2 pages in parallel, one browser),
 * optionally measures vitals (production server only) and runs functional flows, then writes
 * .audit/prod-check/<id>/<YYYYMMDD-HHMM>/{report.json, summary.md, shots/*.jpg}. Exit code 1 when any error exists.
 * Uses the locally installed Chrome (msedge fallback) through playwright-core; nothing is downloaded.
 */
import { join } from "node:path";
import { chromium } from "playwright-core";
import { CHECKS, CHECK_NAMES } from "./checks/index.mjs";
import { discover } from "./discover.mjs";
import { ensureDir, gotoPage, installHelpers, makeFinding, pool, scrollThrough, slugPath, stamp, waitForServer } from "./lib.mjs";
import { printSummary, writeReport } from "./report.mjs";
import { isDevServer, runVitals } from "./vitals.mjs";
import { addProduct, runFlows } from "./flows.mjs";

const HELP = `usage: node scripts/prod-check/run.mjs <templateId> [options]
  --base <url>          site origin (default http://demo-<id>.localhost:3000)
  --viewports <list>    widths in CSS px (default 320,390,768,1024,1440)
  --langs <list>        en,ur (default both; sf_lang cookie)
  --pages <n>           max pages incl. the 404 probe (default 40)
  --vitals              lab vitals for home/listing/detail (production server only)
  --flows               functional flows (writes "Prod Check" records to the local DB)
  --only <list>         subset of: ${CHECK_NAMES.join(",")},vitals,flows
  --quiet               no per-page progress lines`;

const HEIGHTS = { 320: 568, 360: 740, 390: 844, 414: 896, 768: 1024, 1024: 768, 1280: 800, 1440: 900, 1920: 1080 };
const CHECK_TIMEOUT = 120_000;

function parseArgs(argv) {
  const o = { viewports: [320, 390, 768, 1024, 1440], langs: ["en", "ur"], pages: 40, vitals: false, flows: false, only: null, quiet: false, base: null, id: null };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    const val = () => argv[++i];
    if (a === "--base") o.base = val().replace(/\/+$/, "");
    else if (a === "--viewports") o.viewports = val().split(",").map(Number).filter((n) => n > 0);
    else if (a === "--langs") o.langs = val().split(",").map((s) => s.trim()).filter(Boolean);
    else if (a === "--pages") o.pages = Math.max(1, Number(val()) || 40);
    else if (a === "--vitals") o.vitals = true;
    else if (a === "--flows") o.flows = true;
    else if (a === "--only") o.only = val().split(",").map((s) => s.trim()).filter(Boolean);
    else if (a === "--quiet") o.quiet = true;
    else if (a === "--help" || a === "-h") o.help = true;
    else if (!a.startsWith("--") && !o.id) o.id = a;
    else throw new Error(`unknown argument ${a}`);
  }
  if (o.only) {
    const unknown = o.only.filter((c) => ![...CHECK_NAMES, "vitals", "flows"].includes(c));
    if (unknown.length) throw new Error(`unknown check(s) in --only: ${unknown.join(", ")}`);
    if (o.only.includes("vitals")) o.vitals = true;
    if (o.only.includes("flows")) o.flows = true;
  }
  return o;
}

function withTimeout(promise, ms, label) {
  let timer;
  return Promise.race([promise, new Promise((_, rej) => (timer = setTimeout(() => rej(new Error(`${label} timed out after ${ms / 1000}s`)), ms)))]).finally(() => clearTimeout(timer));
}

async function main() {
  let opts;
  try {
    opts = parseArgs(process.argv.slice(2));
  } catch (e) {
    console.error(`${e.message}\n${HELP}`);
    process.exit(2);
  }
  if (opts.help || !opts.id) {
    console.error(HELP);
    process.exit(opts.help ? 0 : 2);
  }
  const started = Date.now();
  const startedAt = new Date().toISOString();
  const base = opts.base ?? `http://demo-${opts.id}.localhost:3000`;
  const origin = new URL(base).origin;
  const outDir = ensureDir(process.cwd(), ".audit", "prod-check", opts.id, stamp());
  const shotsDir = ensureDir(outDir, "shots");
  const checks = CHECKS.filter((c) => !opts.only || opts.only.includes(c.name));
  const widest = Math.max(...opts.viewports);
  const log = (s) => {
    if (!opts.quiet) process.stderr.write(`${s}\n`);
  };

  if (!(await waitForServer(base, 120_000))) {
    console.error(`${base} does not answer (is the server running?)`);
    process.exit(2);
  }
  const dev = await isDevServer(base);
  const server = dev ? "next dev" : "production";
  log(`prod-check ${opts.id} @ ${base} (${server}) → ${outDir}`);

  const browser = await chromium.launch({ channel: "chrome" }).catch(() => chromium.launch({ channel: "msedge" }));
  const contexts = new Map();
  const newContext = async (lang, width) => {
    const ctx = await browser.newContext({
      viewport: { width, height: HEIGHTS[width] ?? Math.round(width * (width < 1024 ? 2 : 0.625)) },
      deviceScaleFactor: 1,
      isMobile: width < 1024,
      hasTouch: width < 1024,
      reducedMotion: "reduce",
    });
    await ctx.addCookies([{ name: "sf_lang", value: lang, url: base }]);
    await ctx.addInitScript(installHelpers);
    return ctx;
  };
  const getContext = async (lang, width) => {
    const k = `${lang}@${width}`;
    if (!contexts.has(k)) contexts.set(k, newContext(lang, width));
    return contexts.get(k);
  };

  const findings = [];
  const views = [];
  const shared = { meta: [] };
  const report = { templateId: opts.id, base, startedAt, server, options: { viewports: opts.viewports, langs: opts.langs, pages: opts.pages, vitals: opts.vitals, flows: opts.flows, only: opts.only }, notes: [], pages: [], views, findings, vitals: [], flows: [] };

  try {
    // --- discovery
    const disc = await discover(browser, base, { maxPages: opts.pages, lang: opts.langs.includes("en") ? "en" : opts.langs[0] });
    report.pages = disc.pages;
    report.notes.push(...disc.notes);
    report.ecommerce = disc.ecommerce;
    report.brand = disc.brand;
    log(`discovered ${disc.pages.length} pages${disc.ecommerce ? " (ecommerce)" : ""}: ${disc.pages.map((p) => p.key).join(" ")}`);

    // /cart and /checkout are audited with one product in the cart (once per context; localStorage persists)
    const seeded = new Map();
    const seedCart = (lang, vp, ctx) => {
      const k = `${lang}@${vp}`;
      if (!seeded.has(k)) {
        seeded.set(
          k,
          (async () => {
            const product = disc.pages.find((p) => p.kind === "product");
            if (!product) return;
            const page = await ctx.newPage();
            try {
              await addProduct({ page, lang }, base, product.key);
            } catch (e) {
              report.notes.push(`cart not seeded for ${k}: ${String(e?.message ?? e).slice(0, 120)}`);
            } finally {
              await page.close().catch(() => undefined);
            }
          })(),
        );
      }
      return seeded.get(k);
    };

    // --- per page × lang × viewport checks
    const tasks = [];
    if (checks.length) for (const p of disc.pages) for (const lang of opts.langs) for (const vp of opts.viewports) tasks.push({ ...p, lang, vp });
    let done = 0;
    await pool(tasks, 2, async (t) => {
      const t0 = Date.now();
      const ctx = await getContext(t.lang, t.vp);
      if (disc.ecommerce && (t.kind === "cart" || t.kind === "checkout")) await seedCart(t.lang, t.vp, ctx);
      const page = await ctx.newPage();
      const state = { expect404: t.kind === "notfound" };
      for (const c of checks) c.setup?.(page, state);
      const url = `${base}${t.key}`;
      const nav = await gotoPage(page, url);
      state.status = nav.status;
      state.navError = nav.error;
      let screenshot;
      if (!nav.error) {
        await scrollThrough(page);
        screenshot = join(shotsDir, `${slugPath(t.key)}-${t.lang}-${t.vp}.jpg`);
        await page.screenshot({ path: screenshot, type: "jpeg", quality: 55 }).catch(() => (screenshot = undefined));
      }
      const before = findings.length;
      const info = { url, path: t.key, lang: t.lang, viewport: String(t.vp), screenshot };
      for (const c of checks) {
        if (c.scope === "pageLang" && t.vp !== widest) continue;
        if (nav.error && c.name !== "http") continue;
        const add = (f) => findings.push(makeFinding({ ...info, check: c.name }, f));
        const cctx = { page, url, key: t.key, kind: t.kind, lang: t.lang, viewport: String(t.vp), base, origin, brand: disc.brand, add, state, shared };
        try {
          await withTimeout(c.run(cctx), CHECK_TIMEOUT, c.name);
        } catch (e) {
          add({ severity: "warn", rule: "check-failed", message: `${c.name} check could not run: ${String(e?.message ?? e).split("\n")[0].slice(0, 200)}` });
        }
      }
      state.closing = true;
      await page.close().catch(() => undefined);
      const mine = findings.slice(before);
      views.push({ key: t.key, kind: t.kind, lang: t.lang, viewport: t.vp, status: nav.status, error: nav.error, screenshot, ms: Date.now() - t0, errors: mine.filter((f) => f.severity === "error").length, warns: mine.filter((f) => f.severity === "warn").length });
      done++;
      log(`[${done}/${tasks.length}] ${t.lang}@${t.vp} ${t.key} ${nav.status} · ${mine.filter((f) => f.severity === "error").length} err ${mine.filter((f) => f.severity === "warn").length} warn · ${((Date.now() - t0) / 1000).toFixed(1)}s`);
    });

    // --- cross-page checks (unique titles / descriptions)
    for (const c of checks) c.crossPage?.(shared, (f) => findings.push(makeFinding({ check: c.name }, f)));

    // --- vitals
    if (opts.vitals) {
      if (dev) {
        report.notes.push("vitals skipped: the site is served by `next dev` (run against `next start`)");
        log("vitals skipped (next dev)");
      } else {
        log("measuring vitals…");
        const v = await runVitals(browser, base, disc.pages, opts.langs);
        report.vitals = v.results;
        findings.push(...v.findings.map((f) => makeFinding({ check: "vitals" }, f)));
      }
    }

    // --- flows
    if (opts.flows) {
      log("running flows…");
      const fl = await runFlows({ base, disc, langs: opts.langs, viewports: opts.viewports, outDir, newContext });
      report.flows = fl.results;
      findings.push(...fl.findings.map((f) => makeFinding({ check: "flows" }, f)));
    }
  } finally {
    for (const c of contexts.values()) await (await c).close().catch(() => undefined);
    await browser.close().catch(() => undefined);
  }

  report.durationSec = Math.round((Date.now() - started) / 1000);
  const counts = writeReport(outDir, report);
  printSummary(outDir, report, counts);
  process.exit(counts.total.error > 0 ? 1 : 0);
}

main().catch((e) => {
  console.error(e?.stack ?? e);
  process.exit(2);
});
