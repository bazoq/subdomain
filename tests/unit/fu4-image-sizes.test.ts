import { describe, expect, it, vi } from "vitest";
import * as React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { Property, Service, TenantPost, TravelPackage } from "@/generated/prisma/client";
import type { SiteContext } from "@/templates/types";
import { gridClassOverrides, gridSizes, restylesImageBox } from "@/lib/responsive-image";
import { productGridImageSizes } from "@/modules/ecommerce/ui/product-grid";
import { ServiceCard, serviceGridImageSizes } from "@/modules/shared/ui/services-block";
import { GalleryGrid, galleryTileSizes } from "@/modules/shared/ui/gallery-grid";
import { PageHero } from "@/modules/shared/ui/page-hero";
import { PostCard } from "@/modules/shared/ui/posts-block";
import { PropertyCard, PROPERTY_CARD_SIZES } from "@/modules/realestate/ui/property-card";
import { PropertyGallery } from "@/modules/realestate/ui/gallery";
import { PackageCard } from "@/modules/travel/ui/package-card";
import { PackageGallery } from "@/modules/travel/ui/gallery";
import { GalleryBlock } from "@/modules/shared/ui/gallery-block";

vi.mock("@/modules/shared/queries", async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  getGallery: async () => [{ id: "g1", imageUrl: "https://images.unsplash.com/photo-1?w=800", caption: {} }],
}));

/**
 * Round-5 shared image sizes (cluster FU4): the shared cards, heroes and galleries give their CDN photos a `sizes`
 * from their real layout (incl. a caller's own grid classes) and crop them to fixed-ratio boxes, so phones and
 * desktops load a right-sized file instead of the 800–1600px original (prod sweep img-oversized).
 */

const PHOTO = "https://images.unsplash.com/photo-1717126763826-77696b14d5ca?w=800&q=80&auto=format&fit=crop";
const ctx = (lang: "en" | "ur" = "en") => ({ lang, dir: lang === "ur" ? "rtl" : "ltr", template: { theme: {} }, settings: { branding: {} } }) as unknown as SiteContext;
const html = (el: React.ReactElement) => renderToStaticMarkup(el);
/** attributes of every <img> in the markup */
const imgs = (markup: string) =>
  [...markup.matchAll(/<img\b([^>]*)>/g)].map((m) => {
    const attr = (name: string) => new RegExp(`\\s${name}="([^"]*)"`).exec(m[1])?.[1]?.replace(/&amp;/g, "&");
    return { src: attr("src"), srcSet: attr("srcSet") ?? attr("srcset"), sizes: attr("sizes"), loading: attr("loading"), fetchPriority: attr("fetchPriority") ?? attr("fetchpriority") };
  });
/** height / width of a srcset candidate URL, or null when it is not cropped */
const candidateRatio = (srcSet: string | undefined, width: number) => {
  const url = srcSet?.split(", ").find((c) => c.endsWith(` ${width}w`))?.split(" ")[0] ?? "";
  const h = /[?&]h=(\d+)/.exec(url)?.[1];
  return h ? Number(h) / width : null;
};

describe("gridClassOverrides (a caller's own grid classes)", () => {
  it("reads plain and single-breakpoint columns and gaps (kitchen-02 home grid)", () => {
    expect(gridClassOverrides("gap-2 sm:grid-cols-2 sm:gap-3 md:grid-cols-4")).toEqual({ gap: 8, sm: 2, gapSm: 12, md: 4 });
    expect(gridClassOverrides("grid-cols-3")).toEqual({ base: 3 });
    // a column gap wins over a plain gap; gap-y is the row gap and does not change the cell width
    expect(gridClassOverrides("gap-x-5 gap-y-10 sm:grid-cols-2 lg:grid-cols-4")).toEqual({ gap: 20, sm: 2, lg: 4 });
    expect(gridClassOverrides("gap-x-6 gap-4 sm:gap-x-2.5")).toEqual({ gap: 24, gapSm: 10 });
  });

  it("maps a max-w cap and ignores child rules, other variants and unrelated classes", () => {
    expect(gridClassOverrides("mx-auto max-w-md grid-cols-1")).toEqual({ base: 1, maxWidth: 512 });
    expect(gridClassOverrides("max-w-7xl")).toEqual({ maxWidth: 1280 });
    expect(gridClassOverrides("max-sm:grid-cols-1 rtl:grid-cols-3 [&_.grid]:grid-cols-2 max-lg:[&>*:last-child]:col-span-2 [&_article]:rounded-none")).toEqual({});
    expect(gridClassOverrides(undefined)).toEqual({});
  });
});

