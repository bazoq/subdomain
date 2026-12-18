"use server";

/**
 * Ecommerce server actions.
 *  - Public (visitor on a tenant host): placeOrder, getCartRules, validateCoupon, getOrderStatus, submitPrescription
 *  - Tenant admin: products, categories, orders, coupons, shipping zones, prescriptions
 * Every query is scoped by the tenant resolved from the host / session — never from the request body.
 */
import { revalidateTenant, revalidateTenantSoon } from "@/server/revalidate";
import { db, isUniqueViolation, json } from "@/server/db";
import type { Prisma } from "@/generated/prisma/client";
import { requireRequestTenant, currentLang } from "@/server/site";
import { requireTenantAdminAction } from "@/server/auth/guards";
import { clientIp, rateLimit } from "@/server/rate-limit";
import { audit } from "@/server/audit";
import { notifyTenant, replyWhatsAppLink, sendEmail } from "@/server/notify";
import { getCheckoutPaymentConfig, getPaymentProvider } from "@/server/payments/registry";
import { derivePaymentState, type LedgerRow } from "@/server/payments/ledger";
import { isOnlineMethod, paymentMethodLabel, providerOf } from "@/server/payments/types";
import { formatPKR, formatPkPhone, normalizePkPhone } from "@/lib/utils";
import { t, ui, type Lang } from "@/lib/i18n";
import { fail, fromZod, success, type ActionResult } from "@/lib/action-result";
import { errorFields, log } from "@/lib/log";
import { buildAttributes, asTimeline, toOrderDTO, toPaymentRules, toPublicOrderDTO, toShippingZoneDTO } from "./mappers";
import { MAX_ORDER_LINES, MAX_ORDER_UNITS, MAX_QTY_PER_LINE, effectivePrice, orderLabel, phoneLast4 } from "./pricing";
import { paymentSplit, quoteOrder, type ProductPaymentRules } from "./quote";
import { checkCoupon, type CouponRow } from "./coupon";
import { buildOrderEmail } from "./order-email";
import { CHECKOUT_CONSENT_VERSION } from "./consent";
import { orderToken } from "./order-token";
import { findOrderByIdempotencyKey } from "./idempotency";
import { getHiddenCategoryIds } from "./queries";
import { productCategoryVisible } from "./product-visibility";
import { getCustomerSession } from "@/server/customer-auth/session";
import { TOKEN_PURPOSE } from "@/server/customer-auth/constants";
import { linkOrderData } from "@/server/customer-auth/tokens";
import { queueServerPurchase } from "@/modules/marketing/server-events";
import { hasModule } from "@/modules/shared/module-gate";
import { checkoutFieldMessages, checkoutZodErrors, m, ORDER_PLACED_NOTE } from "./messages";
import {
  categoryInputSchema,
  checkoutInputSchema,
  couponInputSchema,
  orderStatusSchema,
  prescriptionInputSchema,
  prescriptionStatusSchema,
  productInputSchema,
  shippingZoneInputSchema,
} from "./schemas";
import { canTransitionOrder, ORDER_TRANSITIONS, STOCK_RELEASING_STATUSES, type OrderDTO, type OrderStatusValue, type PlaceOrderData, type PlacedOrder, type TimelineEntry } from "./types";
import type { TenantContext } from "@/server/tenant";
import type { TenantAdminContext } from "@/server/auth/guards";

/* ═══════════════════════════════ helpers ═══════════════════════════════ */

async function findCoupon(tenantId: string, code: string): Promise<CouponRow | null> {
  return db.coupon.findFirst({ where: { tenantId, code: { equals: code.trim(), mode: "insensitive" } } });
}

function adminAudit(ctx: TenantAdminContext, action: string, entity: string, entityId?: string, meta?: Record<string, unknown>) {
  return audit({ tenantId: ctx.tenant.id, actorKind: "TENANT", actorId: ctx.user.id, actorName: ctx.user.name, action, entity, entityId, meta });
}

/**
 * End of a calendar day in Pakistan (Asia/Karachi, UTC+5, no DST) for a `YYYY-MM-DD` input.
 * Coupons entered as "expires 30 Sep" must stay valid until midnight in Karachi, not midnight UTC on the Vercel server.
 */
function pkEndOfDay(input: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(input.trim());
  if (!m) return null;
  const dt = new Date(`${m[1]}-${m[2]}-${m[3]}T23:59:59.999+05:00`);
  return Number.isNaN(dt.getTime()) ? null : dt;
}

/* ═══════════════════════════════ public: checkout ═══════════════════════════════ */

type PricedLine = {
  productId: string;
  variantId: string | null;
  name: string;
  /** English product name (analytics item names match the feeds) */
  nameEn: string;
  variantName: string | null;
  imageUrl: string | null;
  unitPrice: number;
  qty: number;
  trackStock: boolean;
  requiresPrescription: boolean;
  rules: ProductPaymentRules;
};

class CheckoutError extends Error {
  constructor(
    message: string,
    public fieldErrors?: Record<string, string>,
  ) {
    super(message);
  }
}

/**
 * Re-price every line from the database; throws CheckoutError on any problem.
 * Stock: a tracked, ready-made product needs the quantity in stock. A made-to-order product is built for the order:
 * it can be ordered at stock 0 and its stock is never decremented (nor restored on cancel), whatever trackStock says.
 */
async function priceLines(tc: TenantContext, lines: { productId: string; variantId: string | null; qty: number }[], lang: Lang): Promise<PricedLine[]> {
  // merge duplicate lines (the per-line cap applies to the merged quantity)
  const merged = new Map<string, { productId: string; variantId: string | null; qty: number }>();
  for (const l of lines) {
    const key = `${l.productId}:${l.variantId ?? ""}`;
    const prev = merged.get(key);
    if (prev) prev.qty += l.qty;
    else merged.set(key, { ...l });
  }
  const ids = Array.from(new Set(lines.map((l) => l.productId)));
  const [products, hiddenIds] = await Promise.all([
    db.product.findMany({ where: { tenantId: tc.tenant.id, id: { in: ids }, isActive: true }, include: { variants: true } }),
    getHiddenCategoryIds(tc.tenant.id),
  ]);
  // a product of a paused category is not sold (product-visibility.ts): same answer as a paused product
  const hidden = new Set(hiddenIds);
  const byId = new Map(products.filter((p) => productCategoryVisible(p.categoryId, hidden)).map((p) => [p.id, p]));
  const out: PricedLine[] = [];
  for (const l of merged.values()) {
    const p = byId.get(l.productId);
    if (!p) throw new CheckoutError(m("itemUnavailable", lang));
    const name = t(p.name as { en: string; ur?: string }, lang) || (p.name as { en: string }).en;
    if (l.qty > MAX_QTY_PER_LINE) throw new CheckoutError(m("qtyTooHigh", lang, { n: MAX_QTY_PER_LINE }), { items: m("qtyTooHigh", lang, { n: MAX_QTY_PER_LINE }) });
    const variant = l.variantId ? p.variants.find((v) => v.id === l.variantId && v.isActive) : null;
    if (l.variantId && !variant) throw new CheckoutError(m("optionUnavailable", lang, { name }));
    if (!l.variantId && p.variants.some((v) => v.isActive)) throw new CheckoutError(m("chooseOption", lang, { name }));
    const rules = toPaymentRules(p);
    const available = variant ? variant.stock : p.stock;
    if (p.trackStock && !rules.madeToOrder && l.qty > available) {
      const label = `${name}${variant ? ` (${variant.name})` : ""}`;
      throw new CheckoutError(available > 0 ? m("onlyLeft", lang, { n: available, name: label }) : m("outOfStock", lang, { name: label }));
    }
    out.push({
      productId: p.id,
      variantId: variant?.id ?? null,
      name,
      nameEn: (p.name as { en?: string }).en || name,
      variantName: variant?.name ?? null,
      imageUrl: variant?.imageUrl || p.images[0] || null,
      unitPrice: effectivePrice(p, variant),
      qty: l.qty,
      trackStock: p.trackStock && !rules.madeToOrder,
      requiresPrescription: p.requiresPrescription,
      rules,
    });
  }
  return out;
}

