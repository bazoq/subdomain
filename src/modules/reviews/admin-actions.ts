"use server";

/**
 * Review moderation (tenant admin). Approve / reject: every admin role (it is content moderation, like the inbox).
 * Delete: OWNER / ADMIN only (rejecting keeps the record; deleting it cannot be undone).
 * Every action writes the audit log. When what the product page shows changes (into or out of APPROVED), the
 * store's cached pages are refreshed (rating summary, list and JSON-LD); otherwise only the admin page re-renders.
 */
import { db, dbErrorMessage } from "@/server/db";
import { requireRole, requireTenantAdminAction } from "@/server/auth/guards";
import { audit } from "@/server/audit";
import { refreshAdmin, revalidateTenant } from "@/server/revalidate";
import { fail, success, type ActionResult } from "@/lib/action-result";
import { moderationChangesPublic, type ReviewStatusValue } from "./rules";

const TARGETS = { APPROVED: "review.approve", REJECTED: "review.reject" } as const;

export async function moderateReview(id: string, status: string): Promise<ActionResult> {
  try {
    const ctx = await requireTenantAdminAction();
    if (typeof id !== "string" || !id || id.length > 40) return fail("Review not found.");
    if (status !== "APPROVED" && status !== "REJECTED") return fail("Choose approve or reject.");
    const tid = ctx.tenant.id;
    const review = await db.productReview.findFirst({ where: { id, tenantId: tid }, select: { id: true, status: true, productId: true, rating: true } });
    if (!review) return fail("Review not found.");
    if (review.status === status) return success(status === "APPROVED" ? "Already published." : "Already rejected.");
    await db.productReview.update({ where: { id: review.id }, data: { status } });
    await audit({
      tenantId: tid,
      actorKind: "TENANT",
      actorId: ctx.user.id,
      actorName: ctx.user.name,
      action: TARGETS[status],
      entity: "ProductReview",
      entityId: review.id,
      meta: { productId: review.productId, rating: review.rating, from: review.status, to: status },
    });
    if (moderationChangesPublic(review.status as ReviewStatusValue, status)) revalidateTenant(tid);
    else refreshAdmin();
    return success(status === "APPROVED" ? "Review published." : "Review rejected. It is not shown on the website.");
  } catch (e) {
    return fail(dbErrorMessage(e));
  }
}

export async function deleteReview(id: string): Promise<ActionResult> {
  try {
    const ctx = await requireTenantAdminAction();
    requireRole(ctx.user, ["OWNER", "ADMIN"]);
    if (typeof id !== "string" || !id || id.length > 40) return fail("Review not found.");
    const tid = ctx.tenant.id;
    const review = await db.productReview.findFirst({ where: { id, tenantId: tid }, select: { id: true, status: true, productId: true, rating: true } });
    if (!review) return fail("Review not found.");
    await db.productReview.delete({ where: { id: review.id } });
    await audit({
      tenantId: tid,
      actorKind: "TENANT",
      actorId: ctx.user.id,
      actorName: ctx.user.name,
      action: "review.delete",
      entity: "ProductReview",
      entityId: review.id,
      meta: { productId: review.productId, rating: review.rating, status: review.status },
    });
    if (moderationChangesPublic(review.status as ReviewStatusValue, "DELETED")) revalidateTenant(tid);
    else refreshAdmin();
    return success("Review deleted.");
  } catch (e) {
    return fail(dbErrorMessage(e));
  }
}
