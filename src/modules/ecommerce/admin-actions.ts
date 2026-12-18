"use server";

/**
 * Ecommerce admin server actions added by workstream C4. C1 owns actions.ts; where it already has the logic (order
 * status state machine, stock restore, coupon release) these actions call its exports instead of re-implementing it.
 *
 *  - categories: saveCategory (all fields: nesting, intro text, SEO), setCategoryActive, moveCategory,
 *    deleteCategoryMoveProducts
 *  - products:   duplicateProduct, bulkUpdateProducts
 *  - orders:     changeOrderStatus (C1 updateOrderStatus + payment follow-ups + customer e-mail)
 *  - payments:   verifyPayment, rejectPayment, recordPayment, refundPayment. Each one updates Payment rows, then calls
 *                `syncOrderPayment` in the same transaction (Order.amountPaid / paymentStatus are never set by hand),
 *                then writes the audit log and revalidates.
 *
 * Every query is scoped by the tenant of the signed-in staff member (requireTenantAdminAction), never by the input.
 */
import { db, isUniqueViolation, json, type DbOrTx } from "@/server/db";
import { revalidateTenant } from "@/server/revalidate";
import { AuthError, requireRole, requireTenantAdminAction, type TenantAdminContext } from "@/server/auth/guards";
import { audit } from "@/server/audit";
import { replyWhatsAppLink, sendEmail } from "@/server/notify";
import { syncOrderPayment } from "@/server/payments/ledger";
import { isManualMethod, paymentMethodLabel } from "@/server/payments/types";
import { fail, fromZod, success, type ActionResult } from "@/lib/action-result";
import { errorFields, log } from "@/lib/log";
import { formatPKR } from "@/lib/utils";
import { isLang, type Lang } from "@/lib/i18n";
import { updateOrderStatus } from "./actions";
import { asLocalized, asTimeline } from "./mappers";
import { orderLabel } from "./pricing";
import { orderToken } from "./order-token";
import { orderStatusSchema } from "./schemas";
import { bulkProductsSchema, categoryFormSchema, categorySeoJson, recordPaymentSchema, refundPaymentSchema, rejectPaymentSchema, type RecordableMethod } from "./admin-schemas";
import { ADVANCE_GATED_STATUSES, advanceBlocks, advanceGuardMessage, copySlug, customerOrderMessage, orderMoney, recordedKind, statusEmail } from "./admin-helpers";
import { descendantIds, parentProblem, reorderSiblings } from "./category-tree";
import { STOCK_RELEASING_STATUSES, type OrderStatusValue } from "./types";

const FIX = "Please fix the highlighted fields.";

function adminAudit(ctx: TenantAdminContext, action: string, entity: string, entityId?: string, meta?: Record<string, unknown>) {
  return audit({ tenantId: ctx.tenant.id, actorKind: "TENANT", actorId: ctx.user.id, actorName: ctx.user.name, action, entity, entityId, meta });
}

function failFrom(e: unknown, what: string): ActionResult<never> {
  if (e instanceof AuthError) return fail(e.message);
  log.error(`admin.${what}_failed`, errorFields(e));
  return fail("Something went wrong while saving. Please try again.");
}

const methodLabel = (m: string) => (m === "COD" ? "cash" : paymentMethodLabel(m, "en"));

/* ═══════════════════════════════ categories ═══════════════════════════════ */

/**
 * Create / update a category with every field the admin form has: EN/UR name, slug, parent (any depth up to
 * MAX_CATEGORY_DEPTH, never under itself or its own sub-categories), image, sort order, visibility, EN/UR intro text and
 * SEO title / description. A new category with sort order 0 goes to the end of its siblings.
 */
export async function saveCategory(id: string | null, input: unknown): Promise<ActionResult<{ id: string }>> {
  try {
    const ctx = await requireTenantAdminAction();
    const parsed = categoryFormSchema.safeParse(input);
    if (!parsed.success) return fromZod(parsed.error);
    const d = parsed.data;
    const tid = ctx.tenant.id;
    const rows = await db.productCategory.findMany({ where: { tenantId: tid }, select: { id: true, parentId: true, sortOrder: true, isActive: true, slug: true } });
    if (id && !rows.some((r) => r.id === id)) return fail("Category not found. It may have been deleted.");
    if (rows.some((r) => r.slug === d.slug && r.id !== id)) return fail(FIX, { slug: "Another category already uses this slug." });
    const problem = parentProblem(rows, id, d.parentId);
    if (problem) return fail(FIX, { parentId: problem });

    let sortOrder = d.sortOrder;
    if (!id && sortOrder === 0) {
      const siblings = rows.filter((r) => (r.parentId ?? null) === (d.parentId ?? null));
      sortOrder = siblings.length ? Math.min(9999, Math.max(...siblings.map((s) => s.sortOrder)) + 1) : 0;
    }
    const data = {
      name: json(d.name.ur?.trim() ? { en: d.name.en.trim(), ur: d.name.ur.trim() } : { en: d.name.en.trim() }),
      slug: d.slug,
      parentId: d.parentId,
      imageUrl: d.imageUrl || null,
      sortOrder,
      isActive: d.isActive,
      description: json(d.description),
      seo: json(categorySeoJson(d)),
    };
    const row = id ? await db.productCategory.update({ where: { id }, data, select: { id: true } }) : await db.productCategory.create({ data: { ...data, tenantId: tid }, select: { id: true } });
    await adminAudit(ctx, id ? "product_category.update" : "product_category.create", "ProductCategory", row.id, { slug: d.slug, parentId: d.parentId, isActive: d.isActive });
    revalidateTenant(tid);
    return success(id ? "Category saved." : "Category added.", { id: row.id });
  } catch (e) {
    if (isUniqueViolation(e)) return fail(FIX, { slug: "Another category already uses this slug. Choose a different one." });
    return failFrom(e, "category_save");
  }
}