const IDEM_SCOPE = "shop";
/** Open (PENDING) orders one phone may have at a time; more need a call / WhatsApp (security 1-A). */
const MAX_OPEN_ORDERS_PER_PHONE = 3;

/**
 * Place a shop order. Everything is recomputed on the server from DB data (prices, rules, coupon, shipping zone,
 * payment settings) with the same quote engine the form uses (quote.ts); the chosen payment method must be one the
 * quote allows. The order is only created when the totals match what the customer saw (`expectedTotal` /
 * `expectedPayNow`); otherwise nothing is written and `PriceChanged` comes back so the form can show the new amounts.
 */
export async function placeOrder(input: unknown): Promise<ActionResult<PlaceOrderData>> {
  const tc = await requireRequestTenant();
  const lang = await currentLang();
  if (!hasModule(tc, "ecommerce")) return fail(m("notAvailable", lang));
  const parsed = checkoutInputSchema.safeParse(input);
  if (!parsed.success) {
    const z = checkoutZodErrors(parsed.error.issues, lang, { lines: MAX_ORDER_LINES, units: MAX_ORDER_UNITS, qty: MAX_QTY_PER_LINE });
    return fail(z.message, z.fieldErrors);
  }
  const d = parsed.data;
  const tid = tc.tenant.id;
  const commerce = tc.settings.commerce;
  const placed = (number: number, phone: string): PlacedOrder => ({ number, label: orderLabel(commerce.orderPrefix, number), token: orderToken("shop", tid, number), phoneLast4: phoneLast4(phone) });
  // honeypot filled → bot. Pretend success (number 0, no token) so the bot learns nothing; the client goes back to /shop.
  if (d.website) return success(t(ui.orderPlaced, lang), { number: 0, label: "", token: "", phoneLast4: "" });
  // suspended by the platform: the storefront layout shows a notice, but the action is callable directly, so refuse here too
  if (tc.tenant.status === "SUSPENDED") return fail(m("storeUnavailable", lang));

  const ip = await clientIp();
  // Pakistani mobile networks put whole neighbourhoods behind one CGNAT address, so the per-IP limits are generous
  // and abuse is caught by the per-phone limits instead.
  const rl = await rateLimit({ bucket: `checkout:${ip}`, limit: 15, windowSec: 600, tenantId: tid });
  if (!rl.ok) return fail(m("tooManyAttempts", lang));
  const rlDay = await rateLimit({ bucket: `checkout:day:${ip}`, limit: 60, windowSec: 86_400, tenantId: tid });
  if (!rlDay.ok) return fail(m("tooManyAttempts", lang));

  const phone = normalizePkPhone(d.phone);
  if (!phone) return fail(m("fixFields", lang), { phone: m("invalidPhone", lang) });
  const rlPhone = await rateLimit({ bucket: `checkout:phone:${phone}`, limit: 10, windowSec: 3600, tenantId: tid });
  if (!rlPhone.ok) return fail(m("tooManyAttempts", lang));
  if (commerce.ageConfirmation && !d.ageConfirmed) return fail(m("fixFields", lang), { ageConfirmed: m("ageRequired", lang) });
  // the consent line (LegalConsentNote) sits above the button; the form sends consent: true with the order
  if (d.consent !== true) return fail(m("consentRequired", lang), { consent: m("consentRequired", lang) });

  // duplicate-submit protection: same key → same order (Order.idempotencyKey is unique per tenant, see idempotency.ts)
  const idem = d.idempotencyKey ?? null;
  const alreadyPlaced = (dup: { number: number; customerPhone: string }) => {
    // the key is per browser checkout; a different phone means the form was edited after the first attempt went through
    if (dup.customerPhone !== phone) return fail(m("alreadySubmitted", lang));
    return success(t(ui.orderPlaced, lang), placed(dup.number, phone));
  };
  if (idem) {
    const dup = await findOrderByIdempotencyKey(IDEM_SCOPE, tid, idem);
    if (dup) return alreadyPlaced(dup);
  }

  try {
    const payConfig = await getCheckoutPaymentConfig(tc);
    if (!payConfig.codEnabled && payConfig.prepayMethods.length === 0) return fail(m("orderingPaused", lang));

    // open (unconfirmed) orders per phone: stock is reserved at placement, so one phone cannot hold the shelf (1-A)
    const open = await db.order.count({ where: { tenantId: tid, customerPhone: phone, status: "PENDING", createdAt: { gt: new Date(Date.now() - 7 * 86_400_000) } } });
    if (open >= MAX_OPEN_ORDERS_PER_PHONE) return fail(m("tooManyOpenOrders", lang));

    const lines = await priceLines(tc, d.items, lang);
    const subtotal = lines.reduce((n, l) => n + l.unitPrice * l.qty, 0);
    if (commerce.minOrder > 0 && subtotal < commerce.minOrder) throw new CheckoutError(m("minOrder", lang, { amount: formatPKR(commerce.minOrder, { lang }) }));

    // prescription
    const needsRx = lines.some((l) => l.requiresPrescription);
    let rxMediaId: string | null = null;
    if (needsRx) {
      if (!d.prescriptionMediaId) throw new CheckoutError(m("fixFields", lang), { prescriptionMediaId: m("rxRequired", lang) });
      const media = await db.media.findFirst({ where: { id: d.prescriptionMediaId, tenantId: tid, visibility: "PRIVATE", confirmed: true }, select: { id: true } });
      if (!media) throw new CheckoutError(m("fixFields", lang), { prescriptionMediaId: m("rxInvalid", lang) });
      rxMediaId = media.id;
    }

    // coupon (validated here; usage is claimed atomically inside the transaction)
    let coupon: CouponRow | null = null;
    if (d.couponCode) {
      const res = checkCoupon(await findCoupon(tid, d.couponCode), subtotal, lang);
      if (!res.ok) throw new CheckoutError(m("fixFields", lang), { couponCode: res.message });
      coupon = res.coupon;
    }

    // authoritative quote: zones + settings + product rules from the DB, city from the form
    const zones = (await db.shippingZone.findMany({ where: { tenantId: tid, isActive: true }, orderBy: [{ sortOrder: "asc" }, { id: "asc" }] })).map(toShippingZoneDTO);
    const quote = quoteOrder({ lines: lines.map((l) => ({ unitPrice: l.unitPrice, qty: l.qty, rules: l.rules })), coupon, zones, city: d.city, commerce, payments: payConfig });
    if (quote.blocked) throw new CheckoutError(m("noPaymentMethod", lang));
    const method = d.paymentMethod;
    const split = paymentSplit(quote, method);
    if (!split) throw new CheckoutError(m("fixFields", lang), { paymentMethod: m(method ? "paymentMethodUnavailable" : "paymentMethodRequired", lang) });

    // the customer must see the amounts they are about to commit to (1-F): stale cart prices / rules → nothing placed
    if ((d.expectedTotal != null && d.expectedTotal !== quote.total) || (d.expectedPayNow != null && d.expectedPayNow !== split.payNow)) {
      return success(m("pricesChanged", lang), {
        priceChanged: true as const,
        lines: lines.map((l) => ({ productId: l.productId, variantId: l.variantId, unitPrice: l.unitPrice })),
        subtotal: quote.subtotal,
        discount: quote.discount,
        shipping: quote.shipping,
        total: quote.total,
        payNow: split.payNow,
        onDelivery: split.onDelivery,
      });
    }

    const { total, discount } = quote;
    const now = new Date();
    const timeline: TimelineEntry[] = [{ status: "PENDING", at: now.toISOString(), note: ORDER_PLACED_NOTE }];
    const provider = providerOf(method);
    const paymentRows: (LedgerRow & { provider: string | null })[] = [];
    if (split.payNow > 0 && split.nowKind) paymentRows.push({ method, provider, kind: split.nowKind, amount: split.payNow, status: "PENDING" });
    if (split.onDelivery > 0) paymentRows.push({ method: "COD", provider: null, kind: split.payNow > 0 ? "BALANCE" : "FULL", amount: split.onDelivery, status: "PENDING" });
    const payState = derivePaymentState(total, paymentRows);

    // C3: a signed-in storefront customer of THIS tenant (session re-checked against the host's tenant). Any failure
    // to read the session falls back to a guest order — checkout must never break on the account side.
    const account = await getCustomerSession(tid).catch((e: unknown) => {
      log.warn("checkout.session_lookup_failed", { tenantId: tid, ...errorFields(e) });
      return null;
    });

    let number = 0;
    let orderId = "";
    let nowPaymentId: string | null = null;
    let accountId: string | null = null;
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        const created = await db.$transaction(async (tx) => {
          const agg = await tx.order.aggregate({ where: { tenantId: tid }, _max: { number: true } });
          const nextNumber = (agg._max.number ?? 0) + 1;

          // Signed in (C3): the order belongs to the account (also when another phone is used for this delivery) and is
          // linked to it below; the account's own empty profile fields are filled from the order (never overwritten).
          // Guest checkout: the CRM row is keyed by phone. It is created on the first order; later orders only fill in
          // fields that are still empty, so whoever knows a customer's phone cannot rewrite their record (1-G).
          const accountRow = account ? await tx.customer.findFirst({ where: { id: account.customer.id, tenantId: tid, isActive: true }, select: { id: true, email: true, address: true, city: true } }) : null;
          const existing = accountRow ?? (await tx.customer.findUnique({ where: { tenantId_phone: { tenantId: tid, phone } }, select: { id: true, email: true, address: true, city: true } }));
          const customer = existing
            ? existing
            : await tx.customer.create({ data: { tenantId: tid, phone, name: d.name, email: d.email || null, address: d.address, city: d.city }, select: { id: true, email: true, address: true, city: true } });
          if (existing) {
            const fill = { ...(!existing.email && d.email ? { email: d.email } : {}), ...(!existing.address ? { address: d.address } : {}), ...(!existing.city ? { city: d.city } : {}) };
            if (Object.keys(fill).length) await tx.customer.update({ where: { id: existing.id }, data: fill });
          }

          let prescriptionId: string | null = null;
          if (rxMediaId) {
            const rx = await tx.prescription.create({ data: { tenantId: tid, mediaId: rxMediaId, customerName: d.name, customerPhone: phone, notes: d.notes || null } });
            prescriptionId = rx.id;
          }

          const order = await tx.order.create({
            data: {
              tenantId: tid,
              number: nextNumber,
              customerId: customer.id,
              customerName: d.name,
              customerPhone: phone,
              customerEmail: d.email || null,
              address: d.address,
              city: d.city,
              notes: d.notes || null,
              subtotal,
              shipping: quote.shipping,
              discount,
              total,
              couponCode: coupon?.code ?? null,
              paymentMethod: method,
              status: "PENDING",
              timeline: json(timeline),
              idempotencyKey: idem,
              giftMessage: d.giftMessage || null,
              prescriptionId,
              ageConfirmed: !!d.ageConfirmed,
              ip,
              paymentStatus: payState.paymentStatus,
              amountPaid: payState.amountPaid,
              advanceDue: split.payNow,
              leadTimeDays: quote.leadTimeDays,
              shippingEta: quote.etaDays,
              lang,
              consentAt: now,
              consentVersion: CHECKOUT_CONSENT_VERSION,
              items: {
                create: lines.map((l, i) => ({
                  tenantId: tid,
                  productId: l.productId,
                  variantId: l.variantId,
                  name: l.name,
                  variantName: l.variantName,
                  imageUrl: l.imageUrl,
                  unitPrice: l.unitPrice,
                  quantity: l.qty,
                  total: l.unitPrice * l.qty,
                  madeToOrder: l.rules.madeToOrder,
                  advance: quote.lines[i].advance,
                })),
              },
            },
          });

          // atomic stock guard: the row is only decremented when enough stock is still there (made-to-order lines skip)
          for (const l of lines) {
            if (!l.trackStock) continue;
            const r = l.variantId
              ? await tx.productVariant.updateMany({ where: { id: l.variantId, tenantId: tid, stock: { gte: l.qty } }, data: { stock: { decrement: l.qty } } })
              : await tx.product.updateMany({ where: { id: l.productId, tenantId: tid, stock: { gte: l.qty } }, data: { stock: { decrement: l.qty } } });
            if (!r.count) throw new CheckoutError(m("justSoldOut", lang, { name: l.name }));
          }
          // atomic coupon usage guard (maxUses can not be exceeded by concurrent checkouts)
          if (coupon) {
            const r = await tx.coupon.updateMany({
              where: { id: coupon.id, tenantId: tid, isActive: true, ...(coupon.maxUses != null ? { usedCount: { lt: coupon.maxUses } } : {}) },
              data: { usedCount: { increment: 1 } },
            });
            if (!r.count) throw new CheckoutError(m("fixFields", lang), { couponCode: m("couponUsedUp", lang) });
          }
          // expected payments: the up-front one (manual transfer / gateway) and the cash collected on delivery
          let firstId: string | null = null;
          for (const p of paymentRows) {
            const row = await tx.payment.create({ data: { tenantId: tid, orderId: order.id, method: p.method, provider: p.provider, kind: p.kind, amount: p.amount, status: p.status }, select: { id: true } });
            if (p.method !== "COD" && !firstId) firstId = row.id;
          }
          // C3: the order appears under My account › My orders (account ↔ order link, see customer-auth/constants.ts)
          if (accountRow) await tx.customerToken.create({ data: linkOrderData({ tenantId: tid, customerId: accountRow.id, orderId: order.id, purpose: TOKEN_PURPOSE.orderPlaced, at: now }) });
          return { order, firstId, accountId: accountRow?.id ?? null };
        });
        number = created.order.number;
        orderId = created.order.id;
        nowPaymentId = created.firstId;
        accountId = created.accountId;
        break;
      } catch (e) {
        if (!isUniqueViolation(e)) throw e;
        if (idem) {
          // a concurrent submit with the same key committed first: hand its order back instead of creating a second one
          const dup = await findOrderByIdempotencyKey(IDEM_SCOPE, tid, idem);
          if (dup) return alreadyPlaced(dup);
        }
        if (attempt === 2) throw e; // concurrent order number three times in a row
      }
    }
    if (!number) throw new Error("order number allocation failed");

    const result = placed(number, phone);
    const proto = tc.host.includes("localhost") ? "http" : "https";
    const trackUrl = `${proto}://${tc.host}/order/${number}?t=${result.token}`;

    // online gateway (C2): start the payment now and send the customer to the gateway. Failures leave the order unpaid
    // with its order page (which offers "Pay now" again), never a lost order.
    if (isOnlineMethod(method) && split.payNow > 0 && split.nowKind) {
      try {
        const gw = await getPaymentProvider(tc, method);
        const started = gw
          ? await gw.createPayment(
              { id: orderId, tenantId: tid, number, label: result.label, total, customerName: d.name, customerPhone: phone, customerEmail: d.email || null, lang, returnUrl: trackUrl },
              split.payNow,
              split.nowKind,
            )
          : null;
        if (started && started.kind === "redirect") {
          result.redirectUrl = started.url;
          if (started.providerRef && nowPaymentId) await db.payment.updateMany({ where: { id: nowPaymentId, tenantId: tid }, data: { providerRef: started.providerRef } });
        }
      } catch (e) {
        log.error("payment.start_failed", { tenantId: tid, method, ...errorFields(e) });
      }
    }

    const methodLabel = paymentMethodLabel(method, "en", payConfig.online);
    const payLine =
      split.payNow === 0
        ? `Payment: cash on delivery, collect ${formatPKR(split.onDelivery)}`
        : split.onDelivery > 0
          ? `Payment: ${methodLabel}: advance ${formatPKR(split.payNow)} to be paid now (not yet received) · balance ${formatPKR(split.onDelivery)} cash on delivery`
          : `Payment: ${methodLabel}: full ${formatPKR(split.payNow)} to be paid now (not yet received), nothing on delivery`;
    notifyTenant(tc, {
      subject: `New order ${result.label} — ${formatPKR(total)} (${d.name}, ${d.city})`,
      text: [
        `${d.name} · ${formatPkPhone(phone)}${d.email ? ` · ${d.email}` : ""}`,
        `${d.address}, ${d.city}`,
        `Reply on WhatsApp: ${replyWhatsAppLink(phone, `Assalam o Alaikum ${d.name}, this is ${tc.tenant.name} regarding your order ${result.label}.`) ?? phone}`,
        `Tracking link for the customer: ${trackUrl}`,
        "",
        ...lines.map((l, i) => `${l.qty} × ${l.name}${l.variantName ? ` (${l.variantName})` : ""}${l.rules.madeToOrder ? " [made to order]" : ""} — ${formatPKR(l.unitPrice * l.qty)}${quote.lines[i].advance ? ` (advance ${formatPKR(quote.lines[i].advance)})` : ""}`),
        "",
        `Subtotal ${formatPKR(subtotal)} · Shipping ${formatPKR(quote.shipping)}${quote.zone ? ` (${quote.zone.name})` : ""}${discount ? ` · Discount -${formatPKR(discount)}${coupon ? ` (${coupon.code})` : ""}` : ""} · Total ${formatPKR(total)}`,
        payLine,
        quote.leadTimeDays ? `Made to order: prepare in ${quote.leadTimeDays} days${quote.etaDays ? `, then ${quote.etaDays} days shipping` : ""}.` : "",
        d.notes ? `Notes: ${d.notes}` : "",
        needsRx ? "Prescription attached." : "",
        `Open admin: ${proto}://${tc.host}/admin/orders/${orderId}`,
      ]
        .filter((line, i, arr) => line !== "" || arr[i - 1] !== "")
        .join("\n"),
    }).catch(() => undefined);

    // customer confirmation (only when they gave an e-mail and Resend is configured; sendEmail is a no-op otherwise)
    if (d.email) {
      const mail = buildOrderEmail({
        lang,
        storeName: tc.tenant.name,
        label: result.label,
        customerName: d.name,
        lines: lines.map((l) => ({ qty: l.qty, name: l.name, variantName: l.variantName, total: l.unitPrice * l.qty, madeToOrder: l.rules.madeToOrder })),
        subtotal,
        shipping: quote.shipping,
        discount,
        total,
        method,
        payNow: split.payNow,
        onDelivery: split.onDelivery,
        leadTimeDays: quote.leadTimeDays,
        etaDays: quote.etaDays,
        trackUrl,
        storePhone: tc.settings.contact.whatsapp || tc.settings.contact.phone ? formatPkPhone(tc.settings.contact.whatsapp || tc.settings.contact.phone) : null,
        online: payConfig.online,
      });
      sendEmail(d.email, mail.subject, mail.text, undefined, { trustedHosts: [tc.host] }).catch(() => undefined);
    }

    // ads (marketing/E): server-side Purchase for Meta CAPI / TikTok Events API, sent after the response; a no-op without
    // pixel IDs + tokens or without the visitor's ads consent. Content ids = variant id ?? product id (= feed ids).
    await queueServerPurchase(tc, {
      number,
      total,
      shipping: quote.shipping,
      couponCode: coupon?.code ?? null,
      customerEmail: d.email || null,
      customerPhone: phone,
      city: d.city,
      customerId: accountId,
      createdAt: now,
      items: lines.map((l) => ({ productId: l.productId, variantId: l.variantId, name: l.nameEn, unitPrice: l.unitPrice, quantity: l.qty })),
    });

    // stock changed → storefront availability badges and admin lists must not show stale data
    revalidateTenantSoon(tc.tenant.id); // stock badges on public product pages
    return success(t(ui.orderPlaced, lang), result);
  } catch (e) {
    if (e instanceof CheckoutError) return fail(e.message, e.fieldErrors);
    log.error("order.place_failed", { tenantId: tid, ...errorFields(e) });
    return fail(t(ui.somethingWrong, lang));
  }
}

