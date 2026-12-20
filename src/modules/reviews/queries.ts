import "server-only";
import { cache } from "react";
import { unstable_cache } from "next/cache";
import { db } from "@/server/db";
import { tenantTag } from "@/server/revalidate";
import { CACHE_EPOCH, TENANT_CACHE_TTL_SECONDS } from "@/server/cache-policy";
import { ORDER_LINK_PURPOSES, orderIdFromLinkKey } from "@/server/customer-auth/constants";
import { REVIEWS_MAX_PAGE, REVIEWS_PAGE_SIZE, ratingSummary, type RatingSummary, type ReviewDTO } from "./rules";

/**
 * Review reads. The product page is ISR: these run while the page renders (no cookies), the result is part of the
 * cached page, and a moderation action that changes what is public expires the tenant tag (revalidateTenant).
 * React `cache` dedupes calls within one render (generateMetadata + page + JSON-LD).
 */

const approvedWhere = (tenantId: string, productId: string, verifiedOnly = false) => ({
  tenantId,
  productId,
  status: "APPROVED" as const,
  ...(verifiedOnly ? { verified: true } : {}),
});

const reviewSelect = { id: true, name: true, rating: true, title: true, body: true, verified: true, createdAt: true } as const;

type ReviewRow = { id: string; name: string; rating: number; title: string | null; body: string; verified: boolean; createdAt: Date };

/**
 * The review date is `createdAt` = when the customer wrote it: an edit by the customer moves it (actions.ts), while
 * moderation (which bumps `updatedAt`) does not.
 */
export function toReviewDTO(r: ReviewRow): ReviewDTO {
  return { id: r.id, name: r.name, rating: r.rating, title: r.title || null, body: r.body, verified: r.verified, date: r.createdAt.toISOString() };
}

/** Average (one decimal), count and 5→1 histogram of the APPROVED reviews of a product. */
export const getReviewSummary = cache(async (tenantId: string, productId: string): Promise<RatingSummary> => {
  const groups = await db.productReview.groupBy({ by: ["rating", "verified"], where: approvedWhere(tenantId, productId), _count: { _all: true } });
  return ratingSummary(groups.map((g) => ({ rating: g.rating, count: g._count._all, verified: g.verified })));
});

/** Average (one decimal) and count of a product's APPROVED reviews, as shown on a product card. */
export interface CardRating {
  average: number;
  count: number;
}

async function queryRatingRows(tenantId: string): Promise<[string, number, number][]> {
  const groups = await db.productReview.groupBy({ by: ["productId", "rating"], where: { tenantId, status: "APPROVED" }, _count: { _all: true } });
  const byProduct = new Map<string, { rating: number; count: number }[]>();
  for (const g of groups) byProduct.set(g.productId, [...(byProduct.get(g.productId) ?? []), { rating: g.rating, count: g._count._all }]);
  return [...byProduct].map(([id, rows]) => {
    const sum = ratingSummary(rows);
    return [id, sum.average, sum.count] as [string, number, number];
  }).filter((r) => r[2] > 0);
}

/**
 * The store's product ratings for cards (home rows, /shop, category pages): productId → average + count, the same
 * figures as the product page (ratingSummary). One grouped read for the whole store, kept in the tagged data cache
 * (tenant tag: a moderation action that changes what is public expires it, see revalidateTenant), so the dynamic
 * /shop listing does not pay a database round trip for it. React `cache` shares it between the cards of one render.
 */
export const getRatingIndex = cache(async (tenantId: string): Promise<Map<string, CardRating>> => {
  const cached = unstable_cache(queryRatingRows, ["product-rating-index", CACHE_EPOCH], { tags: [tenantTag(tenantId)], revalidate: TENANT_CACHE_TTL_SECONDS });
  const rows = await cached(tenantId);
  return new Map(rows.map(([id, average, count]) => [id, { average, count }]));
});

/** One page of APPROVED reviews, newest first (optionally verified purchases only). */
export const getApprovedReviews = cache(async (tenantId: string, productId: string, page = 1, verifiedOnly = false): Promise<{ reviews: ReviewDTO[]; total: number }> => {
  const p = Math.min(REVIEWS_MAX_PAGE, Math.max(1, Math.trunc(page) || 1));
  const where = approvedWhere(tenantId, productId, verifiedOnly);
  const [rows, total] = await Promise.all([
    db.productReview.findMany({ where, select: reviewSelect, orderBy: [{ createdAt: "desc" }, { id: "desc" }], take: REVIEWS_PAGE_SIZE, skip: (p - 1) * REVIEWS_PAGE_SIZE }),
    db.productReview.count({ where }),
  ]);
  return { reviews: rows.map(toReviewDTO), total };
});

/**
 * The DELIVERED order that makes a review a "Verified purchase": an order LINKED to the customer's account (placed
 * while signed in, or claimed with its number + phone; see customer-auth/orders.ts) that contains the product. Guest
 * orders with the same phone do not count: registration does not prove the phone. Newest delivered order wins.
 */
export async function verifiedOrderFor(tenantId: string, customerId: string, productId: string): Promise<string | null> {
  const links = await db.customerToken.findMany({
    where: { tenantId, customerId, purpose: { in: [...ORDER_LINK_PURPOSES] } },
    select: { tokenHash: true },
  });
  const ids = links.map((l) => orderIdFromLinkKey(l.tokenHash)).filter((id): id is string => Boolean(id));
  if (!ids.length) return null;
  const order = await db.order.findFirst({
    where: { tenantId, id: { in: ids }, status: "DELIVERED", items: { some: { productId } } },
    select: { id: true },
    orderBy: [{ updatedAt: "desc" }, { id: "desc" }],
  });
  return order?.id ?? null;
}
