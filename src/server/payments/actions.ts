"use server";

/**
 * Payment server actions.
 *  - Tenant admin: savePaymentSettings (manual methods + COD rules; /admin/payments)
 *  - Visitor (order link holder): submitPaymentReference (transfer reference + optional screenshot for a manual payment)
 */
import { db, dbErrorMessage, json } from "@/server/db";
import { revalidateTenant } from "@/server/revalidate";
import { readTenantSettings, updateTenantSettings } from "@/server/settings/store";
import { AuthError, requireRole, requireTenantAdminAction } from "@/server/auth/guards";
import { audit } from "@/server/audit";
import { notifyTenant } from "@/server/notify";
import { requireRequestTenant, currentLang } from "@/server/site";
import { clientIp, rateLimit } from "@/server/rate-limit";
import { hasModule } from "@/modules/shared/module-gate";
import { fail, success, type ActionResult } from "@/lib/action-result";
import { t, ui } from "@/lib/i18n";
import { errorFields, log } from "@/lib/log";
import { formatPKR } from "@/lib/utils";
import { m, PAYMENT_REFERENCE_NOTE } from "@/modules/ecommerce/messages";
import { verifyOrderToken } from "@/modules/ecommerce/order-token";
import { orderLabel } from "@/modules/ecommerce/pricing";
import { asTimeline } from "@/modules/ecommerce/mappers";
import { paymentReferenceSchema } from "@/modules/ecommerce/schemas";
import { enabledManualMethods, PAYMENT_MESSAGES, paymentFieldErrors, paymentSettingsWriteSchema, type PaymentSettings } from "./settings";
import { syncOrderPayment } from "./ledger";
import { enabledOnlineMethods } from "./registry";
import { isManualMethod, paymentMethodLabel } from "./types";
import { PAYMENT_PROOF_FOLDER } from "./constants";

/** Last 4 characters of every payout account, so the activity log shows WHICH account was set without storing it. */
function accountFingerprints(p: PaymentSettings): string[] {
  const tail = (s: string) => (s ? `…${s.replace(/[\s-]/g, "").slice(-4)}` : "");
  const out = p.bank.accounts.map((a) => `bank ${a.bank} ${tail(a.iban || a.accountNumber)}`);
  for (const k of ["jazzcash", "easypaisa", "raast", "nayapay", "sadapay"] as const) if (p[k].number) out.push(`${k} ${tail(p[k].number)}`);
  // C2: the payment link decides where customers pay too, so a changed link is reported like a changed account
  if (p.paymentLink.url) out.push(`payment link ${p.paymentLink.url}`);
  return out;
}

/**
 * Save the payments page: COD switch (settings.commerce.codEnabled) + settings.payments, in ONE settings transaction
 * (re-read inside, only these two keys replaced). OWNER / ADMIN only: payout account numbers decide where customers send
 * money. A change of payout details is e-mailed to the store's notification address.
 */
export async function savePaymentSettings(input: unknown): Promise<ActionResult<{ codEnabled: boolean; payments: PaymentSettings }>> {
  try {
    const ctx = await requireTenantAdminAction();
    requireRole(ctx.user, ["OWNER", "ADMIN"]);
    if (!ctx.category.modules.includes("ecommerce")) return fail("Not available for this business type.");
    const raw = (input && typeof input === "object" ? input : {}) as { codEnabled?: unknown; payments?: unknown };
    if (typeof raw.codEnabled !== "boolean") return fail(PAYMENT_MESSAGES.fixFields, { codEnabled: "Choose whether cash on delivery is on or off" });
    const parsed = paymentSettingsWriteSchema.safeParse(raw.payments ?? {});
    if (!parsed.success) return fail(PAYMENT_MESSAGES.fixFields, paymentFieldErrors(parsed.error));
    const codEnabled = raw.codEnabled;
    // "delivery charge in advance" needs a way to pay it up front, otherwise every COD order would be blocked
    if (codEnabled && parsed.data.cod.shippingInAdvance && enabledManualMethods(parsed.data).length === 0 && (await enabledOnlineMethods(ctx.tenant.id)).length === 0) {
      return fail(PAYMENT_MESSAGES.fixFields, { "cod.shippingInAdvance": PAYMENT_MESSAGES.needPrepay });
    }

    const before = await readTenantSettings(ctx.tenant.id);
    const saved = await updateTenantSettings(ctx.tenant.id, (latest) => ({ ...latest, commerce: { ...latest.commerce, codEnabled }, payments: parsed.data }));

    const beforePrints = accountFingerprints(before.payments).join(" | ");
    const afterPrints = accountFingerprints(saved.payments).join(" | ");
    await audit({
      tenantId: ctx.tenant.id,
      actorKind: "TENANT",
      actorId: ctx.user.id,
      actorName: ctx.user.name,
      action: "settings.update",
      entity: "Tenant",
      entityId: ctx.tenant.id,
      meta: { section: "payments", codEnabled, methods: enabledManualMethods(saved.payments), accounts: afterPrints || "none", accountsChanged: beforePrints !== afterPrints },
    });
    if (beforePrints !== afterPrints) {
      notifyTenant(ctx, {
        subject: "Payment account details were changed",
        text: [
          `${ctx.user.name} changed the accounts customers pay to on ${ctx.host}.`,
          `Before: ${beforePrints || "none"}`,
          `Now: ${afterPrints || "none"}`,
          "",
          "If this was not you or your team, sign in and check Payments immediately, and change your password.",
        ].join("\n"),
      }).catch(() => undefined);
    }
    revalidateTenant(ctx.tenant.id);
    return success("Payment settings saved.", { codEnabled: saved.commerce.codEnabled, payments: saved.payments });
  } catch (e) {
    if (e instanceof AuthError) return fail(e.message);
    return fail(dbErrorMessage(e));
  }
}