/** Pause / resume a category. A paused category hides its whole branch (sub-categories too) from the storefront. */
export async function setCategoryActive(id: string, active: boolean): Promise<ActionResult<{ hiddenBelow: number }>> {
  try {
    const ctx = await requireTenantAdminAction();
    const tid = ctx.tenant.id;
    const rows = await db.productCategory.findMany({ where: { tenantId: tid }, select: { id: true, parentId: true, sortOrder: true } });
    if (!rows.some((r) => r.id === id)) return fail("Category not found.");
    await db.productCategory.updateMany({ where: { id, tenantId: tid }, data: { isActive: !!active } });
    const branch = descendantIds(rows, id);
    const below = branch.size;
    const products = await db.product.count({ where: { tenantId: tid, categoryId: { in: [id, ...branch] } } });
    await adminAudit(ctx, active ? "product_category.resume" : "product_category.pause", "ProductCategory", id, { subCategories: below, products });
    revalidateTenant(tid);
    const sub = below ? ` and its ${below} sub-categor${below === 1 ? "y" : "ies"} are` : " is";
    // pause: say how many products leave the store (owner rule 12-18: paused category = its products hidden everywhere)
    const items = !active && products ? ` Its ${products} product${products === 1 ? "" : "s"}${below ? " (including sub-categories)" : ""} ${products === 1 ? "is" : "are"} hidden too (shop, search, product pages, sitemap, feeds, checkout).` : "";
    return success(
      active ? `Category is visible in the shop again${below ? " (sub-categories that are themselves paused stay hidden)" : ""}.` : `Category paused: it${sub} hidden from the store.${items}`,
      { hiddenBelow: active ? 0 : below },
    );
  } catch (e) {
    return failFrom(e, "category_pause");
  }
}

/** Move a category one place up / down among its siblings (siblings are renumbered 0..n-1). */
export async function moveCategory(id: string, direction: "up" | "down"): Promise<ActionResult> {
  try {
    const ctx = await requireTenantAdminAction();
    if (direction !== "up" && direction !== "down") return fail("Invalid direction.");
    const tid = ctx.tenant.id;
    const rows = await db.productCategory.findMany({ where: { tenantId: tid }, select: { id: true, parentId: true, sortOrder: true } });
    if (!rows.some((r) => r.id === id)) return fail("Category not found.");
    const changes = reorderSiblings(rows, id, direction);
    if (!changes.length) return success("Already at the " + (direction === "up" ? "top." : "bottom."));
    await db.$transaction(changes.map((c) => db.productCategory.updateMany({ where: { id: c.id, tenantId: tid }, data: { sortOrder: c.sortOrder } })));
    await adminAudit(ctx, "product_category.reorder", "ProductCategory", id, { direction });
    revalidateTenant(tid);
    return success(direction === "up" ? "Moved up." : "Moved down.");
  } catch (e) {
    return failFrom(e, "category_move");
  }
}

/**
 * Delete a category. Its products move to `moveTo` (another category) or become uncategorised (null); its direct
 * sub-categories move up one level (to the deleted category's parent), so nothing below it is lost.
 */
