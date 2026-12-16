/**
 * Check 5: images. Missing alt (error), broken (error), oversized for the rendered box (> 2.5x wasted pixels, warn),
 * no width/height or aspect box (layout-shift risk, info).
 */
const WASTE = 2.5;

const check = {
  name: "images",
  scope: "view",
  async run(ctx) {
    const { page, add } = ctx;
    const r = await page.evaluate(async (waste) => {
      const H = window.__pc;
      const imgs = Array.from(document.images);
      const out = { noAlt: [], broken: [], oversized: [], noBox: [] };
      // real pixel size of the chosen candidate (naturalWidth is density-corrected for srcset w-descriptors)
      const realSize = (src) =>
        new Promise((resolve) => {
          const im = new Image();
          const done = () => resolve({ w: im.naturalWidth, h: im.naturalHeight });
          im.onload = done;
          im.onerror = () => resolve({ w: 0, h: 0 });
          setTimeout(done, 5000);
          im.src = src;
        });
      const sized = [];
      for (const img of imgs) {
        const vis = H.visible(img);
        if (!img.hasAttribute("alt")) out.noAlt.push({ selector: H.sel(img), snippet: H.snip(img), src: img.currentSrc || img.getAttribute("src") || "" });
        if (img.complete && img.naturalWidth === 0 && (img.currentSrc || img.getAttribute("src"))) {
          out.broken.push({ selector: H.sel(img), snippet: H.snip(img), src: img.currentSrc || img.getAttribute("src") });
          continue;
        }
        if (!vis || !img.complete || !img.currentSrc) continue;
        const rc = img.getBoundingClientRect();
        if (rc.width < 32 || rc.height < 32) continue;
        if (/\.svg(\?|$)|^data:image\/svg/i.test(img.currentSrc)) continue;
        sized.push({ img, rc });
        const s = getComputedStyle(img);
        const absolute = s.position === "absolute" || s.position === "fixed";
        const attrs = img.hasAttribute("width") && img.hasAttribute("height");
        const aspect = s.aspectRatio && s.aspectRatio !== "auto";
        const parentAspect = img.parentElement && getComputedStyle(img.parentElement).aspectRatio !== "auto";
        if (!attrs && !aspect && !absolute && !parentAspect && out.noBox.length < 20) out.noBox.push({ selector: H.sel(img), snippet: H.snip(img) });
      }
      const picked = sized.slice(0, 60);
      const nats = await Promise.all(picked.map(({ img }) => realSize(img.currentSrc)));
      for (const [i, { img, rc }] of picked.entries()) {
        const nat = nats[i];
        if (!nat.w || !nat.h) continue;
        const fit = getComputedStyle(img).objectFit;
        const sx = rc.width / nat.w;
        const sy = rc.height / nat.h;
        const scale = fit === "cover" ? Math.max(sx, sy) : fit === "contain" || fit === "scale-down" ? Math.min(sx, sy) : Math.sqrt(sx * sy);
        const ratio = 1 / (scale * scale);
        if (ratio > waste) {
          out.oversized.push({ selector: H.sel(img), snippet: H.snip(img), src: img.currentSrc, natural: `${nat.w}×${nat.h}`, box: `${Math.round(rc.width)}×${Math.round(rc.height)}`, ratio: Math.round(ratio * 10) / 10 });
        }
      }
      return out;
    }, WASTE);
    for (const i of r.noAlt) add({ severity: "error", rule: "img-alt", message: `img without alt attribute: ${i.src.slice(0, 120)}`, selector: i.selector, snippet: i.snippet });
    for (const i of r.broken) add({ severity: "error", rule: "img-broken", message: `broken image: ${String(i.src).slice(0, 140)}`, selector: i.selector, snippet: i.snippet, key: `images|broken|${i.src}` });
    for (const i of r.oversized) {
      add({
        severity: "warn",
        rule: "img-oversized",
        message: `${i.ratio}x wasted pixels: ${i.natural} image in a ${i.box} box — ${i.src.slice(0, 120)}`,
        selector: i.selector,
        snippet: i.snippet,
        key: `images|oversized|${i.selector}`,
      });
    }
    if (r.noBox.length) {
      add({
        severity: "info",
        rule: "img-no-dimensions",
        message: `${r.noBox.length} image(s) without width/height or an aspect-ratio box (layout-shift risk): ${r.noBox.slice(0, 3).map((i) => i.selector).join(" | ")}`,
        selector: r.noBox[0].selector,
        snippet: r.noBox[0].snippet,
        key: `images|nobox|${r.noBox[0].selector}`,
      });
    }
  },
};

export default check;
