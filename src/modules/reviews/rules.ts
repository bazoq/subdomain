/**
 * Product reviews (workstream R): pure rules shared by the server actions, queries, UI and tests. Client-safe: no
 * Next / DB imports.
 *
 * Trust rules (Google's review-snippet policy and the owner's reputation):
 *  - only signed-in customers review, one review per customer per product (a second submit edits it);
 *  - every new or edited review waits for the store's approval (PENDING); only APPROVED reviews are shown, counted or
 *    put into structured data;
 *  - "Verified purchase" only when the review is linked to a DELIVERED order of the reviewer's account.
 */
import { z } from "zod";
import { cleanText } from "@/lib/clean-text";

export const REVIEW_STATUSES = ["PENDING", "APPROVED", "REJECTED"] as const;
export type ReviewStatusValue = (typeof REVIEW_STATUSES)[number];

export const REVIEW_LIMITS = {
  nameMin: 2,
  nameMax: 60,
  titleMax: 100,
  bodyMin: 20,
  bodyMax: 2000,
} as const;

/** Reviews per page on the product page (and per "Show more" step). */
export const REVIEWS_PAGE_SIZE = 6;
/** Pages a visitor can load with "Show more" (keeps the public read bounded). */
export const REVIEWS_MAX_PAGE = 50;
/** Review items put into the product's JSON-LD (Google reads a handful; the rating summary carries the rest). */
export const JSON_LD_REVIEWS = 5;

/**
 * Submit budgets: per connection (shared by every product of the store) and per customer account. Edits count too,
 * so a customer cannot flip a review back and forth to flood the moderation queue.
 */
export const REVIEW_RATE_LIMITS = {
  ip: { bucket: "review:ip", limit: 10, windowSec: 3600 },
  customer: { limit: 6, windowSec: 3600 },
} as const;
export const reviewCustomerBucket = (customerId: string) => `review:customer:${customerId}`;

/** Form keys → field error keys; the messages are localized by the action (strings.ts). */
export const reviewInputSchema = z.object({
  productId: z.string().trim().min(1).max(40),
  rating: z.coerce.number().int().min(1).max(5),
  name: z
    .string()
    .transform((s) => cleanText(s))
    .pipe(z.string().min(REVIEW_LIMITS.nameMin).max(REVIEW_LIMITS.nameMax)),
  title: z
    .string()
    .optional()
    .transform((s) => cleanText(s ?? ""))
    .pipe(z.string().max(REVIEW_LIMITS.titleMax)),
  body: z
    .string()
    .transform((s) => cleanText(s, { multiline: true }))
    .pipe(z.string().min(REVIEW_LIMITS.bodyMin).max(REVIEW_LIMITS.bodyMax)),
  /** honeypot: must stay empty */
  website: z.string().max(200).optional(),
});
export type ReviewInput = z.infer<typeof reviewInputSchema>;

/** A public (APPROVED) review as the storefront shows it. Plain text only; React escapes it on render. */
export interface ReviewDTO {
  id: string;
  name: string;
  rating: number;
  title: string | null;
  body: string;
  verified: boolean;
  /** ISO date of the review (its last edit counts: an edited review was approved again) */
  date: string;
}

export type RatingHistogram = Record<1 | 2 | 3 | 4 | 5, number>;

export interface RatingSummary {
  /** average of the approved ratings, rounded to one decimal; 0 when there are none */
  average: number;
  count: number;
  /** approved reviews linked to a delivered order */
  verified: number;
  histogram: RatingHistogram;
}

export const EMPTY_SUMMARY: RatingSummary = { average: 0, count: 0, verified: 0, histogram: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 } };

/** Rating summary from per-rating counts (a `groupBy` over APPROVED reviews). Ratings outside 1–5 are ignored. */
export function ratingSummary(groups: readonly { rating: number; count: number; verified?: boolean }[]): RatingSummary {
  const histogram: RatingHistogram = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  let count = 0;
  let total = 0;
  let verified = 0;
  for (const g of groups) {
    if (!Number.isInteger(g.rating) || g.rating < 1 || g.rating > 5 || !(g.count > 0)) continue;
    histogram[g.rating as 1 | 2 | 3 | 4 | 5] += g.count;
    count += g.count;
    total += g.rating * g.count;
    if (g.verified) verified += g.count;
  }
  return { average: count ? Math.round((total / count) * 10) / 10 : 0, count, verified, histogram };
}

/** Share of one star level, 0–100 (whole percent), for the histogram bars. */
export function histogramPercent(summary: RatingSummary, stars: 1 | 2 | 3 | 4 | 5): number {
  return summary.count ? Math.round((summary.histogram[stars] / summary.count) * 100) : 0;
}

/**
 * Moderation: what an admin action does to a review, and whether the public pages change (the product page shows
 * APPROVED reviews only, so only a change into or out of APPROVED needs the store's pages refreshed).
 */
export function moderationChangesPublic(from: ReviewStatusValue, to: ReviewStatusValue | "DELETED"): boolean {
  return from !== to && (from === "APPROVED" || to === "APPROVED");
}

/**
 * Whether a store takes and shows product reviews: shops only, and never pharmacies (customer testimonials about
 * medicines are not allowed in medicine promotion), and the owner can turn them off (Settings › Store).
 */
export function reviewsEnabled(modules: readonly string[], commerce: { reviews?: boolean } | undefined): boolean {
  return modules.includes("ecommerce") && !modules.includes("medical") && commerce?.reviews !== false;
}

/** "?review=1" (sign-in round trip) or "#write-review" (account order page) open the review form on the product page. */
export const WRITE_REVIEW_HASH = "write-review";
export const WRITE_REVIEW_PARAM = "review";

const ARABIC_SCRIPT = /[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF]/;
const LATIN = /[A-Za-z\u00C0-\u024F]/;

/**
 * Language of a customer's text by its script: "ur" (Arabic script) or "en" (Latin, Roman Urdu included); undefined
 * without letters. Reviews are shown as written on both language pages, so each name / title / body carries its own
 * `lang` and screen readers read it with the right voice.
 */
export function scriptLang(text: string | null | undefined): "ur" | "en" | undefined {
  let arabic = 0;
  let latin = 0;
  for (const ch of text ?? "") {
    if (ARABIC_SCRIPT.test(ch)) arabic++;
    else if (LATIN.test(ch)) latin++;
  }
  if (!arabic && !latin) return undefined;
  return arabic >= latin ? "ur" : "en";
}