describe("restylesImageBox", () => {
  it("is true for aspect overrides and object positions, false for spans, radius and colours", () => {
    expect(restylesImageBox("[&_article_img]:aspect-[2/1]")).toBe(true);
    expect(restylesImageBox("bg-t-bg [&_.grid>button]:aspect-[16/9] max-sm:[&_.grid]:grid-cols-1")).toBe(true);
    expect(restylesImageBox("max-sm:[&_article_img]:object-[center_20%]")).toBe(true);
    expect(restylesImageBox("lg:col-span-2")).toBe(false);
    expect(restylesImageBox("bg-t-muted [&_.t-card]:rounded-3xl [&_.t-card_img]:rounded-none object-cover")).toBe(false);
    expect(restylesImageBox(undefined)).toBe(false);
  });
});

describe("productGridImageSizes", () => {
  it("follows the caller's columns: kitchen-02 draws 4 per row from md (the photos were sized for 3)", () => {
    const sizes = productGridImageSizes({ sm: 3, lg: 4 }, "gap-2 sm:grid-cols-2 sm:gap-3 md:grid-cols-4");
    expect(sizes).toBe(gridSizes({ base: 2, sm: 2, md: 4, lg: 4, gap: 8, gapSm: 12 }));
    expect(sizes).toContain("(min-width: 768px) calc((100vw - 84px) / 4)");
    expect(sizes).toContain("(min-width: 640px) calc((100vw - 60px) / 2)");
  });

  it("is the grid's own steps without caller columns", () => {
    expect(productGridImageSizes({ sm: 3, lg: 4 })).toBe(gridSizes({ base: 2, sm: 3, lg: 4 }));
    expect(productGridImageSizes({ sm: 2, lg: 3 }, "[&_article]:rounded-[1.5rem]")).toBe(gridSizes({ base: 2, sm: 2, lg: 3 }));
  });
});

describe("services: /services card photos (printing-02: 800px files in 356px boxes)", () => {
  const service = (over: Partial<Service> = {}) =>
    ({ id: "s1", slug: "business-cards", name: { en: "Business cards" }, summary: { en: "Matte and gloss" }, imageUrl: PHOTO, icon: "Printer", isFeatured: false, priceFrom: 2500, priceNote: null, features: [], ...over }) as unknown as Service;

  it("serviceGridImageSizes follows serviceGridClass per count", () => {
    expect(serviceGridImageSizes(1)).toBe("(min-width: 480px) 448px, calc(100vw - 32px)");
    expect(serviceGridImageSizes(4)).toBe("(min-width: 944px) 436px, (min-width: 640px) calc((100vw - 72px) / 2), calc(100vw - 32px)");
    expect(serviceGridImageSizes(2)).toBe(serviceGridImageSizes(4));
    // odd counts: one max-w-md column below md, 3 per row from md
    expect(serviceGridImageSizes(5)).toContain("(min-width: 768px) calc((100vw - 96px) / 3)");
    expect(serviceGridImageSizes(5)).toContain("(min-width: 480px) 448px");
    // 6, 8: 1 → 2 → 3 columns (gap-6)
    expect(serviceGridImageSizes(6)).toBe(gridSizes({ base: 1, sm: 2, lg: 3, gap: 24, gapSm: 24 }));
    expect(serviceGridImageSizes(8)).toBe(serviceGridImageSizes(6));
  });

  it("the image card has sizes and a 4:3 crop; no crop when the caller restyles the box", () => {
    const [img] = imgs(html(React.createElement(ServiceCard, { ctx: ctx(), service: service(), variant: "image", imageSizes: serviceGridImageSizes(8) })));
    expect(img.sizes).toBe(serviceGridImageSizes(8));
    expect(candidateRatio(img.srcSet, 480)).toBe(0.75);
    const [plain] = imgs(html(React.createElement(ServiceCard, { ctx: ctx(), service: service(), variant: "image", cropImage: false })));
    expect(plain.sizes).toBe(gridSizes({ base: 1, sm: 2, lg: 3, gap: 24, gapSm: 24 }));
    expect(candidateRatio(plain.srcSet, 480)).toBeNull();
  });
});

