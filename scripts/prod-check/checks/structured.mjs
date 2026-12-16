/**
 * Check 8: JSON-LD. Every block parses (error); home has an Organization / LocalBusiness / Store-like node (warn);
 * product pages have a Product with name, image, offers.price (or lowPrice), priceCurrency, availability (error);
 * inner pages have a BreadcrumbList (info).
 */
const BUSINESS = /(Organization|Business|Store|Shop|Restaurant|Bakery|Service|Agency|Agent|Gym|Club|Clinic|Physician|Dentist|Pharmacy|Attorney|Establishment|Hotel|School|Center)$/;

/** Flattens @graph arrays and nested arrays into a list of nodes. */
function nodes(json) {
  const out = [];
  const visit = (v) => {
    if (Array.isArray(v)) v.forEach(visit);
    else if (v && typeof v === "object") {
      out.push(v);
      if (v["@graph"]) visit(v["@graph"]);
    }
  };
  visit(json);
  return out;
}
const types = (n) => (Array.isArray(n["@type"]) ? n["@type"] : [n["@type"]]).filter(Boolean).map(String);

const check = {
  name: "structured",
  scope: "pageLang",
  async run(ctx) {
    const { page, add, kind } = ctx;
    const blocks = await page.evaluate(() => Array.from(document.querySelectorAll('script[type="application/ld+json"]')).map((s) => s.textContent ?? ""));
    const all = [];
    blocks.forEach((src, i) => {
      try {
        all.push(...nodes(JSON.parse(src)));
      } catch (e) {
        add({ severity: "error", rule: "ld-json-parse", message: `JSON-LD block #${i + 1} does not parse: ${String(e.message).slice(0, 120)}`, snippet: src.slice(0, 200) });
      }
    });
    const has = (re) => all.some((n) => types(n).some((t) => re.test(t)));

    if (kind === "home" && !has(BUSINESS)) add({ severity: "warn", rule: "ld-organization", message: `home has no Organization/LocalBusiness/Store JSON-LD (types: ${[...new Set(all.flatMap(types))].join(", ") || "none"})` });

    if (kind === "product") {
      const product = all.find((n) => types(n).some((t) => /^Product(Group)?$/.test(t)));
      if (!product) add({ severity: "error", rule: "ld-product", message: "product page has no Product JSON-LD" });
      else {
        const offers = [product.offers].flat().filter(Boolean);
        const flat = offers.flatMap((o) => [o, ...[o.offers].flat().filter(Boolean)]);
        const missing = [];
        if (!product.name) missing.push("name");
        if (!product.image || (Array.isArray(product.image) && !product.image.length)) missing.push("image");
        if (!offers.length) missing.push("offers");
        else {
          if (!flat.some((o) => o.price != null || o.lowPrice != null)) missing.push("offers.price");
          if (!flat.some((o) => o.priceCurrency)) missing.push("offers.priceCurrency");
          if (!flat.some((o) => o.availability)) missing.push("offers.availability");
        }
        if (missing.length) add({ severity: "error", rule: "ld-product-fields", message: `Product JSON-LD is missing ${missing.join(", ")}` });
      }
    }

    if (!["home", "notfound", "cart", "checkout", "order"].includes(kind) && !has(/^BreadcrumbList$/)) add({ severity: "info", rule: "ld-breadcrumb", message: "inner page has no BreadcrumbList JSON-LD" });
  },
};

export default check;