export async function deleteCategoryMoveProducts(id: string, moveTo: string | null): Promise<ActionResult<{ products: number; subCategories: number }>> {
  try {
    const ctx = await requireTenantAdminAction();
    const tid = ctx.tenant.id;
    const target = moveTo || null;
    const rows = await db.productCategory.findMany({ where: { tenantId: tid }, select: { id: true, parentId: true, name: true } });
    const self = rows.find((r) => r.id === id);
    if (!self) return fail("Category not found. It may have been deleted already.");
    if (target === id) return fail(FIX, { moveTo: "Choose a different category (this one is being deleted)." });
    const targetRow = target ? rows.find((r) => r.id === target) : null;
    if (target && !targetRow) return fail(FIX, { moveTo: "Target category not found." });

    const result = await db.$transaction(async (tx) => {
      const moved = await tx.product.updateMany({ where: { tenantId: tid, categoryId: id }, data: { categoryId: target } });
      const lifted = await tx.productCategory.updateMany({ where: { tenantId: tid, parentId: id }, data: { parentId: self.parentId } });
      const del = await tx.productCategory.deleteMany({ where: { id, tenantId: tid } });
      return { products: moved.count, subCategories: lifted.count, deleted: del.count };
    });
    if (!result.deleted) return fail("Category not found. It may have been deleted already.");
    const name = asLocalized(self.name).en || "category";
    await adminAudit(ctx, "product_category.delete", "ProductCategory", id, { name, products: result.products, movedTo: target, subCategories: result.subCategories });
    revalidateTenant(tid);
    const where = targetRow ? `moved to "${asLocalized(targetRow.name).en}"` : "now uncategorised";
    const parts = [`"${name}" deleted.`, result.products ? `${result.products} product${result.products === 1 ? " is" : "s are"} ${where}.` : "", result.subCategories ? `${result.subCategories} sub-categor${result.subCategories === 1 ? "y" : "ies"} moved up one level.` : ""];
    return success(parts.filter(Boolean).join(" "), { products: result.products, subCategories: result.subCategories });
  } catch (e) {
    return failFrom(e, "category_delete");
  }
}

/* ═══════════════════════════════ products ═══════════════════════════════ */

/**
 * Copy a product (all fields, images, specs, SEO, payment rules and variants) as a HIDDEN draft named "… (copy)" with a
 * free "-copy" slug, stock 0 and no SKU, so the owner can adjust it before it goes live.
 */
export async function duplicateProduct(id: string): Promise<ActionResult<{ id: string }>> {
  try {
    const ctx = await requireTenantAdminAction();
    const tid = ctx.tenant.id;
    const p = await db.product.findFirst({ where: { id, tenantId: tid }, include: { variants: { orderBy: { id: "asc" } } } });
    if (!p) return fail("Product not found.");
    const base = p.slug.replace(/-copy(?:-\d+)?$/, "");
    const taken = new Set((await db.product.findMany({ where: { tenantId: tid, slug: { startsWith: `${base}-copy` } }, select: { slug: true } })).map((r) => r.slug));
    const slug = copySlug(p.slug, taken);
    const name = asLocalized(p.name);
    const count = await db.product.count({ where: { tenantId: tid } });
    const copy = await db.product.create({
      data: {
        tenantId: tid,
        categoryId: p.categoryId,
        slug,
        name: json({ en: `${name.en} (copy)`.slice(0, 200), ...(name.ur ? { ur: `${name.ur} (کاپی)` } : {}) }),
        description: json(p.description),
        shortDesc: json(p.shortDesc),
        price: p.price,
        comparePrice: p.comparePrice,
        costPrice: p.costPrice,
        sku: null,
        stock: 0,
        trackStock: p.trackStock,
        images: p.images,
        attributes: json(p.attributes),
        tags: p.tags,
        isFeatured: false,
        isActive: false,
        sortOrder: count,
        requiresPrescription: p.requiresPrescription,
        genericName: p.genericName,
        manufacturer: p.manufacturer,
        dosageForm: p.dosageForm,
        strength: p.strength,
        seo: json(p.seo),
        codAllowed: p.codAllowed,
        madeToOrder: p.madeToOrder,
        leadTimeDays: p.leadTimeDays,
        advanceType: p.advanceType,
        advanceValue: p.advanceValue,
        variants: { create: p.variants.map((v) => ({ tenantId: tid, name: v.name, options: json(v.options), price: v.price, sku: null, stock: 0, imageUrl: v.imageUrl, isActive: v.isActive })) },
      },
      select: { id: true },
    });
    await adminAudit(ctx, "product.duplicate", "Product", copy.id, { from: p.id, slug });
    // the copy is hidden: nothing public changes, the admin pages are dynamic
    return success("Copy created as a hidden draft. Check the name, slug, stock and photos, then switch it on.", { id: copy.id });
  } catch (e) {
    if (isUniqueViolation(e)) return fail("Could not create a free slug for the copy. Try again.");
    return failFrom(e, "product_duplicate");
  }
}

/**
 * Bulk actions on the products list: activate / deactivate, move to a category (or uncategorised), delete. Delete keeps
 * products that appear in past orders (they are archived = hidden, like the single delete) so order history stays intact.
 */
