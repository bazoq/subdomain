/**
 * Check 6: links and buttons. No accessible name (error), target size < 24×24 CSS px without the WCAG 2.5.8
 * spacing exception and not inline in text (warn), href="#" / javascript: links (warn), duplicate ids (error).
 */
const MIN = 24;

const check = {
  name: "links",
  scope: "view",
  async run(ctx) {
    const { page, add } = ctx;
    const r = await page.evaluate((min) => {
      const H = window.__pc;
      const out = { noName: [], small: [], badHref: [], dupIds: [] };
      const interactive = Array.from(
        document.querySelectorAll('a[href], button, [role="button"], [role="link"], [role="tab"], [role="menuitem"], input:not([type="hidden"]), select, textarea, summary'),
      ).filter((el) => !H.hiddenFromAT(el));

      // accessible name (links/buttons only; form fields are covered by axe "label")
      for (const el of interactive) {
        const isBtnLike = el.matches('a[href], button, [role="button"], [role="link"], [role="tab"], [role="menuitem"], input[type="button"], input[type="submit"], input[type="reset"], input[type="image"], summary');
        if (!isBtnLike) continue;
        if (!H.visible(el) && el.tabIndex < 0) continue;
        if (!H.name(el)) out.noName.push({ selector: H.sel(el), snippet: H.snip(el) });
      }

      // target size (2.5.8): visible, not inline in a sentence, no 24px spacing circle clear of other targets
      const vis = interactive.filter((el) => H.visible(el)).map((el) => ({ el, r: el.getBoundingClientRect() }));
      const inlineInText = (el) => {
        if (getComputedStyle(el).display !== "inline") return false;
        const p = el.parentElement;
        if (!p) return false;
        const own = Array.from(p.childNodes)
          .filter((n) => n !== el)
          .map((n) => n.textContent ?? "")
          .join("")
          .trim();
        return own.length > 0;
      };
      const undersized = vis.filter((t) => (t.r.width < min || t.r.height < min) && t.r.width > 1 && t.r.height > 1 && !inlineInText(t.el));
      for (const t of undersized) {
        const cx = t.r.left + t.r.width / 2;
        const cy = t.r.top + t.r.height / 2;
        const rad = min / 2;
        let conflict = false;
        for (const o of vis) {
          if (o.el === t.el || o.el.contains(t.el) || t.el.contains(o.el)) continue;
          const small = o.r.width < min || o.r.height < min;
          if (small) {
            const ox = o.r.left + o.r.width / 2;
            const oy = o.r.top + o.r.height / 2;
            if (Math.hypot(ox - cx, oy - cy) < min) conflict = true;
          } else {
            // distance from the circle centre to the other target's rectangle
            const dx = Math.max(o.r.left - cx, 0, cx - o.r.right);
            const dy = Math.max(o.r.top - cy, 0, cy - o.r.bottom);
            if (Math.hypot(dx, dy) < rad) conflict = true;
          }
          if (conflict) break;
        }
        if (conflict && out.small.length < 25) out.small.push({ selector: H.sel(t.el), snippet: H.snip(t.el), size: `${Math.round(t.r.width)}×${Math.round(t.r.height)}`, name: H.name(t.el).slice(0, 40) });
      }

      // href="#" / javascript:
      for (const a of document.querySelectorAll("a[href]")) {
        const h = (a.getAttribute("href") ?? "").trim();
        if (h === "#" || /^javascript:/i.test(h)) out.badHref.push({ selector: H.sel(a), snippet: H.snip(a), href: h.slice(0, 40) });
      }

      // duplicate ids
      const ids = new Map();
      for (const el of document.querySelectorAll("[id]")) {
        if (!el.id) continue;
        ids.set(el.id, (ids.get(el.id) ?? 0) + 1);
      }
      for (const [id, n] of ids) if (n > 1) out.dupIds.push({ id, n, selector: H.sel(document.getElementById(id)) });
      return out;
    }, MIN);

    for (const n of r.noName) add({ severity: "error", rule: "no-accessible-name", message: "link/button has no accessible name", selector: n.selector, snippet: n.snippet });
    for (const s of r.small) {
      add({ severity: "warn", rule: "target-size", message: `target ${s.size}px < 24×24 and too close to another target${s.name ? ` ("${s.name}")` : ""}`, selector: s.selector, snippet: s.snippet });
    }
    for (const b of r.badHref) add({ severity: "warn", rule: "bad-href", message: `link with href="${b.href}"`, selector: b.selector, snippet: b.snippet });
    for (const d of r.dupIds) add({ severity: "error", rule: "duplicate-id", message: `id="${d.id}" used ${d.n} times`, selector: d.selector, key: `links|dup-id|${d.id}` });
  },
};

export default check;
