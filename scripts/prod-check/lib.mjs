/**
 * Shared helpers for the production-readiness checker: Node-side HTTP (works for *.localhost hosts), resilient
 * navigation, a tiny concurrency pool, finding factory and the in-page helper library (window.__pc).
 */
import http from "node:http";
import https from "node:https";
import { mkdirSync } from "node:fs";
import { join } from "node:path";

export const SEVERITIES = ["error", "warn", "info"];

/** Console noise from the dev toolchain that says nothing about the page itself. */
export const CONSOLE_IGNORE = /Download the React DevTools|\[HMR\]|\[Fast Refresh\]|webpack-hmr|turbopack-hmr|__nextjs_original-stack-frame/i;

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/**
 * GET/HEAD a URL from Node. `*.localhost` hosts do not resolve in Node on Windows (ENOTFOUND), so they are sent to
 * 127.0.0.1 with the original Host header. Resolves to { status, contentType, length, body? } or { status: 0, error }.
 */
export function httpGet(url, { method = "GET", body = false, timeout = 20_000, maxBytes = 3_000_000 } = {}) {
  return new Promise((resolve) => {
    let u;
    try {
      u = new URL(url);
    } catch {
      resolve({ status: 0, error: "invalid URL" });
      return;
    }
    const lib = u.protocol === "https:" ? https : http;
    const local = /(^|\.)localhost$/i.test(u.hostname);
    const req = lib.request(
      {
        method,
        protocol: u.protocol,
        hostname: local ? "127.0.0.1" : u.hostname,
        port: u.port || (u.protocol === "https:" ? 443 : 80),
        path: u.pathname + u.search,
        headers: { Host: u.host, "User-Agent": "Mozilla/5.0 (prod-check)", Accept: "*/*" },
        servername: local ? undefined : u.hostname,
        timeout,
      },
      (res) => {
        const out = { status: res.statusCode ?? 0, contentType: String(res.headers["content-type"] ?? ""), length: Number(res.headers["content-length"] ?? 0), location: res.headers.location };
        if (!body || method === "HEAD") {
          res.resume();
          res.on("end", () => resolve(out));
          res.on("error", () => resolve(out));
          // do not download large bodies just to learn the status
          setTimeout(() => {
            res.destroy();
            resolve(out);
          }, 50);
          return;
        }
        const chunks = [];
        let size = 0;
        res.on("data", (c) => {
          size += c.length;
          if (size <= maxBytes) chunks.push(c);
        });
        res.on("end", () => resolve({ ...out, body: Buffer.concat(chunks).toString("utf8") }));
        res.on("error", (e) => resolve({ ...out, error: String(e.message ?? e) }));
      },
    );
    req.on("timeout", () => req.destroy(new Error("timeout")));
    req.on("error", (e) => resolve({ status: 0, error: String(e.code ?? e.message ?? e) }));
    req.end();
  });
}

/** Follows up to 5 redirects (og:image URLs on CDNs often redirect). */
export async function httpGetFollow(url, opts = {}) {
  let cur = url;
  for (let i = 0; i < 5; i++) {
    const res = await httpGet(cur, opts);
    if (res.status >= 300 && res.status < 400 && res.location) {
      cur = new URL(res.location, cur).href;
      continue;
    }
    return { ...res, finalUrl: cur };
  }
  return { status: 0, error: "too many redirects", finalUrl: cur };
}

/** Waits until the origin answers HTTP again (dev server restarts), polling every 3 s up to `max` ms. */
export async function waitForServer(url, max = 120_000) {
  const end = Date.now() + max;
  while (Date.now() < end) {
    const r = await httpGet(new URL("/robots.txt", url).href, { timeout: 30_000 });
    if (r.status > 0) return true;
    await sleep(3000);
  }
  return false;
}

/**
 * Navigates with `domcontentloaded`, then waits for network idle (max `idle` ms). Retries once on net::ERR_*
 * (after waiting for a restarting server to come back) and once on a timeout (first compile on `next dev`).
 * Returns { status, error }.
 */