export async function bulkUpdateProducts(input: unknown): Promise<ActionResult<{ changed: number; archived: number; deleted: number }>> {
  try {
    const ctx = await requireTenantAdminAction();
    const parsed = bulkProductsSchema.safeParse(input);
    if (!parsed.success) return fromZod(parsed.error);
    const { ids, op, categoryId } = parsed.data;
    const tid = ctx.tenant.id;
    const where = { tenantId: tid, id: { in: Array.from(new Set(ids)) } };
    let changed = 0;
    let archived = 0;
    let deleted = 0;
    let message = "";
    if (op === "activate" || op === "deactivate") {
      changed = (await db.product.updateMany({ where, data: { isActive: op === "activate" } })).count;
      message = `${changed} product${changed === 1 ? "" : "s"} ${op === "activate" ? "now visible in the shop" : "hidden from the shop"}.`;
    } else if (op === "move") {
      let label = "Uncategorised";
      if (categoryId) {
        const cat = await db.productCategory.findFirst({ where: { id: categoryId, tenantId: tid }, select: { name: true } });
        if (!cat) return fail(FIX, { categoryId: "Category not found." });
        label = asLocalized(cat.name).en;
      }
      changed = (await db.product.updateMany({ where, data: { categoryId } })).count;
      message = `${changed} product${changed === 1 ? "" : "s"} moved to ${label}.`;
    } else {
      const used = await db.orderItem.groupBy({ by: ["productId"], where: { tenantId: tid, productId: { in: where.id.in } } });
      const keep = used.map((u) => u.productId).filter((x): x is string => !!x);
      const toDelete = where.id.in.filter((x) => !keep.includes(x));
      const result = await db.$transaction(async (tx) => ({
        archived: keep.length ? (await tx.product.updateMany({ where: { tenantId: tid, id: { in: keep } }, data: { isActive: false, isFeatured: false } })).count : 0,
        deleted: toDelete.length ? (await tx.product.deleteMany({ where: { tenantId: tid, id: { in: toDelete } } })).count : 0,
      }));
      archived = result.archived;
      deleted = result.deleted;
      changed = archived + deleted;
      message = [deleted ? `${deleted} product${deleted === 1 ? "" : "s"} deleted.` : "", archived ? `${archived} product${archived === 1 ? " is" : "s are"} part of past orders, so ${archived === 1 ? "it was" : "they were"} hidden instead (order history kept).` : ""].filter(Boolean).join(" ");
    }
    await adminAudit(ctx, `product.bulk_${op}`, "Product", undefined, { count: ids.length, changed, archived, deleted, categoryId: op === "move" ? categoryId : undefined });
    revalidateTenant(tid);
    return success(message || "Nothing changed.", { changed, archived, deleted });
  } catch (e) {
    return failFrom(e, "product_bulk");
  }
}

/* ═══════════════════════════════ orders ═══════════════════════════════ */

const OPEN_STATES = ["PENDING", "PENDING_VERIFICATION"] as const;

function proto(host: string) {
  return host.includes("localhost") ? "http" : "https";
}

/** Tokenised customer order page. */
function trackUrlFor(ctx: TenantAdminContext, number: number): string {
  return `${proto(ctx.host)}://${ctx.host}/order/${number}?t=${orderToken("shop", ctx.tenant.id, number)}`;
}

function timelineNote(timeline: unknown, status: string, note: string) {
  const list = asTimeline(timeline);
  list.push({ status, at: new Date().toISOString(), note });
  return json(list);
}

/**
 * After any payment change: keep the EXPECTED (status PENDING) rows in line with the money already received, so the
 * customer's order page never asks for money that is no longer due.
 *  - the up-front placeholders (non-COD, PENDING) are cancelled once the advance is covered;
 *  - the cash-on-delivery placeholder is resized to what is left (cancelled at 0).
 * Rows the customer reported as paid (PENDING_VERIFICATION) are never touched: staff verify or reject them.
 */
async function reconcileExpected(tx: DbOrTx, tenantId: string, orderId: string) {
  // Order.amountPaid must reflect the row the caller just changed before the expected amounts are derived from it
  await syncOrderPayment(tx, tenantId, orderId);
  const order = await tx.order.findFirst({ where: { id: orderId, tenantId }, select: { total: true, advanceDue: true, amountPaid: true, status: true } });
  if (!order) return null;
  const money = orderMoney(order);
  const open = await tx.payment.findMany({ where: { orderId, tenantId, status: "PENDING", kind: { not: "REFUND" } }, orderBy: { createdAt: "asc" }, select: { id: true, method: true, amount: true } });
  const closed = STOCK_RELEASING_STATUSES.includes(order.status as OrderStatusValue);
  const cancel = (ids: string[]) => (ids.length ? tx.payment.updateMany({ where: { tenantId, id: { in: ids } }, data: { status: "CANCELLED" } }) : null);
  // up-front placeholders: one is kept while part of the advance is still due, never asking for more than that part
  const prepay = open.filter((p) => p.method !== "COD");
  if (closed || money.advanceOutstanding === 0) await cancel(prepay.map((p) => p.id));
  else if (prepay.length) {
    const [first, ...rest] = prepay;
    if (first.amount > money.advanceOutstanding) await tx.payment.updateMany({ where: { id: first.id, tenantId }, data: { amount: money.advanceOutstanding } });
    await cancel(rest.map((p) => p.id));
  }
  // cash on delivery placeholder: what is left after the advance
  const codLeft = closed ? 0 : Math.max(0, money.balance - money.advanceOutstanding);
  const cod = open.filter((p) => p.method === "COD");
  if (cod.length) {
    const [first, ...rest] = cod;
    if (codLeft > 0) {
      if (first.amount !== codLeft) await tx.payment.updateMany({ where: { id: first.id, tenantId }, data: { amount: codLeft, ...(money.paid > 0 ? { kind: "BALANCE" as const } : {}) } });
      await cancel(rest.map((p) => p.id));
    } else await cancel(cod.map((p) => p.id));
  }
  return syncOrderPayment(tx, tenantId, orderId);
}