/**
 * Payment rules of the products in a cart (public data, also shown on product pages), so the checkout form can run the
 * same quote engine as placeOrder for its live estimate. Unknown / inactive ids are simply missing from the answer.
 */
export async function getCartRules(productIds: unknown): Promise<ActionResult<Record<string, ProductPaymentRules & { unitPrices: Record<string, number> }>>> {
  const tc = await requireRequestTenant();
  const lang = await currentLang();
  if (!hasModule(tc, "ecommerce")) return fail(m("notAvailable", lang));
  const ids = Array.isArray(productIds) ? Array.from(new Set(productIds.filter((x): x is string => typeof x === "string" && x.length > 0 && x.length <= 60))).slice(0, MAX_ORDER_LINES * 2) : [];
  if (!ids.length) return success(undefined, {});
  const ip = await clientIp();
  const rl = await rateLimit({ bucket: `cartrules:${ip}`, limit: 120, windowSec: 600, tenantId: tc.tenant.id });
  if (!rl.ok) return fail(m("tooManyRequests", lang));
  const [rows, hiddenIds] = await Promise.all([
    db.product.findMany({
      where: { tenantId: tc.tenant.id, id: { in: ids }, isActive: true },
      select: { id: true, categoryId: true, price: true, codAllowed: true, madeToOrder: true, leadTimeDays: true, advanceType: true, advanceValue: true, variants: { where: { isActive: true }, select: { id: true, price: true } } },
    }),
    getHiddenCategoryIds(tc.tenant.id),
  ]);
  const hidden = new Set(hiddenIds);
  const out: Record<string, ProductPaymentRules & { unitPrices: Record<string, number> }> = {};
  // products of a paused category get no rules, like paused products (placeOrder refuses both)
  for (const r of rows.filter((x) => productCategoryVisible(x.categoryId, hidden))) {
    // current unit price per variant ("" = no variant), so the estimate uses today's prices, not the cart snapshot
    const unitPrices: Record<string, number> = { "": r.price };
    for (const v of r.variants) unitPrices[v.id] = effectivePrice(r, v);
    out[r.id] = { ...toPaymentRules(r), unitPrices };
  }
  return success(undefined, out);
}

