/**
 * Check 11: untranslated text on UR pages. Visible text nodes written only in Latin script that still contain a
 * Latin word of 3+ letters after removing brand tokens (tenant name), currency (Rs/PKR), numbers, e-mails, URLs,
 * host names, SKU-like tokens and well-known product/service brand names. Elements marked lang="en…" or translate="no" are
 * intentional and skipped.
 */
const ALLOW = [
  "whatsapp", "facebook", "instagram", "tiktok", "youtube", "google", "maps", "twitter", "linkedin", "pinterest", "snapchat",
  "jazzcash", "easypaisa", "daraz", "visa", "mastercard", "unionpay", "paypal", "stripe", "baxoq", "pkr", "cod", "sku", "faq",
  "gmail", "iphone", "android", "ios", "usb", "led", "lcd", "wifi", "html", "pdf", "gps", "atm", "ntn", "fbr", "secp", "nadra",
];

const check = {
  name: "untranslated",
  scope: "view",
  async run(ctx) {
    const { page, add, lang, brand } = ctx;
    if (lang !== "ur") return;
    const brandTokens = String(brand ?? "")
      .toLowerCase()
      .split(/[^a-z]+/)
      .filter((w) => w.length >= 3);
    const texts = await page.evaluate(
      ({ allow }) => {
        const H = window.__pc;
        const skipTags = new Set(["SCRIPT", "STYLE", "NOSCRIPT", "CODE", "PRE", "KBD", "SAMP", "TEXTAREA", "OPTION", "TEMPLATE", "SVG", "TITLE"]);
        const arabic = /[؀-ۿݐ-ݿﭐ-﷿ﹰ-﻿]/;
        const out = new Map();
        const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        let n;
        const visCache = new Map();
        while ((n = walker.nextNode())) {
          const raw = n.textContent.replace(/\s+/g, " ").trim();
          if (raw.length < 3 || arabic.test(raw) || !/[A-Za-z]{3}/.test(raw)) continue;
          const pe = n.parentElement;
          if (!pe || skipTags.has(pe.tagName.toUpperCase())) continue;
          if (pe.closest('[translate="no"], [data-no-translate], code, pre')) continue;
          const langEl = pe.closest("[lang]");
          if (langEl && /^en/i.test(langEl.getAttribute("lang") ?? "")) continue;
          let vis = visCache.get(pe);
          if (vis === undefined) {
            vis = H.visible(pe);
            visCache.set(pe, vis);
          }
          if (!vis) continue;
          const cleaned = raw
            .replace(/https?:\/\/\S+|www\.\S+/gi, " ")
            .replace(/\S+@\S+\.\S+/g, " ")
            // bare host names ("damascusforge.pk", "demo-blades-01.localhost", e.g. a store's domain in legal text)
            // are URLs too and stay Latin on Urdu pages
            .replace(/\b(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+(?:[a-z]{2,24}|localhost)\b/gi, " ")
            .replace(/\b[\w-]*\d[\w-]*\b/g, " ") // numbers, SKUs, sizes like 8in, 1095
            .replace(/\b(Rs|PKR)\.?/gi, " ");
          const words = (cleaned.match(/[A-Za-z][A-Za-z'’]{2,}/g) ?? []).filter((w) => !allow.includes(w.toLowerCase().replace(/['’]s$/, "")));
          if (!words.length) continue;
          if (!out.has(raw)) out.set(raw, { text: raw.slice(0, 100), words, selector: H.sel(pe), snippet: H.snip(pe) });
          if (out.size >= 60) break;
        }
        return Array.from(out.values());
      },
      { allow: ALLOW },
    );
    let n = 0;
    for (const t of texts) {
      const left = t.words.filter((w) => !brandTokens.includes(w.toLowerCase()));
      if (!left.length) continue;
      if (++n > 40) break;
      add({ severity: "warn", rule: "untranslated", message: `Latin text on an Urdu page: "${t.text}"`, selector: t.selector, snippet: t.snippet, key: `untranslated|${t.text}` });
    }
  },
};

export default check;