export interface StatusChangeData {
  status: OrderStatusValue;
  /** the customer got an e-mail about the change */
  emailed: boolean;
  /** WhatsApp message to the customer with the new status and the balance */
  whatsappUrl: string | null;
}

/**
 * Change an order's status (or add a timeline note) through C1's `updateOrderStatus` (allowed transitions, optimistic
 * concurrency, stock + coupon released exactly once), then:
 *  - CANCELLED / RETURNED: payments still awaited (PENDING) are cancelled; money already received stays recorded and
 *    is refunded with refundPayment;
 *  - DELIVERED with `collectCash`: the remaining balance is recorded as cash received (COD row PAID);
 *  - `notify` (default on): the customer gets an e-mail when they gave one and e-mail sending is configured.
 * Advance guard: PROCESSING / SHIPPED are refused while the up-front payment (Order.advanceDue) is not fully received,
 * unless `allowWithoutAdvance` is sent (the admin confirmed "continue anyway" in the UI; the override is audited).
 * The result carries a WhatsApp link with the same message, which the admin can always send.
 */
export async function changeOrderStatus(id: string, status: string, note?: string, opts: { collectCash?: boolean; notify?: boolean; allowWithoutAdvance?: boolean } = {}): Promise<ActionResult<StatusChangeData>> {
  try {
    const ctx = await requireTenantAdminAction();
    const s = orderStatusSchema.safeParse(status);
    if (!s.success) return fail("Invalid status.");
    let advanceOverridden = 0;
    if (ADVANCE_GATED_STATUSES.includes(s.data)) {
      const cur = await db.order.findFirst({ where: { id, tenantId: ctx.tenant.id }, select: { status: true, total: true, amountPaid: true, advanceDue: true } });
      if (!cur) return fail("Order not found.");
      const missing = advanceBlocks({ ...cur, status: cur.status as OrderStatusValue }, s.data);
      if (missing > 0 && opts.allowWithoutAdvance !== true) return fail(advanceGuardMessage(missing));
      advanceOverridden = missing;
    }
    const res = await updateOrderStatus(id, s.data, note);
    if (!res.ok) return res;
    const next = res.data?.status ?? s.data;
    const tid = ctx.tenant.id;
    const extra: string[] = [];
    if (advanceOverridden > 0) await adminAudit(ctx, "order.advance_override", "Order", id, { status: next, advanceOutstanding: advanceOverridden });

    const followUp = await db.$transaction(async (tx) => {
      const order = await tx.order.findFirst({ where: { id, tenantId: tid }, select: { id: true, total: true, amountPaid: true, advanceDue: true, timeline: true, status: true } });
      if (!order) return { cash: 0, cancelled: 0 };
      let cash = 0;
      let cancelled = 0;
      if (STOCK_RELEASING_STATUSES.includes(next)) {
        cancelled = (await tx.payment.updateMany({ where: { orderId: id, tenantId: tid, status: "PENDING", kind: { not: "REFUND" } }, data: { status: "CANCELLED" } })).count;
        await syncOrderPayment(tx, tid, id);
      } else if (next === "DELIVERED" && opts.collectCash) {
        const balance = orderMoney(order).balance;
        if (balance > 0) {
          const open = await tx.payment.findMany({ where: { orderId: id, tenantId: tid, method: "COD", status: { in: [...OPEN_STATES] }, kind: { not: "REFUND" } }, orderBy: { createdAt: "asc" }, select: { id: true, amount: true } });
          const exact = open.find((p) => p.amount === balance);
          if (exact) {
            await tx.payment.updateMany({ where: { id: exact.id, tenantId: tid }, data: { status: "PAID", verifiedById: ctx.user.id, verifiedAt: new Date() } });
            const others = open.filter((p) => p.id !== exact.id).map((p) => p.id);
            if (others.length) await tx.payment.updateMany({ where: { tenantId: tid, id: { in: others } }, data: { status: "CANCELLED" } });
          } else {
            if (open.length) await tx.payment.updateMany({ where: { tenantId: tid, id: { in: open.map((p) => p.id) } }, data: { status: "CANCELLED" } });
            await tx.payment.create({
              data: { tenantId: tid, orderId: id, method: "COD", kind: recordedKind(order.total, order.amountPaid, balance), amount: balance, status: "PAID", verifiedById: ctx.user.id, verifiedAt: new Date(), raw: json({ recordedBy: ctx.user.name, via: "status" }) },
            });
          }
          cash = balance;
          await tx.order.updateMany({ where: { id, tenantId: tid }, data: { timeline: timelineNote(order.timeline, next, `Cash received on delivery: ${formatPKR(balance)}`) } });
          await reconcileExpected(tx, tid, id);
        }
      }
      return { cash, cancelled };
    });
    if (followUp.cancelled) extra.push(`${followUp.cancelled} awaited payment${followUp.cancelled === 1 ? "" : "s"} cancelled.`);
    if (followUp.cash) {
      extra.push(`Cash ${formatPKR(followUp.cash)} recorded as received.`);
      await adminAudit(ctx, "payment.record", "Order", id, { method: "COD", amount: followUp.cash, via: "status" });
    }

    const order = await db.order.findFirst({ where: { id, tenantId: tid }, select: { number: true, customerName: true, customerEmail: true, customerPhone: true, lang: true, total: true, amountPaid: true, advanceDue: true, status: true } });
    let emailed = false;
    let whatsappUrl: string | null = null;
    if (order) {
      const lang: Lang = isLang(order.lang) ? order.lang : "en";
      const msg = {
        lang,
        storeName: ctx.tenant.name,
        customerName: order.customerName,
        label: orderLabel(ctx.settings.commerce.orderPrefix, order.number),
        status: order.status as OrderStatusValue,
        note: (note ?? "").trim().slice(0, 500) || null,
        trackUrl: trackUrlFor(ctx, order.number),
        total: order.total,
        amountPaid: order.amountPaid,
        advanceDue: order.advanceDue,
      };
      whatsappUrl = replyWhatsAppLink(order.customerPhone, customerOrderMessage(msg));
      if (opts.notify !== false && order.customerEmail) {
        const mail = statusEmail(msg);
        emailed = await sendEmail(order.customerEmail, mail.subject, mail.text, undefined, { trustedHosts: [ctx.host] }).catch(() => false);
        if (emailed) extra.push("Customer e-mailed.");
      }
    }
    if (followUp.cash || followUp.cancelled) revalidateTenant(tid);
    return success([res.message, ...extra].filter(Boolean).join(" "), { status: next, emailed, whatsappUrl });
  } catch (e) {
    return failFrom(e, "order_status");
  }
}

