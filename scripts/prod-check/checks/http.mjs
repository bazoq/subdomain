/**
 * Check 1: HTTP status, console errors, page errors and failed requests.
 * The 404 probe must answer 404 and still render a not-found UI (h1 + a link home) after hydration.
 */
import { CONSOLE_IGNORE, truncate } from "../lib.mjs";

const check = {
  name: "http",
  scope: "view",

  /** Attaches listeners before navigation; collected data lives on `state`. */
  setup(page, state) {
    state.console = [];
    state.pageErrors = [];
    state.failed = [];
    page.on("pageerror", (e) => state.pageErrors.push(truncate(e?.message ?? e, 300)));
    page.on("console", (m) => {
      if (m.type() !== "error") return;
      const text = m.text();
      if (CONSOLE_IGNORE.test(text)) return;
      // "Failed to load resource" duplicates the failed-request findings below (which carry the URL)
      if (/^Failed to load resource/i.test(text)) return;
      state.console.push(truncate(text, 300));
    });
    page.on("requestfailed", (req) => {
      if (state.closing) return;
      const err = req.failure()?.errorText ?? "failed";
      state.failed.push({ url: req.url(), status: 0, error: err, type: req.resourceType() });
    });
    page.on("response", (res) => {
      if (state.closing) return;
      const s = res.status();
      if (s < 400) return;
      const u = res.url();
      if (state.expect404 && res.request().resourceType() === "document" && s === 404) return;
      state.failed.push({ url: u, status: s, error: `HTTP ${s}`, type: res.request().resourceType() });
    });
  },

  async run(ctx) {
    const { state, kind, add, origin } = ctx;
    if (kind === "notfound") {
      if (state.status !== 404) add({ severity: "error", rule: "status-404", message: `404 probe answered HTTP ${state.status} (expected 404)` });
      const ui = await ctx.page
        .evaluate(() => {
          const h1 = document.querySelector("h1");
          const home = Array.from(document.querySelectorAll("main a[href], a[href]")).some((a) => {
            const u = new URL(a.href, location.href);
            return u.origin === location.origin && u.pathname === "/";
          });
          return { h1: h1 ? h1.textContent.trim() : "", home, overlay: !!document.querySelector("nextjs-portal") };
        })
        .catch(() => ({ h1: "", home: false }));
      if (!ui.h1) add({ severity: "error", rule: "notfound-ui", message: "404 page renders no h1 after hydration" });
      if (!ui.home) add({ severity: "warn", rule: "notfound-ui", message: "404 page has no link back to the home page" });
    } else if (state.status !== 200) {
      add({ severity: "error", rule: "status", message: `HTTP ${state.status}${state.navError ? ` (${state.navError})` : ""} (expected 200)` });
    }
    for (const e of state.pageErrors) add({ severity: "error", rule: "page-error", message: e, key: `http|page-error|${e.slice(0, 120)}` });
    for (const e of state.console) add({ severity: "error", rule: "console-error", message: e, key: `http|console-error|${e.slice(0, 120)}` });

    // failed requests: same-origin = error each; third-party = grouped warn per host+type
    const thirdParty = new Map();
    for (const f of state.failed) {
      let u;
      try {
        u = new URL(f.url);
      } catch {
        continue;
      }
      // the main document's own failure is the navigation result (status above); a retried attempt is not a finding
      if (f.type === "document" && f.status === 0 && u.href.split("#")[0] === ctx.url) continue;
      // aborted RSC prefetches / media range requests are normal browser behaviour, not failures
      if (/ERR_ABORTED/.test(f.error)) {
        if (u.origin === origin && f.type !== "document" && !/_rsc=/.test(u.search)) add({ severity: "info", rule: "request-aborted", message: `${f.type} aborted: ${truncate(u.pathname + u.search, 140)}`, key: `http|aborted|${u.pathname}` });
        continue;
      }
      if (u.origin === origin) {
        add({ severity: "error", rule: "request-failed", message: `${f.error} ${f.type} ${truncate(u.pathname + u.search, 160)}`, key: `http|request-failed|${f.status}|${u.pathname}` });
      } else {
        const k = `${u.host}|${f.type}|${f.error}`;
        const g = thirdParty.get(k) ?? { host: u.host, type: f.type, error: f.error, urls: [] };
        g.urls.push(truncate(f.url, 140));
        thirdParty.set(k, g);
      }
    }
    for (const g of thirdParty.values()) {
      add({
        severity: ["image", "font", "media"].includes(g.type) ? "warn" : "error",
        rule: "third-party-failed",
        message: `${g.urls.length}× ${g.type} from ${g.host} failed (${g.error}): ${g.urls.slice(0, 2).join(" , ")}`,
        key: `http|third-party|${g.host}|${g.type}|${g.error}`,
      });
    }
  },
};

export default check;
