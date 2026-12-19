/**
 * Check 4: headings. Exactly one h1 (error), no level skips in document order (warn), no empty headings (error).
 * Headings hidden from assistive tech (aria-hidden, inert, display:none) are ignored; sr-only headings count.
 */
const check = {
  name: "headings",
  scope: "view",
  async run(ctx) {
    const { page, add } = ctx;
    const hs = await page.evaluate(() => {
      const H = window.__pc;
      return Array.from(document.querySelectorAll('h1, h2, h3, h4, h5, h6, [role="heading"]'))
        .filter((el) => !H.hiddenFromAT(el) && getComputedStyle(el).display !== "none" && el.getClientRects().length > 0)
        .map((el) => ({
          // the accessibility tree level: aria-level wins on h1–h6 too (<h3 aria-level="2"> is announced as level 2)
          level: Number(el.getAttribute("aria-level")) || (el.getAttribute("role") === "heading" ? 2 : Number(el.localName[1])),
          name: H.name(el),
          selector: H.sel(el),
          snippet: H.snip(el),
        }));
    });
    const h1 = hs.filter((h) => h.level === 1);
    if (h1.length !== 1) {
      add({
        severity: "error",
        rule: "one-h1",
        message: `${h1.length} h1 elements (expected exactly 1)${h1.length ? `: ${h1.map((h) => `"${h.name.slice(0, 40)}"`).join(", ")}` : ""}`,
        selector: h1.map((h) => h.selector).join(" | ") || undefined,
        key: `headings|one-h1|${h1.length}`,
      });
    }
    let prev = 1; // a page may legitimately start with an h2 (e.g. in the header) before its h1
    for (const h of hs) {
      if (h.level > prev + 1) {
        add({ severity: "warn", rule: "heading-skip", message: `h${prev} → h${h.level} skips a level: "${h.name.slice(0, 60)}"`, selector: h.selector, snippet: h.snippet });
      }
      prev = h.level;
      if (!h.name) add({ severity: "error", rule: "empty-heading", message: `empty h${h.level}`, selector: h.selector, snippet: h.snippet });
    }
  },
};

export default check;