/* ═══════════════════════════════ payments ═══════════════════════════════ */

type PaymentRow = { id: string; orderId: string; method: string; kind: string; amount: number; status: string; reference: string | null; raw: unknown; order: { id: string; status: string; timeline: unknown; number: number } };

async function loadPayment(tx: DbOrTx, tenantId: string, paymentId: string): Promise<PaymentRow | null> {
  return tx.payment.findFirst({
    where: { id: paymentId, tenantId },
    select: { id: true, orderId: true, method: true, kind: true, amount: true, status: true, reference: true, raw: true, order: { select: { id: true, status: true, timeline: true, number: true } } },
  });
}

const rawObject = (raw: unknown): Record<string, unknown> => (raw && typeof raw === "object" && !Array.isArray(raw) ? (raw as Record<string, unknown>) : {});

/**
 * Mark an awaited payment (PENDING / PENDING_VERIFICATION) as received after staff checked the money arrived.
 * `confirmOrder`: a PENDING order moves to CONFIRMED in the same step (the usual next step after the advance).
 */
export async function verifyPayment(paymentId: string, opts: { confirmOrder?: boolean } = {}): Promise<ActionResult<{ amountPaid: number; paymentStatus: string }>> {
  try {
    const ctx = await requireTenantAdminAction();
    const tid = ctx.tenant.id;
    const out = await db.$transaction(async (tx) => {
      const p = await loadPayment(tx, tid, paymentId);
      if (!p) return { kind: "missing" as const };
      // refunds are recorded, never verified; online gateway payments are confirmed by the gateway (return / callback / inquiry)
      if (p.kind === "REFUND" || p.method.startsWith("ONLINE:")) return { kind: "invalid" as const };
      const r = await tx.payment.updateMany({ where: { id: p.id, tenantId: tid, status: { in: [...OPEN_STATES] } }, data: { status: "PAID", verifiedById: ctx.user.id, verifiedAt: new Date() } });
      if (!r.count) return { kind: "closed" as const, status: p.status };
      const note = `Payment received: ${formatPKR(p.amount)} by ${methodLabel(p.method)}${p.reference ? ` (ref ${p.reference})` : ""}`;
      await tx.order.updateMany({ where: { id: p.orderId, tenantId: tid }, data: { timeline: timelineNote(p.order.timeline, p.order.status, note) } });
      const state = await reconcileExpected(tx, tid, p.orderId);
      return { kind: "ok" as const, p, state };
    });
    if (out.kind === "missing") return fail("Payment not found.");
    if (out.kind === "invalid") return fail("Only a manual or cash payment can be marked as received here (refunds are recorded, online payments are confirmed by the gateway).");
    if (out.kind === "closed") return fail(`This payment is already ${out.status.toLowerCase().replace(/_/g, " ")}. Refresh the page.`);
    await adminAudit(ctx, "payment.verify", "Order", out.p.orderId, { paymentId, method: out.p.method, amount: out.p.amount, reference: out.p.reference ?? undefined });
    let msg = `Payment of ${formatPKR(out.p.amount)} marked as received.`;
    if (opts.confirmOrder && out.p.order.status === "PENDING") {
      const c = await updateOrderStatus(out.p.orderId, "CONFIRMED", "");
      msg += c.ok ? " Order confirmed." : ` Order not confirmed: ${c.message}`;
    }
    revalidateTenant(tid);
    return success(msg, { amountPaid: out.state?.amountPaid ?? 0, paymentStatus: out.state?.paymentStatus ?? "UNPAID" });
  } catch (e) {
    return failFrom(e, "payment_verify");
  }
}

