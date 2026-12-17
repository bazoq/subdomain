import { describe, expect, it } from "vitest";
import { MAX_PAGE, listingCanonical, pageLabel, pageOutOfRange, parsePage, parseShopSearch, shopHref } from "@/modules/ecommerce/shop-params";

describe("parsePage", () => {
  it("accepts positive whole numbers", () => {
    expect(parsePage("1")).toBe(1);
    expect(parsePage("2")).toBe(2);
    expect(parsePage(" 17 ")).toBe(17);
    expect(parsePage("0003")).toBe(3);
    expect(parsePage(["4", "9"])).toBe(4);
  });

  it("treats anything else as page 1", () => {
    for (const v of [undefined, "", "0", "-3", "2.5", "abc", "1e9", "0x10", "Infinity", "NaN", "3abc", "١٢"]) expect(parsePage(v)).toBe(1);
    expect(parsePage([])).toBe(1);
  });

  it("clamps huge values to MAX_PAGE instead of overflowing the OFFSET", () => {
    expect(parsePage("999999999999")).toBe(MAX_PAGE);
    expect(parsePage("9".repeat(400))).toBe(1); // not a sane number at all
    expect(parsePage(String(MAX_PAGE + 1))).toBe(MAX_PAGE);
    expect(MAX_PAGE * 60).toBeLessThan(2 ** 31);
  });
});

describe("pageOutOfRange", () => {
  it("is true only past the last page; an empty listing still has page 1", () => {
    expect(pageOutOfRange(1, 0)).toBe(false);
    expect(pageOutOfRange(1, 1)).toBe(false);
    expect(pageOutOfRange(3, 3)).toBe(false);
    expect(pageOutOfRange(4, 3)).toBe(true);
    expect(pageOutOfRange(MAX_PAGE, 2)).toBe(true);
  });
});

describe("parseShopSearch", () => {
  it("normalises sort, tags, category and search; repeated params use the first value", () => {
    expect(parseShopSearch({ q: [" knife ", "x"], sort: ["price_asc", "newest"], page: "2", tags: ["Sale", "eid,sale"], category: " Damascus " })).toEqual({
      q: "knife",
      sort: "price_asc",
      page: 2,
      tags: ["sale", "eid"],
      category: "damascus",
    });
    expect(parseShopSearch({ sort: "drop table" })).toMatchObject({ sort: "featured", page: 1, tags: [], q: undefined });
  });
});

describe("listing canonical / page label", () => {
  it("keeps ?page on the plain listing only; search, sort and tags never appear", () => {
    expect(listingCanonical("/shop", { page: 1 })).toBe("/shop");
    expect(listingCanonical("/shop", { page: 3 })).toBe("/shop?page=3");
    expect(listingCanonical("/shop/c/swords", { page: 2 })).toBe("/shop/c/swords?page=2");
    expect(listingCanonical("/shop", { q: "knife", page: 2 })).toBe("/shop");
    expect(listingCanonical("/shop", { tags: ["sale"], page: 2 })).toBe("/shop");
    expect(shopHref("/shop", { q: "a b", sort: "newest", page: 2 })).toBe("/shop?q=a+b&sort=newest&page=2");
  });

  it("labels later pages in both languages", () => {
    expect(pageLabel(2, "en")).toBe("Page 2");
    expect(pageLabel(2, "ur")).toBe("صفحہ 2");
  });
});
