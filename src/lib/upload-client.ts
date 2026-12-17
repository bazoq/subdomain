import { ENCODE_QUALITY, fitWithin, isProcessableImage, jpegHasExif, needsProcessing, outputTypes, preferProcessed, renameForType } from "./upload-image";

/** A decoded image ready for drawing, with its oriented size. */
interface Decoded {
  image: CanvasImageSource;
  width: number;
  height: number;
  close: () => void;
}

/**
 * Decodes with EXIF orientation applied: `createImageBitmap(…, { imageOrientation: "from-image" })`, else (older
 * Safari) an `<img>`, which browsers orient from EXIF by default (CSS `image-orientation: from-image`).
 */
async function decodeImage(file: Blob): Promise<Decoded> {
  if (typeof createImageBitmap === "function") {
    try {
      const bmp = await createImageBitmap(file, { imageOrientation: "from-image" });
      return { image: bmp, width: bmp.width, height: bmp.height, close: () => bmp.close() };
    } catch {
      // fall through to <img>
    }
  }
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.decoding = "async";
    img.src = url;
    await img.decode();
    return { image: img, width: img.naturalWidth, height: img.naturalHeight, close: () => URL.revokeObjectURL(url) };
  } catch (err) {
    URL.revokeObjectURL(url);
    throw err;
  }
}

function canvasBlob(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, type, quality));
}

/**
 * Prepares a photo for upload (rules in `upload-image.ts`): a large or heavy JPEG / PNG / WebP / AVIF is re-drawn with
 * its long edge ≤ 2000 px and re-encoded as WebP (JPEG, or PNG for a PNG source, where the browser cannot encode WebP).
 * Drawing applies the EXIF orientation and drops every metadata block (GPS position, camera serial). SVG, GIF,
 * documents and small images are returned untouched, as is the original whenever re-encoding fails or comes out larger
 * without having to shrink. Never throws.
 */
export async function prepareImageForUpload(file: File): Promise<File> {
  const mime = (file.type || "").split(";")[0].trim().toLowerCase();
  if (!isProcessableImage(mime) || typeof document === "undefined") return file;
  try {
    const hasExif = mime === "image/jpeg" && jpegHasExif(new Uint8Array(await file.slice(0, 256 * 1024).arrayBuffer()));
    const source = await decodeImage(file);
    try {
      if (!source.width || !source.height) return file;
      if (!needsProcessing({ mime, bytes: file.size, width: source.width, height: source.height, hasExif })) return file;
      const target = fitWithin(source.width, source.height);
      const canvas = document.createElement("canvas");
      canvas.width = target.width;
      canvas.height = target.height;
      const g = canvas.getContext("2d");
      if (!g) return file;
      g.imageSmoothingEnabled = true;
      g.imageSmoothingQuality = "high";
      g.drawImage(source.image, 0, 0, target.width, target.height);
      for (const type of outputTypes(mime)) {
        const blob = await canvasBlob(canvas, type, ENCODE_QUALITY);
        // Safari answers a WebP request with PNG: try the next type instead of uploading a mislabelled file
        if (!blob || blob.type !== type) continue;
        if (!preferProcessed({ originalBytes: file.size, processedBytes: blob.size, scaled: target.scaled, hasExif })) return file;
        return new File([blob], renameForType(file.name, type), { type, lastModified: file.lastModified });
      }
      return file;
    } finally {
      source.close();
    }
  } catch {
    return file;
  }
}

/**
 * Browser-side upload helper: (prepare photo) -> presign -> PUT to R2 -> confirm.
 *
 * Photos are first downscaled / re-encoded / stripped of EXIF by `prepareImageForUpload`; the server-side type, size
 * and quota checks then apply to the file actually sent. The confirm step sends back the one-time `token` issued by
 * presign; anonymous visitors (job applicants, prescription uploads) cannot confirm without it. The PUT must use
 * exactly the content-type the server signed, so the same normalised value is used for both calls.
 */
export async function uploadFile(
  original: File,
  opts: { visibility?: "PUBLIC" | "PRIVATE"; folder?: string; alt?: string; tenantId?: string; onProgress?: (pct: number) => void } = {},
): Promise<{ id: string; url: string | null }> {
  const file = await prepareImageForUpload(original);
  const mime = (file.type || "application/octet-stream").split(";")[0].trim().toLowerCase();
  const presign = await fetch("/api/media/presign", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "same-origin",
    body: JSON.stringify({
      mime,
      size: file.size,
      visibility: opts.visibility ?? "PUBLIC",
      folder: opts.folder ?? "general",
      alt: opts.alt,
      tenantId: opts.tenantId,
    }),
  });
  if (!presign.ok) {
    const j = await presign.json().catch(() => ({}));
    throw new Error(j.error ?? "Could not start upload");
  }
  const { mediaId, uploadUrl, token } = (await presign.json()) as { mediaId: string; uploadUrl: string; token: string };

  await new Promise<void>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("PUT", uploadUrl);
    xhr.setRequestHeader("Content-Type", mime);
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable && opts.onProgress) opts.onProgress(Math.round((e.loaded / e.total) * 100));
    };
    xhr.onload = () => (xhr.status >= 200 && xhr.status < 300 ? resolve() : reject(new Error(`Upload failed (${xhr.status})`)));
    xhr.onerror = () => reject(new Error("Network error during upload"));
    xhr.send(file);
  });

  const confirm = await fetch("/api/media/confirm", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "same-origin",
    body: JSON.stringify({ mediaId, token }),
  });
  if (!confirm.ok) {
    const j = await confirm.json().catch(() => ({}));
    throw new Error(j.error ?? "Could not confirm upload");
  }
  const j = (await confirm.json()) as { id: string; url: string | null };
  return { id: j.id, url: j.url };
}