export async function validateCoupon(code: unknown, subtotal: unknown): Promise<ActionResult<{ code: string; type: string; value: number; discount: number }>> {
  const tc = await requireRequestTenant();
  const lang = await currentLang();
  if (!hasModule(tc, "ecommerce")) return fail(m("notAvailable", lang));
  const c = typeof code === "string" ? code.trim().slice(0, 40) : "";
  const s = typeof subtotal === "number" && Number.isFinite(subtotal) ? Math.max(0, Math.floor(subtotal)) : 0;
  if (tc.tenant.status === "SUSPENDED") return fail(m("storeUnavailable", lang));
  if (!c) return fail(m("enterCoupon", lang));
  const ip = await clientIp();
  const rl = await rateLimit({ bucket: `coupon:${ip}`, limit: 30, windowSec: 600, tenantId: tc.tenant.id });
  if (!rl.ok) return fail(m("tooManyRequests", lang));
  const res = checkCoupon(await findCoupon(tc.tenant.id, c), s, lang);
  if (!res.ok) return fail(res.message);
  return success(m("couponApplied", lang, { code: res.coupon.code }), { code: res.coupon.code, type: res.coupon.type, value: res.coupon.value, discount: res.discount });
}

/**
 * Public order lookup: order number (with or without prefix) + the full phone used at checkout.
 * Returns the order (customer details masked, security 1-B) plus an access token so the client can move to the
 * bookmarkable /order/[n]?t=… URL. Limited per IP, per phone and per order number, so a known phone number cannot be
 * used to walk the order numbers.
 */
