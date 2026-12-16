/**
 * Check 9: fonts. After document.fonts.ready: on UR pages a Noto Nastaliq Urdu face must be loaded (error);
 * on every page the primary declared web-font family of the h1 and of body text must have a loaded face (warn).
 * next/font renames families (e.g. "Noto Nastaliq Urdu" -> "__Noto_Nastaliq_Urdu_abc"), so faces are matched by
 * the normalized family name, and document.fonts.check() is evaluated with the real registered family name.
 */
const check = {
  name: "fonts",
  scope: "pageLang",
  async run(ctx) {
    const { page, add, lang } = ctx;
    const r = await page.evaluate(async () => {
      await Promise.race([document.fonts.ready, new Promise((res) => setTimeout(res, 8000))]);
      const norm = (f) => f.replace(/^['"]|['"]$/g, "").trim();
      const key = (f) => norm(f).toLowerCase().replace(/^__/, "").replace(/_[0-9a-f]{5,}$/i, "").replace(/[\s_-]+/g, " ").trim();
      const faces = Array.from(document.fonts).map((f) => ({ family: norm(f.family), key: key(f.family), status: f.status, weight: f.weight }));
      const nastaliq = faces.filter((f) => /nastaliq/i.test(f.key) && !/fallback/i.test(f.key));
      const nastaliqFamily = nastaliq.find((f) => f.status === "loaded")?.family ?? nastaliq[0]?.family ?? "Noto Nastaliq Urdu";
      let check = false;
      try {
        check = document.fonts.check(`16px "${nastaliqFamily}"`, "اردو");
      } catch {
        check = false;
      }
      const declared = new Set(faces.map((f) => f.key));
      const primary = (el) => {
        if (!el) return null;
        const stack = getComputedStyle(el).fontFamily.split(",").map(norm);
        const first = stack.find((f) => declared.has(key(f)));
        if (!first) return { stack: stack.join(", "), family: null };
        const loaded = faces.some((f) => f.key === key(first) && f.status === "loaded");
        return { stack: stack.slice(0, 3).join(", "), family: first, loaded };
      };
      const bodyText = Array.from(document.querySelectorAll("main p, main li, p")).find((p) => p.textContent.trim().length > 20 && p.getClientRects().length) ?? document.body;
      return {
        nastaliq: nastaliq.map((f) => `${f.family} ${f.weight} ${f.status}`),
        nastaliqLoaded: nastaliq.some((f) => f.status === "loaded"),
        check,
        nastaliqFamily,
        h1: primary(document.querySelector("h1")),
        body: primary(bodyText),
      };
    });
    if (lang === "ur") {
      if (!r.nastaliqLoaded || !r.check) {
        add({
          severity: "error",
          rule: "urdu-font",
          message: `Noto Nastaliq Urdu not loaded (faces: ${r.nastaliq.join("; ") || "none declared"}; fonts.check("${r.nastaliqFamily}") = ${r.check})`,
          key: "fonts|urdu-font",
        });
      }
    }
    for (const [label, p] of [
      ["h1", r.h1],
      ["body text", r.body],
    ]) {
      if (p && p.family && !p.loaded) add({ severity: "warn", rule: "font-not-loaded", message: `${label} font "${p.family}" is declared but never loaded (stack: ${p.stack})`, key: `fonts|not-loaded|${label}|${p.family}` });
    }
  },
};

export default check;
