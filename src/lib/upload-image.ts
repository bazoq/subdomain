/**
 * Pure rules for preparing a photo in the browser before upload (`upload-client.ts` does the canvas work).
 *
 * Owner uploads go to R2 and are served through `/media/*` exactly as uploaded: there is no resizer, so a 12-megapixel
 * phone photo would be sent to every visitor at full size, with its EXIF block (GPS position, camera serial) intact.
 * Large raster photos are therefore re-drawn once, before upload: long edge ≤ 2000 px, WebP (JPEG/PNG where the
 * browser cannot encode WebP), orientation applied from EXIF, and no metadata carried over.
 */

/** Longest edge (px) an uploaded photo is reduced to. Covers a full-width hero on a 1920 px screen. */
export const MAX_EDGE = 2000;
/** Files under this size whose long edge already fits are uploaded untouched (unless they carry EXIF). */
export const SMALL_FILE_BYTES = 400 * 1024;
/** Encoder quality for WebP / JPEG output. */
export const ENCODE_QUALITY = 0.85;

/** Raster types the browser can decode and re-encode. GIF (animation) and SVG (vector) are never touched. */
const PROCESSABLE = new Set(["image/jpeg", "image/png", "image/webp", "image/avif"]);

export function isProcessableImage(mime: string): boolean {
  return PROCESSABLE.has(mime.toLowerCase());
}

/** Target size for a `width × height` image: scaled down so the long edge is at most `maxEdge`, never up. */
export function fitWithin(width: number, height: number, maxEdge = MAX_EDGE): { width: number; height: number; scaled: boolean } {
  const w = Math.max(1, Math.round(width));
  const h = Math.max(1, Math.round(height));
  const long = Math.max(w, h);
  if (long <= maxEdge) return { width: w, height: h, scaled: false };
  const k = maxEdge / long;
  return { width: Math.max(1, Math.round(w * k)), height: Math.max(1, Math.round(h * k)), scaled: true };
}

/**
 * Should this file be re-encoded? Yes for a processable raster image that is larger than `maxEdge`, heavier than
 * `SMALL_FILE_BYTES`, or carries EXIF metadata (location privacy); no otherwise.
 */
export function needsProcessing(input: { mime: string; bytes: number; width: number; height: number; hasExif?: boolean }, maxEdge = MAX_EDGE): boolean {
  if (!isProcessableImage(input.mime)) return false;
  if (Math.max(input.width, input.height) > maxEdge) return true;
  return input.bytes > SMALL_FILE_BYTES || !!input.hasExif;
}

/**
 * Output types to try, in order: WebP first; then JPEG for opaque sources, PNG for a PNG source (it may have
 * transparency, which JPEG would turn black). Safari's canvas cannot encode WebP and silently returns PNG, so the
 * caller checks the blob type and moves on to the next entry.
 */
export function outputTypes(sourceMime: string): string[] {
  return sourceMime.toLowerCase() === "image/png" ? ["image/webp", "image/png"] : ["image/webp", "image/jpeg"];
}

/**
 * Keep the re-encoded file or the original? The re-encoded one when it is smaller, when the original was larger than
 * the edge limit (it must shrink), or when the original carried EXIF (privacy wins over a few bytes).
 */
export function preferProcessed(input: { originalBytes: number; processedBytes: number; scaled: boolean; hasExif?: boolean }): boolean {
  if (input.processedBytes <= 0) return false;
  return input.processedBytes < input.originalBytes || input.scaled || !!input.hasExif;
}

const EXT: Record<string, string> = { "image/webp": "webp", "image/jpeg": "jpg", "image/png": "png" };

/** "IMG_2041.HEIC.jpg" + image/webp → "IMG_2041.HEIC.webp" (only the last extension changes). */
export function renameForType(name: string, mime: string): string {
  const ext = EXT[mime] ?? "bin";
  const base = name.replace(/\.[a-z0-9]{1,5}$/i, "") || "image";
  return `${base}.${ext}`;
}

/**
 * Does a JPEG (first bytes) carry an EXIF block? Looks for the APP1 "Exif\0\0" segment among the leading markers.
 * Other types return false (PNG/WebP EXIF is rare and is dropped anyway when the file is re-encoded).
 */
export function jpegHasExif(bytes: Uint8Array): boolean {
  if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) return false;
  let i = 2;
  while (i + 4 <= bytes.length) {
    if (bytes[i] !== 0xff) return false;
    const marker = bytes[i + 1];
    // start of scan / end of image: no more metadata segments
    if (marker === 0xda || marker === 0xd9) return false;
    const len = (bytes[i + 2] << 8) | bytes[i + 3];
    if (len < 2) return false;
    if (marker === 0xe1 && i + 10 <= bytes.length) {
      const sig = String.fromCharCode(bytes[i + 4], bytes[i + 5], bytes[i + 6], bytes[i + 7]);
      if (sig === "Exif" && bytes[i + 8] === 0 && bytes[i + 9] === 0) return true;
    }
    i += 2 + len;
  }
  return false;
}