export async function getOrderStatus(number: unknown, phone: unknown): Promise<ActionResult<OrderDTO & { token: string }>> {
  const tc = await requireRequestTenant();
  const lang = await currentLang();
  if (!hasModule(tc, "ecommerce")) return fail(m("notAvailable", lang));
  const n = parseInt(String(number ?? "").replace(/\D/g, ""), 10);
  const p = typeof phone === "string" ? normalizePkPhone(phone) : null;
  if (tc.tenant.status === "SUSPENDED") return fail(m("storeUnavailable", lang));
  if (!Number.isFinite(n) || n <= 0 || n > 1_000_000_000) return fail(m("enterOrderNumber", lang), { number: m("enterOrderNumber", lang) });
  if (!p) return fail(m("enterPhoneUsed", lang), { phone: m("invalidPhone", lang) });
  const ip = await clientIp();
  const tid = tc.tenant.id;
  const rl = await rateLimit({ bucket: `track:${ip}`, limit: 20, windowSec: 600, tenantId: tid });
  if (!rl.ok) return fail(m("tooManyRequests", lang));
  const rlPhone = await rateLimit({ bucket: `track:phone:${p}`, limit: 10, windowSec: 3600, tenantId: tid });
  const rlOrder = await rateLimit({ bucket: `track:order:${n}`, limit: 10, windowSec: 3600, tenantId: tid });
  if (!rlPhone.ok || !rlOrder.ok) return fail(m("tooManyRequests", lang));
  const order = await db.order.findFirst({
    where: { tenantId: tid, number: n, customerPhone: p },
    include: { items: { include: { product: { select: { slug: true } } } }, payments: { orderBy: [{ createdAt: "asc" }, { id: "asc" }] } },
  });
  if (!order) return fail(m("orderNotFound", lang));
  return success(undefined, { ...toPublicOrderDTO(toOrderDTO(order)), token: orderToken("shop", tid, order.number) });
}

/** Standalone prescription upload (medical stores). */
export async function submitPrescription(input: unknown): Promise<ActionResult> {
  const tc = await requireRequestTenant();
  const lang = await currentLang();
  if (!hasModule(tc, "medical")) return fail(m("notAvailable", lang));
  const parsed = prescriptionInputSchema.safeParse(input);
  if (!parsed.success) return fromZod(parsed.error, { message: m("fixFields", lang), messages: checkoutFieldMessages(lang) });
  const d = parsed.data;
  if (d.website) return success(t(ui.thankYou, lang));
  if (tc.tenant.status === "SUSPENDED") return fail(m("storeUnavailable", lang));
  const ip = await clientIp();
  const rl = await rateLimit({ bucket: `form:prescription:${ip}`, limit: 10, windowSec: 600, tenantId: tc.tenant.id });
  if (!rl.ok) return fail(m("tooManyRequests", lang));
  const phone = normalizePkPhone(d.phone);
  if (!phone) return fail(m("fixFields", lang), { phone: m("invalidPhone", lang) });
  const rlPhone = await rateLimit({ bucket: `form:prescription:phone:${phone}`, limit: 5, windowSec: 3600, tenantId: tc.tenant.id });
  if (!rlPhone.ok) return fail(m("tooManyRequests", lang));
  const media = await db.media.findFirst({ where: { id: d.mediaId, tenantId: tc.tenant.id, visibility: "PRIVATE", confirmed: true }, select: { id: true } });
  if (!media) return fail(m("fixFields", lang), { mediaId: m("rxInvalid", lang) });
  const rx = await db.prescription.create({ data: { tenantId: tc.tenant.id, mediaId: media.id, customerName: d.name, customerPhone: phone, notes: d.notes || null } });
  // CRM row by phone: created when new, never overwritten by an anonymous form (1-G)
  const existing = await db.customer.findUnique({ where: { tenantId_phone: { tenantId: tc.tenant.id, phone } }, select: { id: true } });
  if (!existing) await db.customer.create({ data: { tenantId: tc.tenant.id, phone, name: d.name } }).catch(() => undefined);
  notifyTenant(tc, {
    subject: `New prescription from ${d.name}`,
    text: [`${d.name} · ${phone}`, `Reply on WhatsApp: ${replyWhatsAppLink(phone, `Assalam o Alaikum ${d.name}, this is ${tc.tenant.name} regarding your prescription.`) ?? phone}`, d.notes ? `\n${d.notes}` : "", "", `Open admin: https://${tc.host}/admin/prescriptions (id ${rx.id})`].filter((l) => l !== "").join("\n"),
  }).catch(() => undefined);
  // No public page shows this data and admin pages are dynamic: nothing to invalidate.
  return success(t(ui.thankYou, lang));
}