/**
 * The money of a manual payment did not arrive (wrong / unknown transaction ID): the payment goes back to "awaiting
 * payment" so the customer can send the correct reference again from their order page. The rejected reference, proof
 * and reason are kept in Payment.raw.rejections; the order timeline (visible to the customer) gets the reason.
 */
export async function rejectPayment(paymentId: string, input: unknown): Promise<ActionResult> {
  try {
    const ctx = await requireTenantAdminAction();
    const parsed = rejectPaymentSchema.safeParse(input ?? {});
    if (!parsed.success) return fromZod(parsed.error);
    const reason = parsed.data.reason;
    const tid = ctx.tenant.id;
    const out = await db.$transaction(async (tx) => {
      const p = await tx.payment.findFirst({
        where: { id: paymentId, tenantId: tid },
        select: { id: true, orderId: true, method: true, amount: true, status: true, reference: true, proofMediaId: true, raw: true, order: { select: { status: true, timeline: true } } },
      });
      if (!p) return { kind: "missing" as const };
      if (!isManualMethod(p.method) || p.status !== "PENDING_VERIFICATION") return { kind: "invalid" as const };
      const raw = rawObject(p.raw);
      const history = Array.isArray(raw.rejections) ? (raw.rejections as unknown[]).slice(-9) : [];
      const r = await tx.payment.updateMany({
        where: { id: p.id, tenantId: tid, status: "PENDING_VERIFICATION" },
        data: {
          status: "PENDING",
          reference: null,
          proofMediaId: null,
          raw: json({ ...raw, rejections: [...history, { at: new Date().toISOString(), by: ctx.user.name, reference: p.reference, proofMediaId: p.proofMediaId, reason }] }),
        },
      });
      if (!r.count) return { kind: "invalid" as const };
      const note = `Payment not found${p.reference ? ` for reference ${p.reference}` : ""}. ${reason ?? "Please check the transaction ID and send it again."}`;
      await tx.order.updateMany({ where: { id: p.orderId, tenantId: tid }, data: { timeline: timelineNote(p.order.timeline, p.order.status, note) } });
      await syncOrderPayment(tx, tid, p.orderId);
      return { kind: "ok" as const, p };
    });
    if (out.kind === "missing") return fail("Payment not found.");
    if (out.kind === "invalid") return fail("Only a manual payment waiting for verification can be rejected. Refresh the page.");
    await adminAudit(ctx, "payment.reject", "Order", out.p.orderId, { paymentId, method: out.p.method, amount: out.p.amount, reference: out.p.reference ?? undefined, reason: reason ?? undefined });
    revalidateTenant(tid);
    return success("Payment rejected. The customer can send the correct transaction ID from their order page; let them know on WhatsApp.");
  } catch (e) {
    return failFrom(e, "payment_reject");
  }
}

/**
 * Record money staff received outside the website flow (cash on delivery, a bank transfer, a wallet payment …), at most
 * the balance still due. When an awaited payment of the same method and amount exists it is marked received instead
 * of adding a second row; the expected rows are then reconciled (see reconcileExpected).
 */
