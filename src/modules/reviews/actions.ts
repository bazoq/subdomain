"use server";

/**
 * Storefront review actions (visitor side). Submit: page language -> zod -> honeypot + per-connection budget ->
 * reviews on? -> signed-in customer of THIS store -> per-customer budget -> visible product -> verified purchase ->
 * create, or edit the customer's existing review (back to PENDING). Nothing a visitor sends is public before an admin
 * approves it.
 */
import type { ZodError } from "zod";
import { db } from "@/server/db";
import { t, type Lang } from "@/lib/i18n";
import { fail, success, type ActionResult } from "@/lib/action-result";
import { currentLang, requireRequestTenant } from "@/server/site";
import { publicFailure, publicFormGuard, publicMessages } from "@/modules/shared/public-form";
import { rateLimit } from "@/server/rate-limit";
import { getCustomerSession } from "@/server/customer-auth/session";
import { getHiddenCategoryIds } from "@/modules/ecommerce/queries";
import { visibleProductWhere } from "@/modules/ecommerce/product-visibility";
import { revalidateTenantSoon } from "@/server/revalidate";
import type { TenantContext } from "@/server/tenant";
import { log, errorFields } from "@/lib/log";
import { REVIEW_RATE_LIMITS, reviewCustomerBucket, reviewsEnabled, type ReviewDTO, type ReviewStatusValue } from "./rules";
import { reviewInputSchema } from "./schema";
import { getApprovedReviews, verifiedOrderFor } from "./queries";
import { reviewMessages } from "./strings";

const str = (v: unknown) => (typeof v === "string" ? v : "");

function reviewsOn(tc: TenantContext): boolean {
  return reviewsEnabled(tc.category.modules, tc.settings.commerce);
}

function zodFailure(err: ZodError, lang: Lang): ActionResult<never> {
  const fields: Record<string, string> = {};
  for (const issue of err.issues) {
    const key = String(issue.path[0] ?? "");
    if (fields[key]) continue;
    if (key === "rating") fields.rating = t(reviewMessages.rating, lang);
    else if (key === "name") fields.name = t(reviewMessages.name, lang);
    else if (key === "title") fields.title = t(reviewMessages.title, lang);
    else if (key === "body") fields.body = t(reviewMessages.body, lang);
    else if (key === "productId") return fail(t(publicMessages.unavailable, lang));
  }
  return fail(t(publicMessages.fixFields, lang), fields);
}

/** `signIn` tells the form to switch to its "sign in to write a review" state (the session ended meanwhile). */
export type ReviewSubmitState = ActionResult & { signIn?: true };

export async function submitReview(_prev: ReviewSubmitState, fd: FormData): Promise<ReviewSubmitState> {
  const vLang = await currentLang();
  const parsed = reviewInputSchema.safeParse({
    productId: str(fd.get("productId")),
    rating: str(fd.get("rating")),
    name: str(fd.get("name")),
    title: str(fd.get("title")),
    body: str(fd.get("body")),
    website: str(fd.get("website")),
  });
  if (!parsed.success) return zodFailure(parsed.error, vLang);
  const d = parsed.data;

  const guard = await publicFormGuard({ ...REVIEW_RATE_LIMITS.ip, honeypot: d.website, honeypotMessage: t(reviewMessages.thanks, vLang) });
  if (!guard.ok) return guard.result;
  const { tc, lang } = guard;
  const tid = tc.tenant.id;
  if (!reviewsOn(tc)) return fail(t(reviewMessages.off, lang));

  try {
    const session = await getCustomerSession(tid);
    if (!session) return { ...fail(t(reviewMessages.signIn, lang)), signIn: true };
    const customerId = session.customer.id;

    let limited = false;
    try {
      limited = !(await rateLimit({ bucket: reviewCustomerBucket(customerId), ...REVIEW_RATE_LIMITS.customer, tenantId: tid })).ok;
    } catch (err) {
      // the limiter must never take the form down (the per-connection budget above still applies)
      log.error("review.ratelimit_unavailable", { tenantId: tid, ...errorFields(err) });
    }
    if (limited) return fail(t(reviewMessages.tooMany, lang));

    // only a product the shop shows (active, its category not paused)
    const hidden = await getHiddenCategoryIds(tid);
    const product = await db.product.findFirst({ where: { id: d.productId, tenantId: tid, isActive: true, AND: [visibleProductWhere(hidden)] }, select: { id: true } });
    if (!product) return fail(t(publicMessages.unavailable, lang));

    const orderId = await verifiedOrderFor(tid, customerId, product.id);
    const data = { name: d.name, rating: d.rating, title: d.title || null, body: d.body, status: "PENDING" as const, verified: Boolean(orderId), orderId };
    const existing = await db.productReview.findFirst({ where: { tenantId: tid, productId: product.id, customerId }, select: { id: true, status: true }, orderBy: { createdAt: "asc" } });
    if (existing) {
      // the edited text is a new review: it is dated now (createdAt = when the customer wrote what is shown)
      await db.productReview.update({ where: { id: existing.id }, data: { ...data, createdAt: new Date() } });
      // a published review went back to the queue: the product page drops it on its next visit
      if (existing.status === "APPROVED") revalidateTenantSoon(tid);
      return success(t(reviewMessages.updated, lang));
    }
    await db.productReview.create({ data: { tenantId: tid, productId: product.id, customerId, ...data }, select: { id: true } });
    // one review per customer per product (no unique index in the schema): two submits racing each other may both have
    // created a row. Every racer keeps the same one (the oldest), so exactly one survives whatever the interleaving.
    const mine = await db.productReview.findMany({ where: { tenantId: tid, productId: product.id, customerId }, select: { id: true }, orderBy: [{ createdAt: "asc" }, { id: "asc" }] });
    const extra = mine.slice(1).map((r) => r.id);
    if (extra.length) await db.productReview.deleteMany({ where: { tenantId: tid, id: { in: extra } } });
    log.info("review.submitted", { tenantId: tid, productId: product.id, verified: Boolean(orderId) });
    return success(t(reviewMessages.thanks, lang));
  } catch (err) {
    return publicFailure(lang, err);
  }
}

export type MyReviewState =
  | { signedIn: false }
  | { signedIn: true; name: string; review: { rating: number; title: string; body: string; status: ReviewStatusValue } | null };

/** The signed-in customer's own review of a product (any status), to prefill the form. Reads the session cookie. */
export async function loadMyReview(productId: string): Promise<MyReviewState> {
  if (typeof productId !== "string" || !productId || productId.length > 40) return { signedIn: false };
  const tc = await requireRequestTenant();
  const session = await getCustomerSession(tc.tenant.id);
  if (!session) return { signedIn: false };
  const row = await db.productReview.findFirst({
    where: { tenantId: tc.tenant.id, productId, customerId: session.customer.id },
    select: { rating: true, title: true, body: true, status: true },
    orderBy: { createdAt: "asc" },
  });
  return { signedIn: true, name: session.customer.name, review: row ? { rating: row.rating, title: row.title ?? "", body: row.body, status: row.status } : null };
}

/** "Show more" / "Verified purchases only" on the product page: one page of approved reviews. */
export async function loadReviews(productId: string, page: number, verifiedOnly: boolean): Promise<{ reviews: ReviewDTO[]; total: number } | null> {
  if (typeof productId !== "string" || !productId || productId.length > 40) return null;
  const tc = await requireRequestTenant();
  if (!reviewsOn(tc)) return null;
  return getApprovedReviews(tc.tenant.id, productId, Number(page) || 1, verifiedOnly === true);
}