/* ═══════════════════════════════ admin: products ═══════════════════════════════ */

export async function upsertProduct(id: string | null, input: unknown): Promise<ActionResult<{ id: string }>> {
  try {
    const ctx = await requireTenantAdminAction();
    const parsed = productInputSchema.safeParse(input);
    if (!parsed.success) return fromZod(parsed.error);
    const d = parsed.data;
    const tid = ctx.tenant.id;

    const clash = await db.product.findFirst({ where: { tenantId: tid, slug: d.slug, ...(id ? { NOT: { id } } : {}) }, select: { id: true } });
    if (clash) return fail("Please fix the highlighted fields.", { slug: "Another product already uses this slug." });
    if (d.categoryId) {
      const cat = await db.productCategory.findFirst({ where: { id: d.categoryId, tenantId: tid }, select: { id: true } });
      if (!cat) return fail("Please fix the highlighted fields.", { categoryId: "Category not found." });
    }
    const isMedical = ctx.category.modules.includes("medical");
    const data = {
      slug: d.slug,
      name: json(d.name),
      shortDesc: json(d.shortDesc),
      description: json(d.description),
      categoryId: d.categoryId,
      price: d.price,
      comparePrice: d.comparePrice != null && d.comparePrice > d.price ? d.comparePrice : null,
      costPrice: d.costPrice,
      sku: d.sku || null,
      stock: d.stock,
      trackStock: d.trackStock,
      images: d.images.filter(Boolean),
      attributes: json(buildAttributes(d.attributes, d.specs)),
      tags: Array.from(new Set(d.tags.map((x) => x.toLowerCase()))),
      isFeatured: d.isFeatured,
      isActive: d.isActive,
      requiresPrescription: isMedical ? d.requiresPrescription : false,
      genericName: isMedical ? d.genericName || null : null,
      manufacturer: d.manufacturer || null,
      dosageForm: isMedical ? d.dosageForm || null : null,
      strength: isMedical ? d.strength || null : null,
      seo: json({ ...(d.seoTitle ? { title: d.seoTitle } : {}), ...(d.seoDescription ? { description: d.seoDescription } : {}) }),
      // payment / fulfilment rules (quote.ts): only written when the form sends them, so an older form keeps the values
      ...(d.codAllowed !== undefined ? { codAllowed: d.codAllowed } : {}),
      ...(d.madeToOrder !== undefined ? { madeToOrder: d.madeToOrder } : {}),
      ...(d.leadTimeDays !== undefined ? { leadTimeDays: d.leadTimeDays && d.leadTimeDays > 0 ? d.leadTimeDays : null } : {}),
      ...(d.advanceType !== undefined ? { advanceType: d.advanceType, advanceValue: d.advanceType === "PERCENT" || d.advanceType === "FIXED" ? (d.advanceValue ?? 0) : 0 } : {}),
    };

    const productId = await db.$transaction(async (tx) => {
      let pid: string;
      if (id) {
        const existing = await tx.product.findFirst({ where: { id, tenantId: tid }, select: { id: true } });
        if (!existing) throw new Error("Product not found.");
        await tx.product.update({ where: { id }, data });
        pid = id;
      } else {
        const count = await tx.product.count({ where: { tenantId: tid } });
        const row = await tx.product.create({ data: { ...data, tenantId: tid, sortOrder: count } });
        pid = row.id;
      }
      // variants sync
      const existing = await tx.productVariant.findMany({ where: { productId: pid, tenantId: tid }, select: { id: true } });
      const existingIds = new Set(existing.map((v) => v.id));
      const keepIds = new Set(d.variants.map((v) => v.id).filter((x): x is string => !!x && existingIds.has(x)));
      const toDelete = existing.filter((v) => !keepIds.has(v.id)).map((v) => v.id);
      if (toDelete.length) await tx.productVariant.deleteMany({ where: { id: { in: toDelete }, tenantId: tid } });
      for (const v of d.variants) {
        const vdata = { name: v.name, options: json(v.options), price: v.price, sku: v.sku || null, stock: v.stock, imageUrl: v.imageUrl || null, isActive: v.isActive };
        if (v.id && keepIds.has(v.id)) await tx.productVariant.update({ where: { id: v.id }, data: vdata });
        else await tx.productVariant.create({ data: { ...vdata, tenantId: tid, productId: pid } });
      }
      return pid;
    });

    await adminAudit(ctx, id ? "product.update" : "product.create", "Product", productId, { slug: d.slug });
    revalidateTenant(ctx.tenant.id);
    return success(id ? "Product updated." : "Product created.", { id: productId });
  } catch (e) {
    // two admins saving the same slug at the same time: the pre-check passed for both, the unique index caught the loser
    if (isUniqueViolation(e)) return fail("Please fix the highlighted fields.", { slug: "Another product already uses this slug. Choose a different one." });
    return fail((e as Error).message);
  }
}

/**
 * Delete a product. When the product appears in any order it is archived (hidden, un-featured) instead, so order history,
 * reports and the admin order → product links keep working. Products with no order history are removed for real.
 */
export async function deleteProduct(id: string): Promise<ActionResult<{ archived: boolean }>> {
  try {
    const ctx = await requireTenantAdminAction();
    const tid = ctx.tenant.id;
    const product = await db.product.findFirst({ where: { id, tenantId: tid }, select: { id: true, _count: { select: { orderItems: true } } } });
    if (!product) return fail("Not found.");
    const orders = product._count.orderItems;
    if (orders > 0) {
      await db.product.updateMany({ where: { id, tenantId: tid }, data: { isActive: false, isFeatured: false } });
      await adminAudit(ctx, "product.archive", "Product", id, { orderItems: orders });
      revalidateTenant(ctx.tenant.id);
      return success(`This product is part of ${orders} past order line${orders === 1 ? "" : "s"}, so it was hidden from the shop instead of deleted. Its order history stays intact.`, { archived: true });
    }
    const { count } = await db.product.deleteMany({ where: { id, tenantId: tid } });
    if (!count) return fail("Not found.");
    await adminAudit(ctx, "product.delete", "Product", id);
    revalidateTenant(ctx.tenant.id);
    return success("Product deleted.", { archived: false });
  } catch (e) {
    return fail((e as Error).message);
  }
}