export async function gotoPage(page, url, { idle = 10_000, timeout = 90_000 } = {}) {
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const res = await page.goto(url, { waitUntil: "domcontentloaded", timeout });
      await page.waitForLoadState("networkidle", { timeout: idle }).catch(() => undefined);
      return { status: res?.status() ?? 0, error: null };
    } catch (e) {
      const msg = String(e?.message ?? e);
      if (attempt === 0 && /net::ERR_/.test(msg)) {
        if (/ERR_CONNECTION_REFUSED|ERR_CONNECTION_RESET|ERR_EMPTY_RESPONSE/.test(msg)) await waitForServer(url);
        else await sleep(1500);
        continue;
      }
      if (attempt === 0 && /Timeout/i.test(msg)) continue;
      return { status: 0, error: msg.split("\n")[0].slice(0, 220) };
    }
  }
  return { status: 0, error: "navigation failed" };
}

/** Scrolls through the page so lazy images / reveal-on-scroll content load, then returns to the top. */
export async function scrollThrough(page) {
  await page
    .evaluate(async () => {
      const step = Math.max(300, Math.floor(window.innerHeight * 0.8));
      const max = Math.min(document.documentElement.scrollHeight, 30_000);
      for (let y = 0; y < max; y += step) {
        window.scrollTo(0, y);
        await new Promise((r) => setTimeout(r, 70));
      }
      window.scrollTo(0, document.documentElement.scrollHeight);
      await new Promise((r) => setTimeout(r, 150));
      window.scrollTo(0, 0);
    })
    .catch(() => undefined);
  await page.waitForLoadState("networkidle", { timeout: 5_000 }).catch(() => undefined);
  await page.waitForTimeout(250);
}

/** Runs `worker(item)` over `items` with at most `limit` in flight. */
export async function pool(items, limit, worker) {
  const results = new Array(items.length);
  let next = 0;
  const run = async () => {
    while (next < items.length) {
      const i = next++;
      results[i] = await worker(items[i], i);
    }
  };
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, run));
  return results;
}