describe("PageHero image band (service detail, 4.2x)", () => {
  it("is a responsive, eager LCP image across the viewport", () => {
    const [img] = imgs(html(React.createElement(PageHero, { ctx: ctx(), title: "Business cards", image: PHOTO, variant: "gradient" })));
    expect(img.sizes).toBe("100vw");
    expect(img.srcSet).toContain(" 480w");
    expect(img.loading).toBe("eager");
    expect(img.fetchPriority).toBe("high");
    // the band's height follows its text: never cropped to a ratio
    expect(candidateRatio(img.srcSet, 480)).toBeNull();
  });
});

describe("GalleryGrid tiles (printing-02 portfolio, 2.6x)", () => {
  const items = Array.from({ length: 6 }, (_, i) => ({ id: `g${i}`, src: PHOTO.replace("1717126763826", `17171267638${10 + i}`), caption: "" }));

  it("crops grid tiles square and strip slides 4:3", () => {
    const grid = imgs(html(React.createElement(GalleryGrid, { items, variant: "grid", columns: 3 })));
    expect(grid).toHaveLength(6);
    for (const img of grid) {
      expect(candidateRatio(img.srcSet, 240)).toBe(1);
      expect(img.sizes).toBe(galleryTileSizes("grid", 3));
    }
    const strip = imgs(html(React.createElement(GalleryGrid, { items, variant: "strip" })));
    expect(candidateRatio(strip[0].srcSet, 320)).toBe(0.75);
    expect(strip[0].sizes).toBe("(min-width: 640px) 320px, 256px");
  });

  it("crops masonry tiles to their ratio, except each column's growing last tile", () => {
    const tiles = imgs(html(React.createElement(GalleryGrid, { items, variant: "masonry", columns: 3 })));
    const ratios = tiles.map((img) => candidateRatio(img.srcSet, 240));
    // two layouts (2 columns on phones, 3 from md): 6 + 6 tiles; 2 + 3 last tiles uncropped
    expect(tiles).toHaveLength(12);
    expect(ratios.filter((r) => r === null)).toHaveLength(5);
    expect(new Set(ratios.filter((r) => r !== null))).toEqual(new Set([1, 1.25]));
  });

  it("leaves tiles uncropped when the caller restyles them, and sizes follow the caller's columns", () => {
    const restyled = imgs(html(React.createElement(GalleryGrid, { items, variant: "grid", columns: 3, className: "max-md:[&>button:first-child]:aspect-[3/2]" })));
    expect(restyled.every((img) => candidateRatio(img.srcSet, 240) === null)).toBe(true);
    const outside = imgs(html(React.createElement(GalleryGrid, { items, variant: "grid", columns: 2, cropTiles: false })));
    expect(outside.every((img) => candidateRatio(img.srcSet, 240) === null)).toBe(true);
    // shoes-02: three photos stay one row of 3 on phones too
    expect(galleryTileSizes("grid", 3, "grid-cols-3")).toBe(gridSizes({ base: 3, md: 3, gap: 12, gapSm: 12 }));
    // clothing-03 with one photo: a single max-w-md tile (it was sized as half the container)
    expect(galleryTileSizes("grid", 2, "mx-auto max-w-md grid-cols-1")).toMatch(/^\(min-width: 512px\) 448px, /);
    expect(galleryTileSizes("masonry", 4, "grid-cols-3")).toBe(gridSizes({ base: 2, md: 4, gap: 12, gapSm: 12 }));
  });

  it("GalleryBlock: no crop when the section restyles the tiles (printing-04 16:9), and passes a template's sizes", async () => {
    const grid = async (props: Partial<React.ComponentProps<typeof GalleryBlock>>) => {
      const el = (await GalleryBlock({ ctx: { ...ctx(), tenant: { id: "t1" }, sections: {} } as unknown as SiteContext, bare: true, ...props })) as React.ReactElement<{ children: React.ReactElement<{ cropTiles?: boolean; sizes?: string }> }>;
      return el.props.children.props;
    };
    expect((await grid({ className: "bg-t-bg [&_.grid>button]:aspect-[16/9] max-sm:[&_.grid]:grid-cols-1" })).cropTiles).toBe(false);
    expect((await grid({ className: "[&_button]:rounded-[2rem]" })).cropTiles).toBe(true);
    expect((await grid({ sizes: "(min-width: 640px) 300px, 148px" })).sizes).toBe("(min-width: 640px) 300px, 148px");
  });
});

