/**
 * Check 3: layout. Horizontal overflow (error, with the widest offenders), text clipped by overflow:hidden/clip
 * containers (warn) and partially overlapping links/buttons (warn).
 */
const check = {
  name: "layout",
  scope: "view",
  async run(ctx) {
    const { page, add } = ctx;
    const r = await page.evaluate(() => {
      const H = window.__pc;
      const se = document.scrollingElement ?? document.documentElement;
      const vw = se.clientWidth;
      const out = { scrollWidth: se.scrollWidth, clientWidth: vw, offenders: [], masked: [], clipped: [], overlaps: [] };

      const all = Array.from(document.body.querySelectorAll("*"));
      const cs = (el) => getComputedStyle(el);
      const clips = (s) => /(hidden|clip|auto|scroll)/.test(s.overflowX);
      const inFixedOrClipped = (el) => {
        for (let a = el; a && a !== document.body && a !== document.documentElement; a = a.parentElement) {
          const s = cs(a);
          if (s.position === "fixed") return true;
          if (a !== el && clips(s)) return true;
        }
        return false;
      };

      // --- horizontal overflow (document scrolls sideways) or overflow masked by overflow-x on html/body
      const rootClips = [document.documentElement, document.body].some((e) => /(hidden|clip)/.test(cs(e).overflowX));
      const sticking = [];
      for (const el of all) {
        if (!H.visible(el)) continue;
        const rc = el.getBoundingClientRect();
        const over = Math.max(rc.right - vw, -rc.left);
        if (over <= 1) continue;
        if (inFixedOrClipped(el)) continue;
        sticking.push({ el, over: Math.round(over) });
      }
      // keep only the outermost offenders (an offender whose parent also sticks out adds nothing new)
      const set = new Set(sticking.map((s) => s.el));
      const outer = sticking.filter((s) => !set.has(s.el.parentElement)).sort((a, b) => b.over - a.over).slice(0, 5);
      const list = outer.map((s) => ({ selector: H.sel(s.el), snippet: H.snip(s.el), over: s.over }));
      if (se.scrollWidth > vw + 1) out.offenders = list;
      else if (rootClips) out.masked = list;

      // --- text clipped by an overflow hidden/clip container (partially visible glyph boxes only;
      //     fully hidden text is carousel / off-canvas content, ellipsis and line-clamp are intended)
      for (const el of all) {
        const s = cs(el);
        if (!/(hidden|clip)/.test(s.overflowX + s.overflowY)) continue;
        if (!H.visible(el)) continue;
        if (el.scrollHeight <= el.clientHeight + 2 && el.scrollWidth <= el.clientWidth + 2) continue;
        const box = el.getBoundingClientRect();
        if (box.width <= 2 || box.height <= 2) continue; // sr-only
        if (s.textOverflow === "ellipsis" || (s.webkitLineClamp && s.webkitLineClamp !== "none")) continue;
        if (el.getAnimations({ subtree: true }).some((a) => a.playState === "running")) continue; // marquees
        const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
        let n;
        let hit = null;
        let checked = 0;
        while ((n = walker.nextNode()) && checked < 200 && !hit) {
          if (!n.textContent.trim()) continue;
          const pe = n.parentElement;
          if (!pe || !H.visible(pe)) continue;
          const ps = cs(pe);
          if (ps.textOverflow === "ellipsis" || (ps.webkitLineClamp && ps.webkitLineClamp !== "none")) continue;
          if (pe !== el && pe.closest("[style*='line-clamp'], .line-clamp-1, .line-clamp-2, .line-clamp-3, .truncate")) continue;
          checked++;
          const range = document.createRange();
          range.selectNodeContents(n);
          for (const tr of range.getClientRects()) {
            if (tr.width < 1 || tr.height < 1) continue;
            const ix = Math.min(tr.right, box.right) - Math.max(tr.left, box.left);
            const iy = Math.min(tr.bottom, box.bottom) - Math.max(tr.top, box.top);
            if (ix <= 0 || iy <= 0) continue; // entirely outside: scrolled-away content
            const cutX = tr.left < box.left - 2 || tr.right > box.right + 2;
            const cutY = tr.top < box.top - 2 || tr.bottom > box.bottom + 2;
            if (cutX || cutY) {
              hit = { text: n.textContent.trim().slice(0, 60), axis: cutX && cutY ? "x+y" : cutX ? "x" : "y", by: Math.round(Math.max(box.left - tr.left, tr.right - box.right, box.top - tr.top, tr.bottom - box.bottom)) };
              break;
            }
          }
        }
        if (hit && out.clipped.length < 15) out.clipped.push({ selector: H.sel(el), snippet: H.snip(el), ...hit });
      }

      // --- partially overlapping interactive elements (one fully inside another = overlay control, allowed)
      const targets = Array.from(document.querySelectorAll('a[href], button, [role="button"], input:not([type="hidden"]), select, textarea, summary'))
        .filter((el) => H.visible(el) && !H.hiddenFromAT(el))
        .map((el) => ({ el, r: el.getBoundingClientRect(), fixed: !!(function fixedUp(n) {
          for (let a = n; a && a !== document.body; a = a.parentElement) if (getComputedStyle(a).position === "fixed") return true;
          return false;
        })(el) }))
        .filter((t) => t.r.width >= 2 && t.r.height >= 2);
      // measured at scrollY 0 (after scrollThrough), so viewport rects of fixed and in-flow elements are comparable
      for (let i = 0; i < targets.length && out.overlaps.length < 10; i++) {
        for (let j = i + 1; j < targets.length && out.overlaps.length < 10; j++) {
          const a = targets[i];
          const b = targets[j];
          if (a.el.contains(b.el) || b.el.contains(a.el)) continue;
          const ra = a.r;
          const rb = b.r;
          const ix = Math.min(ra.right, rb.right) - Math.max(ra.left, rb.left);
          const iy = Math.min(ra.bottom, rb.bottom) - Math.max(ra.top, rb.top);
          if (ix <= 4 || iy <= 4) continue;
          // an inline link that wraps onto a second line has a bounding box spanning both lines, which "overlaps" the
          // neighbouring links of the paragraph; only its line fragments (client rects) are real targets
          const frags = (el) => Array.from(el.getClientRects()).filter((q) => q.width >= 2 && q.height >= 2);
          const fa = frags(a.el);
          const fb = frags(b.el);
          if (
            (fa.length > 1 || fb.length > 1) &&
            !fa.some((p) => fb.some((q) => Math.min(p.right, q.right) - Math.max(p.left, q.left) > 4 && Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top) > 4))
          )
            continue;
          const inside = (p, q) => p.left >= q.left - 1 && p.right <= q.right + 1 && p.top >= q.top - 1 && p.bottom <= q.bottom + 1;
          if (inside(ra, rb) || inside(rb, ra)) continue;
          // a floating (fixed) control over a large in-flow link (e.g. a WhatsApp button over a card) only matters
          // when it hides most of that element or its centre
          if (a.fixed !== b.fixed) {
            const other = a.fixed ? b : a;
            const area = other.r.width * other.r.height;
            const ocx = other.r.left + other.r.width / 2;
            const ocy = other.r.top + other.r.height / 2;
            const fx = a.fixed ? a.r : b.r;
            const centreHidden = ocx >= fx.left && ocx <= fx.right && ocy >= fx.top && ocy <= fx.bottom;
            if (!centreHidden && (ix * iy) / area < 0.5) continue;
          }
          // clipped by an overflow container (e.g. carousel track) at the overlap point? then it is not a real overlap
          const cx = (Math.max(a.r.left, b.r.left) + Math.min(a.r.right, b.r.right)) / 2;
          const cy = (Math.max(a.r.top, b.r.top) + Math.min(a.r.bottom, b.r.bottom)) / 2;
          if (cy >= 0 && cy <= innerHeight && cx >= 0 && cx <= innerWidth) {
            const top = document.elementFromPoint(cx, cy);
            if (top && !a.el.contains(top) && !b.el.contains(top)) continue;
          }
          out.overlaps.push({ a: H.sel(a.el), b: H.sel(b.el), snippet: `${H.snip(a.el, 90)} ⟷ ${H.snip(b.el, 90)}`, ix: Math.round(ix), iy: Math.round(iy) });
        }
      }
      return out;
    });

    if (r.offenders.length || r.scrollWidth > r.clientWidth + 1) {
      const top = r.offenders[0];
      add({
        severity: "error",
        rule: "horizontal-overflow",
        message: `page scrolls sideways: scrollWidth ${r.scrollWidth} > clientWidth ${r.clientWidth}${r.offenders.length ? `; widest: ${r.offenders.map((o) => `${o.selector} (+${o.over}px)`).join(", ")}` : ""}`,
        selector: top?.selector,
        snippet: top?.snippet,
        key: `layout|overflow|${top?.selector ?? ""}`,
        data: r.offenders,
      });
    }
    for (const m of r.masked) {
      add({ severity: "info", rule: "overflow-masked", message: `element sticks out ${m.over}px past the viewport (hidden by overflow-x on html/body)`, selector: m.selector, snippet: m.snippet });
    }
    for (const c of r.clipped) {
      add({ severity: "warn", rule: "text-clipped", message: `text clipped on ${c.axis} by ${c.by}px: "${c.text}"`, selector: c.selector, snippet: c.snippet, key: `layout|clipped|${c.selector}` });
    }
    for (const o of r.overlaps) {
      add({ severity: "warn", rule: "overlap", message: `interactive elements overlap ${o.ix}×${o.iy}px: ${o.a} ⟷ ${o.b}`, selector: o.a, snippet: o.snippet, key: `layout|overlap|${o.a}|${o.b}` });
    }
  },
};

export default check;
