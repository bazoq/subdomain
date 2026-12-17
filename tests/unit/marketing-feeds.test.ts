import { describe, expect, it } from "vitest";
import {
  adGroupOf,
  buildFeedItems,
  csvField,
  feedText,
  googleCategoryOf,
  googleFeedXml,
  metaFeedCsv,
  META_COLUMNS,
  parseGroups,
  productFeedItems,
  xmlEscape,
  type FeedProduct,
} from "@/modules/marketing/feeds/build";

const ctx = { origin: "https://forge.example.pk", storeName: "Damascus Forge", now: new Date("2026-12-16T10:00:00Z") };

function product(over: Partial<FeedProduct> = {}): FeedProduct {
  return {
    id: "p1",
    slug: "chef-knife-8",
    name: "Damascus Chef Knife 8\"",
    description: "**Hand forged** 67-layer <b>Damascus</b> steel.\n\nWalnut handle.",
    price: 9500,
    comparePrice: null,
    sku: "DF-CK8",
    stock: 4,
    trackStock: true,
    madeToOrder: false,
    leadTimeDays: null,
    images: ["/media/t/p1-a.webp", "https://cdn.example.com/p1-b.webp", "javascript:alert(1)", "/media/t/p1-a.webp"],
    brand: null,
    categoryPath: ["Kitchen Knives", "Chef Knives"],
    categorySlugs: ["kitchen-knives", "chef-knives"],
    variants: [],
    ...over,
  };
}

/** Minimal well-formedness check: balanced tags, only the five XML entities, no raw `<`/`&` in text. */
function assertWellFormedXml(xml: string) {
  const body = xml.replace(/^<\?xml[^>]*\?>\s*/, "");
  const stack: string[] = [];
  const re = /<(\/?)([A-Za-z_][\w:.-]*)([^>]*)>|([^<]+)/g;
  let m: RegExpExecArray | null;
  let consumed = 0;
  while ((m = re.exec(body))) {
    consumed += m[0].length;
    if (m[4] !== undefined) {
      expect(m[4]).not.toMatch(/&(?!(?:amp|lt|gt|quot|apos);)/);
      continue;
    }
    const [, close, name, rest] = m;
    if (close) expect(stack.pop()).toBe(name);
    else if (!rest.trim().endsWith("/")) stack.push(name);
  }
  expect(consumed).toBe(body.length); // no stray "<"
  expect(stack).toEqual([]);
}

describe("feedText", () => {
  it("strips markdown / HTML / control characters and trims at a word", () => {
    expect(feedText("**Bold** <i>x</i> [link](https://a.b) ![img](x.png)\u0007", 100)).toBe("Bold x link");
    expect(feedText("# Title\n> quote\n- item one\n1. step\nsnake_case 5 > 3", 200)).toBe("Title\nquote\nitem one\nstep\nsnake_case 5 > 3");
    const long = feedText("word ".repeat(100), 30);
    expect(long.length).toBeLessThanOrEqual(30);
    expect(long.endsWith("…")).toBe(true);
  });
});

describe("classification", () => {
  const cls = (categoryPath: string[], name = "Item") => {
    const p = { categoryPath, categorySlugs: [], name };
    return [adGroupOf(p), googleCategoryOf(p)];
  };
  it("maps knife and sword categories to ad groups and Google taxonomy ids", () => {
    expect(cls(["Kitchen Knives"], "Chef Knife")).toEqual(["kitchen", "665"]);
    expect(cls(["Kitchen"], "Wooden Knife Block")).toEqual(["accessory", "5157"]);
    expect(cls(["Accessories"], "Whetstone 1000/6000")).toEqual(["accessory", "1644"]);
    expect(cls(["Kitchen"], "Chef knife sharpener")).toEqual(["accessory", "752"]);
    expect(cls(["Accessories"], "Leather Sheath")).toEqual(["accessory", "4031"]);
    expect(cls(["Accessories"], "Sword Display Stand")).toEqual(["accessory", "1340"]);
    expect(cls(["Swords"], "Damascus Katana")).toEqual(["sword", "221"]);
    expect(cls(["Collectibles"], "Kukri")).toEqual(["dagger", "5311"]);
    expect(cls(["Knives"], "Tactical Dagger")).toEqual(["dagger", "5311"]);
    expect(cls(["Outdoor"], "Hunting Knife")).toEqual(["outdoor", "3495"]);
    expect(cls(["Outdoor"], "Camp Axe")).toEqual(["outdoor", "1171"]);
    expect(cls(["Pocket Knives"], "Folding Knife")).toEqual(["folding", "4095"]);
    expect(cls(["Gifts"], "Engraving")).toEqual(["other", null]);
  });
  it("does not match words inside other words", () => {
    expect(adGroupOf({ categoryPath: ["Swordfish art"], categorySlugs: [], name: "Print" })).toBe("other");
    expect(adGroupOf({ categoryPath: ["Swords"], categorySlugs: [], name: "Oil-quenched hand-polished Katana" })).toBe("sword");
    expect(adGroupOf({ categoryPath: ["Swords"], categorySlugs: [], name: "Display Katana" })).toBe("sword");
  });
  it("classifies by what the product is, not what comes with it", () => {
    expect(adGroupOf({ categoryPath: ["Swords"], categorySlugs: [], name: "Viking Sword with Leather Scabbard & Stand" })).toBe("sword");
    expect(adGroupOf({ categoryPath: ["Kitchen"], categorySlugs: [], name: "Chef Knife, Walnut (with sheath)" })).toBe("kitchen");
    expect(adGroupOf({ categoryPath: ["Swords"], categorySlugs: [], name: "Leather Scabbard for Katana" })).toBe("accessory");
    expect(adGroupOf({ categoryPath: ["Hunting Knives"], categorySlugs: ["hunting-knives"], name: "Bowie" })).toBe("outdoor");
    expect(adGroupOf({ categoryPath: ["Paintings"], categorySlugs: [], name: "Landscape" })).toBe("other");
  });
});