export async function toggleProductFlag(id: string, flag: "isActive" | "isFeatured", value: boolean): Promise<ActionResult> {
  try {
    const ctx = await requireTenantAdminAction();
    if (flag !== "isActive" && flag !== "isFeatured") return fail("Invalid flag.");
    const { count } = await db.product.updateMany({ where: { id, tenantId: ctx.tenant.id }, data: { [flag]: !!value } });
    if (!count) return fail("Not found.");
    await adminAudit(ctx, `product.${flag}`, "Product", id, { value });
    revalidateTenant(ctx.tenant.id);
    return success(flag === "isActive" ? (value ? "Product is now visible." : "Product hidden from the shop.") : value ? "Marked as featured." : "Removed from featured.");
  } catch (e) {
    return fail((e as Error).message);
  }
}

/* ═══════════════════════════════ admin: categories ═══════════════════════════════ */

export async function upsertCategory(id: string | null, input: unknown): Promise<ActionResult<{ id: string }>> {
  try {
    const ctx = await requireTenantAdminAction();
    const parsed = categoryInputSchema.safeParse(input);
    if (!parsed.success) return fromZod(parsed.error);
    const d = parsed.data;
    const tid = ctx.tenant.id;
    const clash = await db.productCategory.findFirst({ where: { tenantId: tid, slug: d.slug, ...(id ? { NOT: { id } } : {}) }, select: { id: true } });
    if (clash) return fail("Please fix the highlighted fields.", { slug: "Another category already uses this slug." });
    if (d.parentId) {
      if (d.parentId === id) return fail("Please fix the highlighted fields.", { parentId: "A category cannot be its own parent." });
      const parent = await db.productCategory.findFirst({ where: { id: d.parentId, tenantId: tid }, select: { id: true, parentId: true } });
      if (!parent) return fail("Please fix the highlighted fields.", { parentId: "Parent category not found." });
      if (id && parent.parentId === id) return fail("Please fix the highlighted fields.", { parentId: "Cannot nest under one of this category's children." });
    }
    const data = { name: json(d.name), slug: d.slug, parentId: d.parentId, imageUrl: d.imageUrl || null, sortOrder: d.sortOrder, isActive: d.isActive };
    let row;
    if (id) {
      const existing = await db.productCategory.findFirst({ where: { id, tenantId: tid }, select: { id: true } });
      if (!existing) return fail("Not found.");
      row = await db.productCategory.update({ where: { id }, data });
    } else {
      row = await db.productCategory.create({ data: { ...data, tenantId: tid } });
    }
    await adminAudit(ctx, id ? "product_category.update" : "product_category.create", "ProductCategory", row.id);
    revalidateTenant(ctx.tenant.id);
    return success(id ? "Category updated." : "Category added.", { id: row.id });
  } catch (e) {
    if (isUniqueViolation(e)) return fail("Please fix the highlighted fields.", { slug: "Another category already uses this slug. Choose a different one." });
    return fail((e as Error).message);
  }
}

export async function deleteCategory(id: string): Promise<ActionResult> {
  try {
    const ctx = await requireTenantAdminAction();
    const { count } = await db.productCategory.deleteMany({ where: { id, tenantId: ctx.tenant.id } });
    if (!count) return fail("Not found.");
    await adminAudit(ctx, "product_category.delete", "ProductCategory", id);
    revalidateTenant(ctx.tenant.id);
    return success("Category deleted. Its products are now uncategorised.");
  } catch (e) {
    return fail((e as Error).message);
  }
}

/* ═══════════════════════════════ admin: orders ═══════════════════════════════ */

const pretty = (s: string) => s.toLowerCase().replace(/_/g, " ");

/**
 * Move a shop order along the fulfilment state machine (see ORDER_TRANSITIONS).
 *  - Illegal jumps (DELIVERED → PENDING, re-opening a CANCELLED order …) are refused with a clear message.
 *  - Concurrency: the update is `updateMany where status = <status we read>`, so two staff members acting on a stale
 *    screen cannot both apply a transition; the loser is told to refresh.
 *  - Stock is handed back exactly once, on the first entry into a releasing status, and only ever incremented here.
 *    Terminal statuses cannot be re-activated, so stock can never be driven negative by status changes.
 *  - Same status + note = "add a note to the timeline" (no transition).
 */
export async function updateOrderStatus(id: string, status: string, note?: string): Promise<ActionResult<{ status: OrderStatusValue }>> {
  try {
    const ctx = await requireTenantAdminAction();
    const s = orderStatusSchema.safeParse(status);
    if (!s.success) return fail("Invalid status.");
    const tid = ctx.tenant.id;
    const cleanNote = (note ?? "").trim().slice(0, 500);
    const next = s.data;

    const outcome = await db.$transaction(async (tx) => {
      const order = await tx.order.findFirst({ where: { id, tenantId: tid }, include: { items: true } });
      if (!order) return { kind: "missing" as const };
      const current = order.status as OrderStatusValue;
      if (!canTransitionOrder(current, next)) {
        const allowed = ORDER_TRANSITIONS[current];
        return { kind: "illegal" as const, current, allowed };
      }
      if (current === next && !cleanNote) return { kind: "noop" as const, current };

      const timeline = asTimeline(order.timeline);
      timeline.push({ status: next, at: new Date().toISOString(), ...(cleanNote ? { note: cleanNote } : {}) });
      // optimistic concurrency guard: only apply if nobody changed the status since we read it
      const r = await tx.order.updateMany({ where: { id: order.id, tenantId: tid, status: current }, data: { status: next, timeline: json(timeline) } });
      if (!r.count) return { kind: "conflict" as const };

      const releasesNow = STOCK_RELEASING_STATUSES.includes(next) && !STOCK_RELEASING_STATUSES.includes(current);
      let couponReleased = false;
      if (releasesNow) {
        await restoreStock(tx, tid, order.items);
        // give the coupon use back exactly once, with the stock (security 1-G); never below 0
        if (order.couponCode) {
          const r = await tx.coupon.updateMany({ where: { tenantId: tid, code: { equals: order.couponCode, mode: "insensitive" }, usedCount: { gt: 0 } }, data: { usedCount: { decrement: 1 } } });
          couponReleased = r.count > 0;
        }
      }
      return { kind: "ok" as const, from: current, restored: releasesNow, couponReleased };
    });

    if (outcome.kind === "missing") return fail("Order not found.");
    if (outcome.kind === "illegal") {
      const hint = outcome.allowed.length ? `From ${pretty(outcome.current)} it can only go to: ${outcome.allowed.map(pretty).join(", ")}.` : `A ${pretty(outcome.current)} order is final; place a new order instead.`;
      return fail(`Cannot change this order from ${pretty(outcome.current)} to ${pretty(next)}. ${hint}`);
    }
    if (outcome.kind === "conflict") return fail("This order was just updated by someone else. Refresh the page and try again.");
    if (outcome.kind === "noop") return success("No change.", { status: outcome.current });

    await adminAudit(ctx, "order.status", "Order", id, { from: outcome.from, to: next, note: cleanNote || undefined, stockRestored: outcome.restored, couponReleased: outcome.couponReleased || undefined });
    revalidateTenant(ctx.tenant.id);
    const msg = outcome.from === next ? "Note added to the timeline." : `Order marked as ${pretty(next)}.${outcome.restored ? " Stock for its items has been restored." : ""}`;
    return success(msg, { status: next });
  } catch (e) {
    return fail((e as Error).message);
  }
}

