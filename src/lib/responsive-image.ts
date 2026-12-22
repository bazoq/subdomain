/**
 * Responsive candidates for remote images that a CDN can resize by URL (Unsplash / imgix `w`, `h`, `fit` params).
 *
 * Templates render plain `<img>` (next/image is deliberately unused, so Vercel image optimisation stays at zero).
 * For an Unsplash URL the browser can still pick a right-sized file: `responsiveSrcSet` rewrites the `w` param over a
 * fixed width ladder (capped at the URL's own `w`), and `Img` emits it as `srcSet` next to the caller's `sizes`.
 * Owner uploads (`/media/*`, R2) have no resizer and are downscaled once in the browser before upload instead
 * (see `upload-client.ts`).
 *
 * Pure and client-safe.
 */

/** Candidate widths (CSS px × density) offered to the browser; small steps for 44–64px avatars and thumbnails at 1x. */
export const SRCSET_WIDTHS = [48, 64, 96, 160, 240, 320, 480, 640, 828, 1080, 1280, 1600, 1920] as const;

/** Largest width offered when the URL itself names none (Unsplash would otherwise serve the multi-megapixel original). */
const MAX_WIDTH = 1920;

const RESIZABLE = /^https:\/\/(?:images|plus)\.unsplash\.com\/[^?#\s]+(?:\?([^#\s]*))?$/i;

/** True for image URLs whose size can be chosen with URL params (Unsplash). */
export function isResizableImageUrl(src: string | null | undefined): boolean {
  return !!src && RESIZABLE.test(src);
}

type Param = [key: string, value: string];

function parseQuery(query: string): Param[] {
  return query
    .split("&")
    .filter(Boolean)
    .map((p) => {
      const i = p.indexOf("=");
      return i < 0 ? [p, ""] : [p.slice(0, i), p.slice(i + 1)];
    });
}

function positiveInt(v: string | undefined): number | null {
  if (!v || !/^\d{1,5}$/.test(v)) return null;
  const n = Number(v);
  return n > 0 ? n : null;
}

/** Sets (or appends) a param, keeping the position and the raw encoding of every other one. */
function setParam(params: Param[], key: string, value: string): Param[] {
  const i = params.findIndex(([k]) => k === key);
  if (i < 0) return [...params, [key, value]];
  const out = params.slice();
  out[i] = [key, value];
  return out;
}

export interface ResizeOptions {
  /**
   * Aspect ratio (width / height) of the box the image is cropped into (`object-cover` in an `aspect-square` box → 1).
   * The CDN then crops to that ratio (`h` + `fit=crop`, centred like `object-cover`), so each candidate covers the box
   * at exactly its width instead of a landscape photo being upscaled to fill a square. Only pass it when the box has
   * that ratio at every breakpoint.
   */
  ratio?: number;
}

/**
 * The URL at `width` px wide, or null when it cannot be resized. Keeps the aspect ratio of an explicit `h`
 * (or crops to `opts.ratio`); every other param (`q`, `auto`, `fit`, `crop`, …) is kept as written.
 */
export function resizeImageUrl(src: string, width: number, opts: ResizeOptions = {}): string | null {
  const m = RESIZABLE.exec(src);
  if (!m || !Number.isFinite(width) || width <= 0) return null;
  const w = Math.round(width);
  const base = src.slice(0, src.length - (m[1] !== undefined ? m[1].length + 1 : 0));
  let params = parseQuery(m[1] ?? "");
  const get = (k: string) => params.find(([key]) => key === k)?.[1];
  const w0 = positiveInt(get("w"));
  const h0 = positiveInt(get("h"));
  params = setParam(params, "w", String(w));
  const ratio = opts.ratio && Number.isFinite(opts.ratio) && opts.ratio > 0 ? opts.ratio : null;
  if (ratio) {
    params = setParam(params, "h", String(Math.max(1, Math.round(w / ratio))));
    params = setParam(params, "fit", "crop");
  } else if (h0 && w0) {
    params = setParam(params, "h", String(Math.max(1, Math.round((h0 * w) / w0))));
  }
  return `${base}?${params.map(([k, v]) => (v === "" ? k : `${k}=${v}`)).join("&")}`;
}

/**
 * `srcset` for a resizable URL: one candidate per ladder width up to the URL's own `w` (that width included, never
 * larger), or `undefined` when the URL cannot be resized. The browser picks the candidate from the `sizes` the caller
 * gives `Img`.
 */
export function responsiveSrcSet(src: string | null | undefined, opts: ResizeOptions & { widths?: readonly number[] } = {}): string | undefined {
  if (!src) return undefined;
  const m = RESIZABLE.exec(src);
  if (!m) return undefined;
  const own = positiveInt(parseQuery(m[1] ?? "").find(([k]) => k === "w")?.[1]);
  const cap = Math.min(own ?? MAX_WIDTH, MAX_WIDTH * 2);
  const ladder = [...(opts.widths ?? SRCSET_WIDTHS)].filter((w) => w > 0 && w < cap).sort((a, b) => a - b);
  const widths = [...new Set([...ladder, cap])];
  const parts = widths.map((w) => {
    const url = resizeImageUrl(src, w, opts);
    return url ? `${url} ${w}w` : null;
  });
  return parts.every(Boolean) ? parts.join(", ") : undefined;
}

/**
 * True when classes restyle an image box from outside (any `aspect-*`, including the `aspect-auto` of a spanned
 * tile, or an object position such as `object-top` / `object-[center_20%]`). A shared component then leaves its CDN
 * photo uncropped (no `crop` / `ratio`), so the template's own box and focal point still show what they did. A
 * `col-span` alone keeps the box ratio (a wider card or a bigger square), so it does not count.
 */
export function restylesImageBox(className: string | null | undefined): boolean {
  return /aspect-|object-(?:top|bottom|left|right|center|\[)/.test(className ?? "");
}

/* ---------- `sizes` for grid layouts ---------- */

/** Tailwind breakpoints (px) the templates use. */
const BP = { sm: 640, md: 768, lg: 1024, xl: 1280 } as const;

export interface GridSizesInput {
  /** columns below `sm` (phones) */
  base: number;
  sm?: number;
  md?: number;
  lg?: number;
  xl?: number;
  /** gap between columns in px below `sm`, and from `sm` up (defaults: 12 / 20, i.e. `gap-3 sm:gap-5`) */
  gap?: number;
  gapSm?: number;
  /** extra px taken from each cell (card padding + borders around the image) */
  inset?: number;
  /** max width of the container in px (`.t-container`: 1280) */
  maxWidth?: number;
}

/** Tailwind spacing step (`gap-3`, `gap-x-2.5`) in px; `gap-px` is 1px. */
function spacingPx(step: string): number | null {
  if (step === "px") return 1;
  const n = Number(step);
  return Number.isFinite(n) && n >= 0 ? n * 4 : null;
}

/** Tailwind `max-w-*` container sizes (px). */
const MAX_W: Record<string, number> = { xs: 320, sm: 384, md: 448, lg: 512, xl: 576, "2xl": 672, "3xl": 768, "4xl": 896, "5xl": 1024, "6xl": 1152, "7xl": 1280 };

/**
 * Column counts and gaps that a caller's `className` sets on a grid, for `gridSizes`: `grid-cols-3` → base,
 * `sm:` / `md:` / `lg:` / `xl:grid-cols-N` → that breakpoint, `gap-N` / `gap-x-N` → `gap`, `sm:gap(-x)-N` → `gapSm`
 * (a column gap wins over a plain gap), and a plain `max-w-md` … `max-w-7xl` cap → `maxWidth` (the cap plus the
 * 64px container padding `gridSizes` takes off at that width). Only plain and single-breakpoint utilities count
 * (`max-sm:`, `rtl:`, `[&>…]:` rules restyle children, not the grid's columns). Merge the result over the component's
 * own defaults: tailwind-merge drops the component's utility of the same breakpoint, so the caller's value is the one
 * in effect.
 */
export function gridClassOverrides(className: string | null | undefined): Partial<GridSizesInput> {
  const out: Partial<GridSizesInput> = {};
  const gapX: { base?: number; sm?: number } = {};
  for (const token of (className ?? "").split(/\s+/)) {
    const cols = /^(?:(sm|md|lg|xl):)?grid-cols-(\d{1,2})$/.exec(token);
    if (cols) {
      const n = Number(cols[2]);
      if (n > 0) out[(cols[1] as "sm" | "md" | "lg" | "xl" | undefined) ?? "base"] = n;
      continue;
    }
    const cap = /^max-w-(\w+)$/.exec(token);
    if (cap && MAX_W[cap[1]]) {
      out.maxWidth = Math.min(MAX_W[cap[1]] + 64, 1280);
      continue;
    }
    const gap = /^(?:(sm):)?gap(-x)?-(px|\d{1,2}(?:\.5)?)!?$/.exec(token);
    if (gap) {
      const px = spacingPx(gap[3]);
      if (px == null) continue;
      const key = gap[1] ? "sm" : "base";
      if (gap[2]) gapX[key] = px;
      else if (key === "sm") out.gapSm = px;
      else out.gap = px;
    }
  }
  if (gapX.base != null) out.gap = gapX.base;
  if (gapX.sm != null) out.gapSm = gapX.sm;
  return out;
}

/**
 * `sizes` for an image filling one cell of a grid inside `.t-container` (max-width 80rem; padding 1rem, 1.5rem from
 * `sm`, 2rem from `lg`): one entry per breakpoint where the column count changes, plus a fixed px width once the
 * container stops growing.
 */
export function gridSizes(input: GridSizesInput): string {
  const maxWidth = input.maxWidth ?? 1280;
  const gapBase = input.gap ?? 12;
  const gapSm = input.gapSm ?? 20;
  const inset = input.inset ?? 0;
  const pad = (bp: number) => (bp >= BP.lg ? 64 : bp >= BP.sm ? 48 : 32);
  const steps: { min: number; cols: number }[] = [{ min: 0, cols: input.base }];
  for (const key of ["sm", "md", "lg", "xl"] as const) {
    const cols = input[key];
    if (cols && cols !== steps[steps.length - 1].cols) steps.push({ min: BP[key], cols });
  }
  const cell = (cols: number, min: number) => {
    const gaps = (cols - 1) * (min >= BP.sm ? gapSm : gapBase);
    const fixed = pad(min) + gaps + inset * cols;
    return { cols, fixed };
  };
  const out: string[] = [];
  const last = steps[steps.length - 1];
  // the container is capped: from its max width on, the cell has a fixed size
  if (maxWidth > last.min) {
    const { cols, fixed } = cell(last.cols, Math.max(last.min, BP.lg));
    out.push(`(min-width: ${maxWidth}px) ${Math.ceil((maxWidth - fixed) / cols)}px`);
  }
  for (let i = steps.length - 1; i >= 0; i--) {
    const s = steps[i];
    // padding changes at sm and lg even when the column count does not
    const bounds = [s.min, ...[BP.sm, BP.lg].filter((b) => b > s.min && (i === steps.length - 1 || b < steps[i + 1].min))].sort((a, b) => b - a);
    for (const min of bounds) {
      const { cols, fixed } = cell(s.cols, min);
      const len = cols === 1 ? `calc(100vw - ${fixed}px)` : `calc((100vw - ${fixed}px) / ${cols})`;
      out.push(min > 0 ? `(min-width: ${min}px) ${len}` : len);
    }
  }
  return out.join(", ");
}
