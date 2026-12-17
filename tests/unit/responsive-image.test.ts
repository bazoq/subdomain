import { describe, expect, it } from "vitest";
import { SRCSET_WIDTHS, gridSizes, isResizableImageUrl, resizeImageUrl, responsiveSrcSet } from "@/lib/responsive-image";

const PHOTO = "https://images.unsplash.com/photo-1717126763826-77696b14d5ca?w=800&q=80&auto=format&fit=crop";
const AVATAR = "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=400&h=400&q=80&auto=format&fit=crop&crop=faces";

describe("isResizableImageUrl", () => {
  it("accepts https Unsplash hosts only", () => {
    expect(isResizableImageUrl(PHOTO)).toBe(true);
    expect(isResizableImageUrl("https://plus.unsplash.com/premium_photo-1?w=600")).toBe(true);
    expect(isResizableImageUrl("http://images.unsplash.com/photo-1?w=800")).toBe(false);
    expect(isResizableImageUrl("https://images.unsplash.com.evil.test/photo-1?w=800")).toBe(false);
    expect(isResizableImageUrl("/media/t1/products/a.webp")).toBe(false);
    expect(isResizableImageUrl("https://cdn.example.com/a.jpg?w=800")).toBe(false);
    expect(isResizableImageUrl(null)).toBe(false);
  });
});

describe("resizeImageUrl", () => {
  it("rewrites w in place and keeps every other param as written", () => {
    expect(resizeImageUrl(PHOTO, 320)).toBe("https://images.unsplash.com/photo-1717126763826-77696b14d5ca?w=320&q=80&auto=format&fit=crop");
  });

  it("keeps the aspect ratio of an explicit h", () => {
    expect(resizeImageUrl(AVATAR, 96)).toBe("https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=96&h=96&q=80&auto=format&fit=crop&crop=faces");
    expect(resizeImageUrl("https://images.unsplash.com/p?w=1600&h=900&fit=crop", 640)).toBe("https://images.unsplash.com/p?w=640&h=360&fit=crop");
  });

  it("crops to a box ratio (h + fit=crop), replacing a different fit", () => {
    expect(resizeImageUrl(PHOTO, 480, { ratio: 1 })).toBe("https://images.unsplash.com/photo-1717126763826-77696b14d5ca?w=480&q=80&auto=format&fit=crop&h=480");
    expect(resizeImageUrl("https://images.unsplash.com/p?w=800&fit=max", 640, { ratio: 4 / 3 })).toBe("https://images.unsplash.com/p?w=640&fit=crop&h=480");
  });

  it("appends w when the URL has none and refuses other hosts or bad widths", () => {
    expect(resizeImageUrl("https://images.unsplash.com/photo-1", 640)).toBe("https://images.unsplash.com/photo-1?w=640");
    expect(resizeImageUrl("https://example.com/a.jpg?w=800", 320)).toBeNull();
    expect(resizeImageUrl(PHOTO, 0)).toBeNull();
    expect(resizeImageUrl(PHOTO, Number.NaN)).toBeNull();
  });
});

describe("responsiveSrcSet", () => {
  it("offers the ladder up to the URL's own width, that width included", () => {
    const set = responsiveSrcSet(PHOTO)!;
    const widths = set.split(", ").map((c) => Number(c.split(" ")[1].replace("w", "")));
    expect(widths).toEqual([48, 64, 96, 160, 240, 320, 480, 640, 800]);
    expect(set.split(", ")[0]).toBe("https://images.unsplash.com/photo-1717126763826-77696b14d5ca?w=48&q=80&auto=format&fit=crop 48w");
    expect(set).not.toMatch(/w=828/);
  });

  it("keeps h in proportion for every candidate and honours a crop ratio", () => {
    expect(responsiveSrcSet("https://images.unsplash.com/p?w=1600&h=2000&fit=crop")).toContain("?w=1280&h=1600&fit=crop 1280w");
    const square = responsiveSrcSet(PHOTO, { ratio: 1 })!;
    for (const c of square.split(", ")) {
      const [, w] = /[?&]w=(\d+)/.exec(c)!;
      const [, h] = /[?&]h=(\d+)/.exec(c)!;
      expect(h).toBe(w);
    }
  });

  it("caps URLs without w at 1920 and returns undefined for non-resizable sources", () => {
    const widths = responsiveSrcSet("https://images.unsplash.com/photo-1")!.split(", ").map((c) => c.split(" ")[1]);
    expect(widths.at(-1)).toBe("1920w");
    expect(widths).toHaveLength(SRCSET_WIDTHS.length);
    expect(responsiveSrcSet("/media/a.webp")).toBeUndefined();
    expect(responsiveSrcSet(undefined)).toBeUndefined();
  });

  it("a URL smaller than the smallest ladder step yields that one candidate", () => {
    expect(responsiveSrcSet("https://images.unsplash.com/p?w=40")).toBe("https://images.unsplash.com/p?w=40 40w");
  });
});

describe("gridSizes", () => {
  it("2 → 4 column product grid in .t-container (gap-3 sm:gap-5)", () => {
    expect(gridSizes({ base: 2, lg: 4 })).toBe(
      [
        "(min-width: 1280px) 289px",
        "(min-width: 1024px) calc((100vw - 124px) / 4)",
        "(min-width: 640px) calc((100vw - 68px) / 2)",
        "calc((100vw - 44px) / 2)",
      ].join(", "),
    );
  });

  it("single column on phones, three from sm, with a per-cell inset", () => {
    expect(gridSizes({ base: 1, sm: 3, gap: 16, gapSm: 16, inset: 10 })).toBe(
      [
        "(min-width: 1280px) 385px",
        "(min-width: 1024px) calc((100vw - 126px) / 3)",
        "(min-width: 640px) calc((100vw - 110px) / 3)",
        "calc(100vw - 42px)",
      ].join(", "),
    );
  });
});