export function stamp(d = new Date()) {
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}`;
}

export function ensureDir(...parts) {
  const dir = join(...parts);
  mkdirSync(dir, { recursive: true });
  return dir;
}

/** Safe file name fragment for a path like /shop/c/knives?sort=newest. */
export function slugPath(path) {
  if (path === "/") return "home";
  return path.replace(/^\//, "").replace(/[^a-z0-9]+/gi, "_").replace(/^_|_$/g, "").slice(0, 60) || "page";
}

export function truncate(s, n = 160) {
  const str = String(s ?? "").replace(/\s+/g, " ").trim();
  return str.length > n ? `${str.slice(0, n - 1)}…` : str;
}

/** Pakistani/Arabic-Indic digits -> ASCII, so order numbers rendered in Urdu digits still match. */
export function asciiDigits(s) {
  return String(s ?? "").replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0)).replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660));
}

/**
 * In-page helper library, installed with context.addInitScript(installHelpers) so every check can call
 * window.__pc.sel(el) / snip(el) / visible(el) / hiddenFromAT(el) / name(el). Must stay self-contained (serialized).
 */
export function installHelpers() {
  if (window.__pc) return;
  const okClass = (c) => c && c.length < 32 && !/[:[\]/()!.@%#&>*=,'"]/.test(c);
  const sel = (el) => {
    if (!el || el.nodeType !== 1) return "";
    const parts = [];
    let cur = el;
    for (let depth = 0; cur && cur.nodeType === 1 && depth < 5; depth++) {
      if (cur.id && /^[A-Za-z][\w-]*$/.test(cur.id) && document.querySelectorAll(`#${CSS.escape(cur.id)}`).length === 1) {
        parts.unshift(`#${cur.id}`);
        break;
      }
      let p = cur.localName;
      const cls = Array.from(cur.classList).filter(okClass).slice(0, 2);
      if (cls.length) p += `.${cls.map((c) => CSS.escape(c)).join(".")}`;
      const parent = cur.parentElement;
      if (parent) {
        const same = Array.from(parent.children).filter((c) => c.localName === cur.localName);
        if (same.length > 1) p += `:nth-of-type(${same.indexOf(cur) + 1})`;
      }
      parts.unshift(p);
      if (["main", "header", "footer", "nav", "body", "aside", "form"].includes(cur.localName)) break;
      cur = parent;
    }
    return parts.join(" > ");
  };
  const snip = (el, n = 180) => {
    if (!el || el.nodeType !== 1) return "";
    const open = el.outerHTML.slice(0, el.outerHTML.indexOf(">") + 1).replace(/\s+/g, " ");
    const text = (el.innerText ?? el.textContent ?? "").replace(/\s+/g, " ").trim().slice(0, 60);
    const s = text ? `${open}${text}…` : open;
    return s.length > n ? `${s.slice(0, n - 1)}…` : s;
  };
  const visible = (el) => {
    if (!el || !el.isConnected) return false;
    if (el.checkVisibility && !el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) return false;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  };
  const hiddenFromAT = (el) => !!el.closest('[aria-hidden="true"], [inert], [hidden]');
  const textOf = (n) => (n.innerText ?? n.textContent ?? "").replace(/\s+/g, " ").trim();
  /** Approximate accessible name (aria-labelledby, aria-label, content incl. img alt / svg title, title, value). */
  const name = (el) => {
    const lb = el.getAttribute("aria-labelledby");
    if (lb) {
      const t = lb
        .split(/\s+/)
        .map((id) => document.getElementById(id))
        .filter(Boolean)
        .map(textOf)
        .join(" ")
        .trim();
      if (t) return t;
    }
    const al = (el.getAttribute("aria-label") ?? "").trim();
    if (al) return al;
    if (el.localName === "input") {
      const type = (el.getAttribute("type") ?? "text").toLowerCase();
      if (["button", "submit", "reset"].includes(type)) return (el.value || (type === "submit" ? "Submit" : "")).trim();
      if (type === "image") return (el.getAttribute("alt") ?? "").trim();
      if (el.labels?.length) return Array.from(el.labels).map(textOf).join(" ").trim();
    }
    if (["select", "textarea"].includes(el.localName) && el.labels?.length) return Array.from(el.labels).map(textOf).join(" ").trim();
    // content: visible text + img alt + svg <title>, skipping aria-hidden descendants
    let out = "";
    const walk = (n) => {
      for (const c of n.childNodes) {
        if (c.nodeType === 3) out += c.textContent;
        else if (c.nodeType === 1) {
          if (c.getAttribute("aria-hidden") === "true") continue;
          if (c.localName === "img") out += ` ${c.getAttribute("alt") ?? ""} `;
          else if (c.localName === "svg") {
            const t = c.querySelector("title");
            if (t) out += ` ${t.textContent} `;
            const l = c.getAttribute("aria-label");
            if (l) out += ` ${l} `;
          } else {
            const l = c.getAttribute("aria-label");
            if (l) out += ` ${l} `;
            else walk(c);
          }
        }
      }
    };
    walk(el);
    out = out.replace(/\s+/g, " ").trim();
    if (out) return out;
    return (el.getAttribute("title") ?? "").trim();
  };
  window.__pc = { sel, snip, visible, hiddenFromAT, name, textOf };
}

/** Builds a finding bound to the page context. */
export function makeFinding(base, f) {
  const sev = SEVERITIES.includes(f.severity) ? f.severity : "warn";
  return {
    check: f.check ?? base.check,
    severity: sev,
    rule: f.rule ?? f.check ?? base.check,
    message: truncate(f.message, 400),
    url: f.url ?? base.url,
    path: f.path ?? base.path,
    lang: f.lang ?? base.lang,
    viewport: f.viewport ?? base.viewport,
    selector: f.selector ? truncate(f.selector, 200) : undefined,
    snippet: f.snippet ? truncate(f.snippet, 240) : undefined,
    screenshot: f.screenshot ?? base.screenshot,
    key: f.key,
    data: f.data,
  };
}