export async function recordPayment(orderId: string, input: unknown): Promise<ActionResult<{ amountPaid: number; paymentStatus: string }>> {
  try {
    const ctx = await requireTenantAdminAction();
    const parsed = recordPaymentSchema.safeParse(input);
    if (!parsed.success) return fromZod(parsed.error);
    const d = parsed.data;
    const tid = ctx.tenant.id;
    const out = await db.$transaction(async (tx) => {
      const order = await tx.order.findFirst({ where: { id: orderId, tenantId: tid }, select: { id: true, total: true, amountPaid: true, status: true, timeline: true } });
      if (!order) return { kind: "missing" as const };
      const balance = Math.max(0, order.total - order.amountPaid);
      if (balance <= 0) return { kind: "paid" as const };
      if (d.amount > balance) return { kind: "too_much" as const, balance };
      const match = await tx.payment.findFirst({
        where: { orderId, tenantId: tid, method: d.method, amount: d.amount, status: { in: [...OPEN_STATES] }, kind: { not: "REFUND" } },
        orderBy: { createdAt: "asc" },
        select: { id: true, raw: true },
      });
      const stamp = { verifiedById: ctx.user.id, verifiedAt: new Date() };
      if (match) {
        await tx.payment.updateMany({
          where: { id: match.id, tenantId: tid },
          data: { status: "PAID", ...stamp, ...(d.reference ? { reference: d.reference } : {}), raw: json({ ...rawObject(match.raw), recordedBy: ctx.user.name, ...(d.note ? { note: d.note } : {}) }) },
        });
      } else {
        await tx.payment.create({
          data: { tenantId: tid, orderId, method: d.method as RecordableMethod, kind: recordedKind(order.total, order.amountPaid, d.amount), amount: d.amount, status: "PAID", reference: d.reference, raw: json({ recordedBy: ctx.user.name, ...(d.note ? { note: d.note } : {}) }), ...stamp },
        });
      }
      const note = `Payment received: ${formatPKR(d.amount)} by ${methodLabel(d.method)}${d.reference ? ` (ref ${d.reference})` : ""}`;
      await tx.order.updateMany({ where: { id: orderId, tenantId: tid }, data: { timeline: timelineNote(order.timeline, order.status, note) } });
      const state = await reconcileExpected(tx, tid, orderId);
      return { kind: "ok" as const, state, matched: !!match };
    });
    if (out.kind === "missing") return fail("Order not found.");
    if (out.kind === "paid") return fail("This order is already paid in full.");
    if (out.kind === "too_much") return fail(FIX, { amount: `At most ${formatPKR(out.balance)} is still due on this order.` });
    await adminAudit(ctx, "payment.record", "Order", orderId, { method: d.method, amount: d.amount, reference: d.reference ?? undefined, matchedExpected: out.matched });
    revalidateTenant(tid);
    return success(`${formatPKR(d.amount)} recorded as received by ${methodLabel(d.method)}.`, { amountPaid: out.state?.amountPaid ?? 0, paymentStatus: out.state?.paymentStatus ?? "UNPAID" });
  } catch (e) {
    return failFrom(e, "payment_record");
  }
}

/** Record money sent back to the customer (at most what was received). OWNER / ADMIN only. */
export async function refundPayment(orderId: string, input: unknown): Promise<ActionResult<{ amountPaid: number; paymentStatus: string }>> {
  try {
    const ctx = await requireTenantAdminAction();
    requireRole(ctx.user, ["OWNER", "ADMIN"]);
    const parsed = refundPaymentSchema.safeParse(input);
    if (!parsed.success) return fromZod(parsed.error);
    const d = parsed.data;
    const tid = ctx.tenant.id;
    const out = await db.$transaction(async (tx) => {
      const order = await tx.order.findFirst({ where: { id: orderId, tenantId: tid }, select: { id: true, amountPaid: true, status: true, timeline: true } });
      if (!order) return { kind: "missing" as const };
      if (order.amountPaid <= 0) return { kind: "nothing" as const };
      if (d.amount > order.amountPaid) return { kind: "too_much" as const, paid: order.amountPaid };
      // a gateway refund is recorded against a gateway that actually took money for this order
      if (d.method.startsWith("ONLINE:") && !(await tx.payment.count({ where: { orderId, tenantId: tid, method: d.method, status: "PAID", kind: { not: "REFUND" } } }))) return { kind: "bad_method" as const };
      await tx.payment.create({
        data: { tenantId: tid, orderId, method: d.method, kind: "REFUND", amount: d.amount, status: "REFUNDED", reference: d.reference, raw: json({ recordedBy: ctx.user.name, ...(d.note ? { note: d.note } : {}) }), verifiedById: ctx.user.id, verifiedAt: new Date() },
      });
      const note = `Refund sent: ${formatPKR(d.amount)} by ${methodLabel(d.method)}${d.reference ? ` (ref ${d.reference})` : ""}`;
      await tx.order.updateMany({ where: { id: orderId, tenantId: tid }, data: { timeline: timelineNote(order.timeline, order.status, note) } });
      const state = await syncOrderPayment(tx, tid, orderId);
      return { kind: "ok" as const, state };
    });
    if (out.kind === "missing") return fail("Order not found.");
    if (out.kind === "nothing") return fail("No money has been received for this order, so there is nothing to refund.");
    if (out.kind === "too_much") return fail(FIX, { amount: `At most ${formatPKR(out.paid)} was received, so that is the most you can refund.` });
    if (out.kind === "bad_method") return fail(FIX, { method: "This online gateway took no payment for this order." });
    await adminAudit(ctx, "payment.refund", "Order", orderId, { method: d.method, amount: d.amount, reference: d.reference ?? undefined });
    revalidateTenant(tid);
    return success(`Refund of ${formatPKR(d.amount)} recorded.`, { amountPaid: out.state?.amountPaid ?? 0, paymentStatus: out.state?.paymentStatus ?? "UNPAID" });
  } catch (e) {
    return failFrom(e, "payment_refund");
  }
}