describe("cards: posts, properties, packages", () => {
  const post = { id: "p1", slug: "hello", title: { en: "Hello" }, excerpt: { en: "World" }, coverUrl: PHOTO, publishedAt: null } as unknown as TenantPost;
  const property = { id: "r1", slug: "house", title: { en: "House" }, images: [PHOTO], purpose: "SALE", type: "HOUSE", isFeatured: false, location: "DHA", city: "Lahore", bedrooms: 3, bathrooms: 2, price: 1, areaValue: 1, areaUnit: "MARLA" } as unknown as Property;
  const pkg = { id: "k1", slug: "umrah", title: { en: "Umrah" }, images: [PHOTO], kind: "UMRAH", isFeatured: false, days: 14, nights: 13, price: 245000, departures: [], priceNote: null, destination: "Makkah" } as unknown as TravelPackage;

  it("PostCard: 16:10 crop and the 3-column grid sizes; the horizontal card is 256px from sm, uncropped", () => {
    const [card] = imgs(html(React.createElement(PostCard, { ctx: ctx(), post })));
    expect(card.sizes).toBe(gridSizes({ base: 1, sm: 2, lg: 3, gap: 24, gapSm: 24 }));
    expect(candidateRatio(card.srcSet, 480)).toBe(0.625);
    const [row] = imgs(html(React.createElement(PostCard, { ctx: ctx(), post, variant: "horizontal" })));
    expect(row.sizes).toBe("(min-width: 640px) 256px, calc(100vw - 32px)");
    expect(candidateRatio(row.srcSet, 480)).toBeNull();
  });

  it("PropertyCard / PackageCard: 4:3 crop with grid sizes; no crop on a restyled (16:9 tail) card", () => {
    const [p] = imgs(html(React.createElement(PropertyCard, { property, ctx: ctx() })));
    expect(p.sizes).toBe(PROPERTY_CARD_SIZES);
    expect(candidateRatio(p.srcSet, 480)).toBe(0.75);
    const [k] = imgs(html(React.createElement(PackageCard, { pkg, ctx: ctx(), imageSizes: "50vw" })));
    expect(k.sizes).toBe("50vw");
    expect(candidateRatio(k.srcSet, 480)).toBe(0.75);
    const [wide] = imgs(html(React.createElement(PackageCard, { pkg, ctx: ctx(), className: "lg:col-span-3 lg:[&>div:first-child]:aspect-[16/9]" })));
    expect(candidateRatio(wide.srcSet, 480)).toBeNull();
  });
});

describe("detail-page galleries (real estate 92x thumbnails, travel 76x)", () => {
  it("PropertyGallery: cover cropped 16:10 at 2/3 of the main column, thumbnails sized per count", () => {
    const tiles = imgs(html(React.createElement(PropertyGallery, { images: [PHOTO, PHOTO, PHOTO], alt: "House" })));
    expect(tiles).toHaveLength(3);
    expect(tiles[0].sizes).toContain("(min-width: 1280px) 544px");
    expect(candidateRatio(tiles[0].srcSet, 480)).toBe(0.625);
    expect(tiles[1].sizes).toContain("calc((100vw - 56px) / 4)");
    expect(tiles[1].sizes).toContain("(min-width: 1280px) 272px");
    const lone = imgs(html(React.createElement(PropertyGallery, { images: [PHOTO, PHOTO], alt: "House" })));
    expect(lone[1].sizes).toContain("(min-width: 1280px) 510px");
  });

  it("PackageGallery: 16:9 main photo across the main column, 96px thumbnails cropped to 3:2", () => {
    const tiles = imgs(html(React.createElement(PackageGallery, { images: [PHOTO, PHOTO], alt: "Umrah" })));
    expect(tiles[0].sizes).toContain("(min-width: 1280px) 824px");
    expect(candidateRatio(tiles[0].srcSet, 480)).toBe(0.5625);
    expect(tiles[1].sizes).toBe("96px");
    expect(candidateRatio(tiles[1].srcSet, 96)).toBeCloseTo(2 / 3, 2);
  });
});
