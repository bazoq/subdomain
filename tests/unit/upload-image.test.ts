import { describe, expect, it } from "vitest";
import { MAX_EDGE, SMALL_FILE_BYTES, fitWithin, isProcessableImage, jpegHasExif, needsProcessing, outputTypes, preferProcessed, renameForType } from "@/lib/upload-image";

describe("fitWithin", () => {
  it("scales the long edge down to the limit and keeps the aspect ratio", () => {
    expect(fitWithin(4032, 3024)).toEqual({ width: 2000, height: 1500, scaled: true });
    expect(fitWithin(3024, 4032)).toEqual({ width: 1500, height: 2000, scaled: true });
    expect(fitWithin(6000, 1000)).toEqual({ width: 2000, height: 333, scaled: true });
  });

  it("never upscales", () => {
    expect(fitWithin(1200, 800)).toEqual({ width: 1200, height: 800, scaled: false });
    expect(fitWithin(MAX_EDGE, 10)).toEqual({ width: MAX_EDGE, height: 10, scaled: false });
  });

  it("never returns a zero dimension", () => {
    expect(fitWithin(100000, 1)).toEqual({ width: 2000, height: 1, scaled: true });
  });
});

describe("needsProcessing / isProcessableImage", () => {
  const photo = { mime: "image/jpeg", bytes: 3_500_000, width: 4032, height: 3024 };

  it("re-encodes large or heavy raster photos", () => {
    expect(needsProcessing(photo)).toBe(true);
    expect(needsProcessing({ ...photo, width: 2400, height: 300, bytes: 90_000 })).toBe(true);
    expect(needsProcessing({ ...photo, width: 1600, height: 1200, bytes: SMALL_FILE_BYTES + 1 })).toBe(true);
  });

  it("leaves small, light images alone unless they carry EXIF", () => {
    const small = { mime: "image/jpeg", bytes: 120_000, width: 1200, height: 800 };
    expect(needsProcessing(small)).toBe(false);
    expect(needsProcessing({ ...small, hasExif: true })).toBe(true);
    expect(needsProcessing({ ...small, mime: "image/png" })).toBe(false);
  });

  it("never touches SVG, GIF or non-images", () => {
    for (const mime of ["image/svg+xml", "image/gif", "application/pdf"]) {
      expect(isProcessableImage(mime)).toBe(false);
      expect(needsProcessing({ ...photo, mime })).toBe(false);
    }
    expect(isProcessableImage("IMAGE/WEBP")).toBe(true);
  });
});

describe("outputTypes / preferProcessed / renameForType", () => {
  it("tries WebP first, then JPEG (opaque) or PNG (may be transparent)", () => {
    expect(outputTypes("image/jpeg")).toEqual(["image/webp", "image/jpeg"]);
    expect(outputTypes("image/webp")).toEqual(["image/webp", "image/jpeg"]);
    expect(outputTypes("image/png")).toEqual(["image/webp", "image/png"]);
  });

  it("keeps the original when re-encoding made it bigger, unless it had to shrink or had EXIF", () => {
    expect(preferProcessed({ originalBytes: 500_000, processedBytes: 200_000, scaled: false })).toBe(true);
    expect(preferProcessed({ originalBytes: 500_000, processedBytes: 600_000, scaled: false })).toBe(false);
    expect(preferProcessed({ originalBytes: 500_000, processedBytes: 600_000, scaled: true })).toBe(true);
    expect(preferProcessed({ originalBytes: 100_000, processedBytes: 110_000, scaled: false, hasExif: true })).toBe(true);
    expect(preferProcessed({ originalBytes: 100_000, processedBytes: 0, scaled: true })).toBe(false);
  });

  it("swaps only the last extension", () => {
    expect(renameForType("IMG_2041.JPG", "image/webp")).toBe("IMG_2041.webp");
    expect(renameForType("logo.final.png", "image/png")).toBe("logo.final.png");
    expect(renameForType("photo", "image/jpeg")).toBe("photo.jpg");
    expect(renameForType(".jpg", "image/webp")).toBe("image.webp");
  });
});

describe("jpegHasExif", () => {
  const seg = (marker: number, payload: number[]) => [0xff, marker, (payload.length + 2) >> 8, (payload.length + 2) & 0xff, ...payload];
  const exif = [0x45, 0x78, 0x69, 0x66, 0, 0, 1, 2, 3];
  const jfif = [0x4a, 0x46, 0x49, 0x46, 0, 1, 1];

  it("finds an APP1 Exif segment after APP0", () => {
    expect(jpegHasExif(new Uint8Array([0xff, 0xd8, ...seg(0xe0, jfif), ...seg(0xe1, exif), 0xff, 0xda]))).toBe(true);
  });

  it("is false without one, for XMP-only APP1, and for non-JPEG data", () => {
    expect(jpegHasExif(new Uint8Array([0xff, 0xd8, ...seg(0xe0, jfif), 0xff, 0xda, 0, 0]))).toBe(false);
    const xmp = [...Array.from("http://ns.adobe.com/xap/1.0/").map((c) => c.charCodeAt(0)), 0];
    expect(jpegHasExif(new Uint8Array([0xff, 0xd8, ...seg(0xe1, xmp), 0xff, 0xda]))).toBe(false);
    expect(jpegHasExif(new Uint8Array([0x89, 0x50, 0x4e, 0x47]))).toBe(false);
    expect(jpegHasExif(new Uint8Array([]))).toBe(false);
  });

  it("stops at the start of scan (no reading into image data)", () => {
    expect(jpegHasExif(new Uint8Array([0xff, 0xd8, 0xff, 0xda, 0, 8, ...seg(0xe1, exif)]))).toBe(false);
  });
});