/**
 * Hand the items of a cancelled / returned order back to the shelf (increment only; skips untracked products and lines
 * that were made to order: their stock was never decremented at checkout).
 */
async function restoreStock(tx: Prisma.TransactionClient, tenantId: string, items: { productId: string | null; variantId: string | null; quantity: number; madeToOrder?: boolean }[]) {
  for (const it of items) {
    if (!it.productId || it.quantity <= 0 || it.madeToOrder) continue;
    const product = await tx.product.findFirst({ where: { id: it.productId, tenantId }, select: { trackStock: true } });
    if (!product?.trackStock) continue;
    if (it.variantId) await tx.productVariant.updateMany({ where: { id: it.variantId, tenantId }, data: { stock: { increment: it.quantity } } });
    else await tx.product.updateMany({ where: { id: it.productId, tenantId }, data: { stock: { increment: it.quantity } } });
  }
}

/* ═══════════════════════════════ admin: coupons ═══════════════════════════════ */

export async function upsertCoupon(id: string | null, input: unknown): Promise<ActionResult<{ id: string }>> {
  try {
    const ctx = await requireTenantAdminAction();
    const parsed = couponInputSchema.safeParse(input);
    if (!parsed.success) return fromZod(parsed.error);
    const d = parsed.data;
    if (d.type === "PERCENT" && d.value > 100) return fail("Please fix the highlighted fields.", { value: "Percentage cannot exceed 100." });
    let expiresAt: Date | null = null;
    if (d.expiresAt) {
      expiresAt = pkEndOfDay(d.expiresAt);
      if (!expiresAt) return fail("Please fix the highlighted fields.", { expiresAt: "Enter the expiry date as YYYY-MM-DD." });
    }
    const tid = ctx.tenant.id;
    const clash = await db.coupon.findFirst({ where: { tenantId: tid, code: { equals: d.code, mode: "insensitive" }, ...(id ? { NOT: { id } } : {}) }, select: { id: true } });
    if (clash) return fail("Please fix the highlighted fields.", { code: "This code already exists." });
    const data = { code: d.code, type: d.type, value: d.value, minOrder: d.minOrder, maxUses: d.maxUses, expiresAt, isActive: d.isActive };
    let row;
    if (id) {
      const existing = await db.coupon.findFirst({ where: { id, tenantId: tid }, select: { id: true } });
      if (!existing) return fail("Not found.");
      row = await db.coupon.update({ where: { id }, data });
    } else row = await db.coupon.create({ data: { ...data, tenantId: tid } });
    await adminAudit(ctx, id ? "coupon.update" : "coupon.create", "Coupon", row.id, { code: d.code });
    revalidateTenant(ctx.tenant.id);
    return success(id ? "Coupon updated." : "Coupon created.", { id: row.id });
  } catch (e) {
    if (isUniqueViolation(e)) return fail("Please fix the highlighted fields.", { code: "This code already exists. Choose a different code." });
    return fail((e as Error).message);
  }
}

export async function deleteCoupon(id: string): Promise<ActionResult> {
  try {
    const ctx = await requireTenantAdminAction();
    const { count } = await db.coupon.deleteMany({ where: { id, tenantId: ctx.tenant.id } });
    if (!count) return fail("Not found.");
    await adminAudit(ctx, "coupon.delete", "Coupon", id);
    revalidateTenant(ctx.tenant.id);
    return success("Coupon deleted.");
  } catch (e) {
    return fail((e as Error).message);
  }
}

/* ═══════════════════════════════ admin: shipping zones ═══════════════════════════════ */

export async function upsertShippingZone(id: string | null, input: unknown): Promise<ActionResult<{ id: string }>> {
  try {
    const ctx = await requireTenantAdminAction();
    const parsed = shippingZoneInputSchema.safeParse(input);
    if (!parsed.success) return fromZod(parsed.error);
    const d = parsed.data;
    const tid = ctx.tenant.id;
    const cities = Array.from(new Set(d.cities.map((c) => c.trim()).filter(Boolean)));
    const data = { name: d.name, cities, fee: d.fee, freeAbove: d.freeAbove, etaDays: d.etaDays || null, sortOrder: d.sortOrder, isActive: d.isActive };
    let row;
    if (id) {
      const existing = await db.shippingZone.findFirst({ where: { id, tenantId: tid }, select: { id: true } });
      if (!existing) return fail("Not found.");
      row = await db.shippingZone.update({ where: { id }, data });
    } else row = await db.shippingZone.create({ data: { ...data, tenantId: tid } });
    await adminAudit(ctx, id ? "shipping_zone.update" : "shipping_zone.create", "ShippingZone", row.id);
    revalidateTenant(ctx.tenant.id);
    return success(id ? "Zone updated." : "Zone added.", { id: row.id });
  } catch (e) {
    return fail((e as Error).message);
  }
}

export async function deleteShippingZone(id: string): Promise<ActionResult> {
  try {
    const ctx = await requireTenantAdminAction();
    const { count } = await db.shippingZone.deleteMany({ where: { id, tenantId: ctx.tenant.id } });
    if (!count) return fail("Not found.");
    await adminAudit(ctx, "shipping_zone.delete", "ShippingZone", id);
    revalidateTenant(ctx.tenant.id);
    return success("Zone deleted.");
  } catch (e) {
    return fail((e as Error).message);
  }
}

/* ═══════════════════════════════ admin: prescriptions ═══════════════════════════════ */

export async function updatePrescriptionStatus(id: string, status: string): Promise<ActionResult> {
  try {
    const ctx = await requireTenantAdminAction();
    const s = prescriptionStatusSchema.safeParse(status);
    if (!s.success) return fail("Invalid status.");
    const { count } = await db.prescription.updateMany({ where: { id, tenantId: ctx.tenant.id }, data: { status: s.data } });
    if (!count) return fail("Not found.");
    await adminAudit(ctx, "prescription.status", "Prescription", id, { status: s.data });
    revalidateTenant(ctx.tenant.id);
    return success(`Prescription marked as ${s.data.toLowerCase()}.`);
  } catch (e) {
    return fail((e as Error).message);
  }
}