describe("productFeedItems", () => {
  it("builds a simple in-stock item with absolute, de-duplicated, safe image URLs", () => {
    const [i] = productFeedItems(product(), ctx);
    expect(i).toMatchObject({
      id: "p1",
      itemGroupId: null,
      link: "https://forge.example.pk/shop/chef-knife-8",
      imageLink: "https://forge.example.pk/media/t/p1-a.webp",
      additionalImageLinks: ["https://cdn.example.com/p1-b.webp"],
      availability: "in stock",
      availabilityDate: null,
      price: "9500 PKR",
      salePrice: null,
      brand: "Damascus Forge",
      productType: "Kitchen Knives > Chef Knives",
      googleProductCategory: "665",
      adGroup: "kitchen",
      mpn: "DF-CK8",
    });
    expect(i.description).toBe("Hand forged 67-layer Damascus steel.\nWalnut handle.");
  });

  it("uses the compare-at price as price and the selling price as sale_price", () => {
    const [i] = productFeedItems(product({ comparePrice: 12000 }), ctx);
    expect([i.price, i.salePrice]).toEqual(["12000 PKR", "9500 PKR"]);
    const [same] = productFeedItems(product({ comparePrice: 9500 }), ctx);
    expect(same.salePrice).toBeNull();
  });

  it("availability: stock, untracked stock and made-to-order (preorder + availability_date)", () => {
    expect(productFeedItems(product({ stock: 0 }), ctx)[0].availability).toBe("out of stock");
    expect(productFeedItems(product({ stock: 0, trackStock: false }), ctx)[0].availability).toBe("in stock");
    const [mto] = productFeedItems(product({ stock: 0, madeToOrder: true, leadTimeDays: 10 }), ctx);
    expect(mto.availability).toBe("preorder");
    expect(mto.availabilityDate).toBe("2026-12-26T10:00Z");
    expect(productFeedItems(product({ madeToOrder: true }), ctx)[0].availabilityDate).toBe("2026-12-30T10:00Z"); // default 14 days
  });

  it("one item per variant with item_group_id, variant price / stock / image / options", () => {
    const items = productFeedItems(
      product({
        brand: "Wazir Steel",
        comparePrice: 12000,
        variants: [
          { id: "v1", name: "Walnut", options: { Color: "Brown", Size: "8 in" }, price: null, sku: "V1", stock: 0, imageUrl: "/media/t/v1.webp" },
          { id: "v2", name: "Ebony", options: { Handle: "Ebony" }, price: 11000, sku: null, stock: 2, imageUrl: null },
        ],
      }),
      ctx,
    );
    expect(items).toHaveLength(2);
    expect(items[0]).toMatchObject({
      id: "v1",
      itemGroupId: "p1",
      title: "Damascus Chef Knife 8\" – Walnut",
      availability: "out of stock",
      price: "12000 PKR",
      salePrice: "9500 PKR",
      imageLink: "https://forge.example.pk/media/t/v1.webp",
      color: "Brown",
      size: "8 in",
      brand: "Wazir Steel",
      mpn: "V1",
      link: "https://forge.example.pk/shop/chef-knife-8",
    });
    expect(items[0].additionalImageLinks[0]).toBe("https://forge.example.pk/media/t/p1-a.webp");
    // a variant price of its own has no compare-at price
    expect(items[1]).toMatchObject({ id: "v2", availability: "in stock", price: "11000 PKR", salePrice: null, material: "Ebony", mpn: "DF-CK8" });
  });
});

