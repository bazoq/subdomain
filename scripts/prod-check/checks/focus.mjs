/**
 * Check 10: keyboard focus. Tabs through the first 25 focusable elements. Each must show a focus indicator:
 * outline (style != none, width >= 1px, not transparent) or a visible box-shadow that differs from the unfocused
 * state (error if neither; warn when only colour/background/border/underline changes). Focus landing on an
 * invisible / off-screen element is a warn. A skip link to the main content should be the first focusable (warn).
 */
const STEPS = 25;

/** Runs in the page after each Tab: snapshot of the focused element and the unfocused style of the previous one. */
function snapshot() {
  const H = window.__pc;
  const look = (el) => {
    void getComputedStyle(el).outlineStyle; // force style recalc so focus transitions start
    for (const a of el.getAnimations()) {
      try {
        a.finish();
      } catch {
        /* infinite animations cannot finish */
      }
    }
    const s = getComputedStyle(el);
    return {
      outline: `${s.outlineStyle}|${s.outlineWidth}|${s.outlineColor}`,
      outlineStyle: s.outlineStyle,
      outlineWidth: parseFloat(s.outlineWidth) || 0,
      outlineColor: s.outlineColor,
      boxShadow: s.boxShadow,
      other: [s.backgroundColor, s.color, s.borderTopColor, s.borderBottomColor, s.borderBottomWidth, s.textDecorationLine, s.textDecorationColor].join("|"),
    };
  };
  const prev = window.__pcFocusPrev;
  let prevUnfocused = null;
  if (prev && prev.isConnected && document.activeElement !== prev) prevUnfocused = look(prev);
  const el = document.activeElement;
  if (!el || el === document.body || el === document.documentElement) {
    window.__pcFocusPrev = null;
    return { done: true, prevUnfocused };
  }
  // the next dev overlay host is dev tooling, not part of the page
  if (el.localName === "nextjs-portal" || el.closest("nextjs-portal")) {
    window.__pcFocusPrev = null;
    return { done: false, skip: true, prevUnfocused };
  }
  window.__pcFocusPrev = el;
  // read the focused style first: it finishes focus transitions (e.g. a skip link sliding in) before measuring
  const focused = look(el);
  const r = el.getBoundingClientRect();
  const visible = H.visible(el) && r.width > 1 && r.height > 1 && r.bottom > 0 && r.right > 0 && r.top < innerHeight && r.left < innerWidth;
  let target = null;
  const href = el.getAttribute("href") ?? "";
  if (href.startsWith("#") && href.length > 1) {
    const t = document.getElementById(decodeURIComponent(href.slice(1)));
    target = t ? { exists: true, main: t.localName === "main" || t.getAttribute("role") === "main" || !!t.querySelector("main") || !!t.closest("main") } : { exists: false };
  }
  return {
    done: false,
    prevUnfocused,
    focused,
    selector: H.sel(el),
    snippet: H.snip(el),
    name: H.name(el).slice(0, 50),
    visible,
    href,
    target,
    id: el.id || H.sel(el),
  };
}

const transparent = (c) => /rgba\([^)]*,\s*0\)$|transparent/.test(c);
/** A box-shadow with a visible layer: non-transparent colour and some blur or spread. */
function visibleShadow(bs) {
  if (!bs || bs === "none") return false;
  return bs.split(/,(?![^(]*\))/).some((layer) => {
    const color = (layer.match(/rgba?\([^)]*\)/) ?? ["rgb(0,0,0)"])[0];
    if (transparent(color)) return false;
    const nums = layer
      .replace(/rgba?\([^)]*\)/, "")
      .match(/-?[\d.]+px/g)
      ?.map((n) => parseFloat(n)) ?? [];
    const [, , blur = 0, spread = 0] = nums;
    return blur > 0 || spread > 0;
  });
}

const check = {
  name: "focus",
  scope: "view",
  async run(ctx) {
    const { page, add } = ctx;
    await page.evaluate(() => {
      window.scrollTo(0, 0);
      window.__pcFocusPrev = null;
      if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur();
      // move the sequential focus starting point to the top of the document
      document.body.setAttribute("tabindex", "-1");
      document.body.focus({ preventScroll: true });
      document.body.removeAttribute("tabindex");
    });
    const items = [];
    const seen = new Set();
    for (let i = 0; i < STEPS; i++) {
      await page.keyboard.press("Tab");
      const s = await page.evaluate(snapshot).catch(() => ({ done: true }));
      if (items.length && s.prevUnfocused) items[items.length - 1].unfocused = s.prevUnfocused;
      if (s.done) break;
      if (s.skip) continue;
      if (seen.has(s.id)) break; // wrapped around
      seen.add(s.id);
      items.push(s);
      // a Tab that navigated away (should not happen) ends the walk
      if (!page.url().startsWith(ctx.url.split("?")[0].split("#")[0])) break;
    }
    // unfocused style of the last element
    if (items.length) {
      const last = await page
        .evaluate(() => {
          const el = window.__pcFocusPrev;
          if (!el) return null;
          el.blur();
          const s = getComputedStyle(el);
          return { outline: `${s.outlineStyle}|${s.outlineWidth}|${s.outlineColor}`, boxShadow: s.boxShadow, other: [s.backgroundColor, s.color, s.borderTopColor, s.borderBottomColor, s.borderBottomWidth, s.textDecorationLine, s.textDecorationColor].join("|") };
        })
        .catch(() => null);
      items[items.length - 1].unfocused = last;
    }

    if (!items.length) {
      add({ severity: "warn", rule: "no-focusable", message: "Tab reached no focusable element" });
      return;
    }
    // skip link
    const first = items[0];
    if (!(first.target?.exists && first.target.main)) {
      add({ severity: "warn", rule: "skip-link", message: `first focusable is not a skip link to the main content: "${first.name}" ${first.href ? `(href ${first.href})` : ""}`, selector: first.selector, snippet: first.snippet, key: "focus|skip-link" });
    }
    for (const it of items) {
      const f = it.focused;
      const outline = f.outlineStyle !== "none" && f.outlineWidth >= 1 && !transparent(f.outlineColor);
      const shadow = visibleShadow(f.boxShadow) && (!it.unfocused || it.unfocused.boxShadow !== f.boxShadow);
      if (!it.visible) {
        add({ severity: "warn", rule: "focus-invisible", message: `focus lands on an invisible/off-screen element "${it.name}"`, selector: it.selector, snippet: it.snippet });
        continue;
      }
      if (outline || shadow) continue;
      const changed = it.unfocused && it.unfocused.other !== f.other;
      if (changed) add({ severity: "warn", rule: "focus-weak", message: `focus shown only by colour/background/border change on "${it.name}"`, selector: it.selector, snippet: it.snippet });
      else add({ severity: "error", rule: "focus-indicator", message: `no visible focus indicator on "${it.name}"`, selector: it.selector, snippet: it.snippet });
    }
  },
};

export default check;