/**
 * The customer sends the transaction reference (and optionally a screenshot) for the open manual payment of an order.
 * Authorised by the order link token (HMAC), like the order page. The payment moves to PENDING_VERIFICATION; staff verify
 * it in admin (C4). A typo can be corrected while the payment is still unverified.
 */
export async function submitPaymentReference(input: unknown): Promise<ActionResult<{ status: "PENDING_VERIFICATION" }>> {
  const tc = await requireRequestTenant();
  const lang = await currentLang();
  if (!hasModule(tc, "ecommerce")) return fail(m("notAvailable", lang));
  if (tc.tenant.status === "SUSPENDED") return fail(m("storeUnavailable", lang));
  const parsed = paymentReferenceSchema.safeParse(input);
  if (!parsed.success) {
    const keys = new Set(parsed.error.issues.map((i) => String(i.path[0] ?? "")));
    if (keys.has("reference")) return fail(m("fixFields", lang), { reference: m("referenceInvalid", lang) });
    return fail(m("invalidRequest", lang));
  }
  const d = parsed.data;
  if (d.website) return success(m("referenceSaved", lang), { status: "PENDING_VERIFICATION" });
  const tid = tc.tenant.id;
  if (!verifyOrderToken("shop", tid, d.number, d.token)) return fail(m("linkExpired", lang));

  const ip = await clientIp();
  const rl = await rateLimit({ bucket: `payref:${ip}`, limit: 10, windowSec: 600, tenantId: tid });
  const rlOrder = await rateLimit({ bucket: `payref:order:${d.number}`, limit: 6, windowSec: 3600, tenantId: tid });
  if (!rl.ok || !rlOrder.ok) return fail(m("tooManyRequests", lang));

  try {
    let proofId: string | null = null;
    if (d.proofMediaId) {
      const media = await db.media.findFirst({ where: { id: d.proofMediaId, tenantId: tid, visibility: "PRIVATE", confirmed: true, folder: PAYMENT_PROOF_FOLDER }, select: { id: true } });
      if (!media) return fail(m("fixFields", lang), { proofMediaId: m("proofInvalid", lang) });
      proofId = media.id;
    }

    const outcome = await db.$transaction(async (tx) => {
      const order = await tx.order.findFirst({ where: { tenantId: tid, number: d.number }, select: { id: true, number: true, timeline: true, payments: { orderBy: { createdAt: "asc" } } } });
      if (!order) return { kind: "missing" as const };
      const open = [...order.payments].reverse().find((p) => isManualMethod(p.method) && p.kind !== "REFUND" && (p.status === "PENDING" || p.status === "PENDING_VERIFICATION"));
      if (!open) return { kind: "closed" as const };
      const history = Array.isArray((open.raw as { references?: unknown })?.references) ? ((open.raw as { references: unknown[] }).references as unknown[]).slice(-9) : [];
      const r = await tx.payment.updateMany({
        where: { id: open.id, tenantId: tid, status: { in: ["PENDING", "PENDING_VERIFICATION"] } },
        data: {
          reference: d.reference,
          ...(proofId ? { proofMediaId: proofId } : {}),
          status: "PENDING_VERIFICATION",
          raw: json({ ...(open.raw && typeof open.raw === "object" && !Array.isArray(open.raw) ? open.raw : {}), references: [...history, { at: new Date().toISOString(), reference: d.reference, proof: !!proofId }] }),
        },
      });
      if (!r.count) return { kind: "closed" as const };
      if (open.status === "PENDING") {
        const timeline = asTimeline(order.timeline);
        const last = timeline[timeline.length - 1];
        timeline.push({ status: last?.status ?? "PENDING", at: new Date().toISOString(), note: PAYMENT_REFERENCE_NOTE });
        await tx.order.updateMany({ where: { id: order.id, tenantId: tid }, data: { timeline: json(timeline) } });
      }
      await syncOrderPayment(tx, tid, order.id);
      return { kind: "ok" as const, orderId: order.id, method: open.method, amount: open.amount, corrected: open.status === "PENDING_VERIFICATION" };
    });
    if (outcome.kind === "missing") return fail(m("orderNotFound", lang));
    if (outcome.kind === "closed") return fail(m("paymentNotPending", lang));

    const label = orderLabel(tc.settings.commerce.orderPrefix, d.number);
    notifyTenant(tc, {
      subject: `Payment ${outcome.corrected ? "reference corrected" : "sent"} for ${label}: ${formatPKR(outcome.amount)} via ${paymentMethodLabel(outcome.method, "en")}`,
      text: [
        `The customer reports paying ${formatPKR(outcome.amount)} by ${paymentMethodLabel(outcome.method, "en")} for order ${label}.`,
        `Transaction reference: ${d.reference}`,
        proofId ? "A screenshot of the transfer is attached to the payment in admin." : "No screenshot was uploaded.",
        "Check the amount in your bank / wallet app before confirming the order.",
        `Open admin: https://${tc.host}/admin/orders/${outcome.orderId}`,
      ].join("\n"),
    }).catch(() => undefined);
    return success(m("referenceSaved", lang), { status: "PENDING_VERIFICATION" });
  } catch (e) {
    log.error("payment.reference_failed", { tenantId: tid, ...errorFields(e) });
    return fail(t(ui.somethingWrong, lang));
  }
}