describe("buildFeedItems", () => {
  it("drops items without an image and filters by ad group", () => {
    const products = [product(), product({ id: "p2", slug: "katana", name: "Katana", categoryPath: ["Swords"], categorySlugs: ["swords"] }), product({ id: "p3", images: [] })];
    expect(buildFeedItems(products, ctx).map((i) => i.id)).toEqual(["p1", "p2"]);
    expect(buildFeedItems(products, ctx, { groups: ["kitchen", "accessory"] }).map((i) => i.id)).toEqual(["p1"]);
  });
  it("parseGroups keeps known groups only", () => {
    expect(parseGroups("kitchen, accessory,evil")).toEqual(["kitchen", "accessory"]);
    expect(parseGroups(null)).toEqual([]);
  });
});

describe("googleFeedXml (Google Merchant Center / TikTok)", () => {
  it("is well-formed RSS 2.0 with the g: namespace and the required fields", () => {
    const items = buildFeedItems([product({ name: "Knife & Fork \"set\" <b>x</b>", comparePrice: 12000, madeToOrder: true })], ctx);
    const xml = googleFeedXml(items, { title: "Damascus & Co", link: `${ctx.origin}/shop`, description: "x" });
    assertWellFormedXml(xml);
    expect(xml).toContain('<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">');
    expect(xml).toContain("<title>Knife &amp; Fork &quot;set&quot; x</title>");
    for (const f of [
      "<g:id>p1</g:id>",
      "<g:availability>preorder</g:availability>",
      "<g:availability_date>2026-12-30T10:00Z</g:availability_date>",
      "<g:price>12000 PKR</g:price>",
      "<g:sale_price>9500 PKR</g:sale_price>",
      "<g:condition>new</g:condition>",
      "<g:identifier_exists>no</g:identifier_exists>",
      "<g:brand>Damascus Forge</g:brand>",
      "<g:google_product_category>665</g:google_product_category>",
      "<g:product_type>Kitchen Knives &gt; Chef Knives</g:product_type>",
      "<g:custom_label_0>kitchen</g:custom_label_0>",
      "<g:additional_image_link>https://cdn.example.com/p1-b.webp</g:additional_image_link>",
    ])
      expect(xml).toContain(f);
    expect(xml).not.toContain("javascript:");
  });
  it("uses in_stock / out_of_stock spelling", () => {
    const xml = googleFeedXml(buildFeedItems([product(), product({ id: "p2", stock: 0 })], ctx), { title: "t", link: "l", description: "d" });
    expect(xml).toContain("<g:availability>in_stock</g:availability>");
    expect(xml).toContain("<g:availability>out_of_stock</g:availability>");
  });
  it("xmlEscape removes characters XML 1.0 forbids", () => {
    expect(xmlEscape("a\u0001b\u000Bc'")).toBe("abc&apos;");
  });
});

describe("metaFeedCsv (Meta Commerce Manager)", () => {
  it("has the header row and one RFC 4180 row per item", () => {
    const csv = metaFeedCsv(buildFeedItems([product({ comparePrice: 12000 })], ctx));
    const [header, row, end] = csv.split(/\n(?=[^\n]*$)|\n(?=p1,)/);
    expect(header).toBe(META_COLUMNS.join(","));
    expect(row.startsWith('p1,"Damascus Chef Knife 8""",')).toBe(true);
    expect(row).toContain(",in stock,,new,12000 PKR,9500 PKR,https://forge.example.pk/shop/chef-knife-8,");
    expect(row).toContain('"Hand forged 67-layer Damascus steel.\nWalnut handle."');
    expect(end).toBe("");
  });
  it("neutralises spreadsheet formulas and quotes separators", () => {
    expect(csvField("=HYPERLINK(1)")).toBe("'=HYPERLINK(1)");
    expect(csvField("-5")).toBe("'-5");
    expect(csvField("a,b")).toBe('"a,b"');
    expect(csvField('say "hi"')).toBe('"say ""hi"""');
    expect(csvField(null)).toBe("");
  });
  it("an empty catalogue is just the header", () => {
    expect(metaFeedCsv([])).toBe(`${META_COLUMNS.join(",")}\n`);
  });
});
