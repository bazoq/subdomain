"use server";

/**
 * Gateway server actions (C2).
 *  - Tenant admin (OWNER / ADMIN): saveGatewayConfig, testGatewayConnection (/admin/payments)
 *  - Visitor holding the order link: retryOnlinePayment ("Pay now" / "Try again" on the order page and account pages)
 */
import { headers } from "next/headers";
import { z } from "zod";
import { db, dbErrorMessage, json } from "@/server/db";
import { revalidateTenant } from "@/server/revalidate";
import { AuthError, requireRole, requireTenantAdminAction } from "@/server/auth/guards";
import { audit } from "@/server/audit";
import { notifyTenant } from "@/server/notify";
import { requireRequestTenant, currentLang } from "@/server/site";
import { clientIp, rateLimit } from "@/server/rate-limit";
import { secretBoxConfigured, secretHint, sealSecret } from "@/server/crypto/secret-box";
import { hasModule } from "@/modules/shared/module-gate";
import { verifyOrderToken } from "@/modules/ecommerce/order-token";
import { fail, success, type ActionResult } from "@/lib/action-result";
import { ls, t } from "@/lib/i18n";
import { errorFields, log } from "@/lib/log";
import { gatewayEntry, gatewayFieldError } from "./catalog";
import { gatewayFactories } from "./index";
import { gatewayAdapter, gatewaySecretContext, openGatewaySecrets, readPublic } from "./config";
import { mockAllowed } from "./mock";
import { retryOnlinePaymentFor } from "./flow";
import { listGatewayViews, type GatewayView } from "./views";

const saveSchema = z.object({
  provider: z.string().regex(/^[a-z0-9_-]{2,32}$/),
  enabled: z.boolean(),
  sandbox: z.boolean(),
  fields: z.record(z.string(), z.string().max(400)).default({}),
  secrets: z.record(z.string(), z.object({ action: z.enum(["keep", "set", "remove"]), value: z.string().max(400).optional() })).default({}),
});
export type SaveGatewayInput = z.input<typeof saveSchema>;

async function adminOrigin(host: string): Promise<string> {
  const h = await headers();
  const raw = (h.get("host") ?? host).toLowerCase();
  const withPort = raw.split(":")[0] === host ? raw : host;
  return `${host.endsWith("localhost") ? "http" : "https"}://${withPort}`;
}

/** Save one gateway's settings. Secrets: "set" replaces, "remove" deletes, "keep" leaves the stored value. */
export async function saveGatewayConfig(input: unknown): Promise<ActionResult<{ view: GatewayView }>> {
  try {
    const ctx = await requireTenantAdminAction();
    requireRole(ctx.user, ["OWNER", "ADMIN"]);
    if (!ctx.category.modules.includes("ecommerce")) return fail("Not available for this business type.");
    const parsed = saveSchema.safeParse(input);
    if (!parsed.success) return fail("Invalid request.");
    const d = parsed.data;
    const entry = gatewayEntry(d.provider);
    if (!entry || !(d.provider in gatewayFactories)) return fail(entry?.devOnly ? "The test gateway cannot be used on the live site." : "Unknown payment gateway.");
    if (entry.devOnly && !mockAllowed()) return fail("The test gateway cannot be used on the live site.");

    const tid = ctx.tenant.id;
    const errors: Record<string, string> = {};
    const row = await db.paymentGatewayConfig.findUnique({ where: { tenantId_provider: { tenantId: tid, provider: d.provider } } });
    const before = readPublic(row?.publicConfig);
    const secretFields = entry.fields.filter((f) => f.secret);
    if (secretFields.length && !secretBoxConfigured()) return fail("Gateway credentials cannot be stored: the server has no SETTINGS_ENCRYPTION_KEY. Ask the platform owner to set it (see docs/DEPLOY.md).");

    const fields: Record<string, string> = {};
    for (const f of entry.fields.filter((x) => !x.secret)) {
      const v = (d.fields[f.key] ?? "").trim();
      const err = v || d.enabled ? gatewayFieldError(f, v) : null;
      if (err) errors[`fields.${f.key}`] = err;
      else if (v) fields[f.key] = v;
    }

    const stored = openGatewaySecrets(tid, d.provider, row?.secretCipher ?? null);
    const secrets: Record<string, string> = {};
    const hints: Record<string, string> = {};
    const changedSecrets: string[] = [];
    for (const f of secretFields) {
      const a = d.secrets[f.key] ?? { action: "keep" as const };
      if (a.action === "set") {
        const v = (a.value ?? "").trim();
        const err = gatewayFieldError({ ...f, required: true }, v);
        if (err) errors[`secrets.${f.key}`] = err;
        else {
          secrets[f.key] = v;
          hints[f.key] = secretHint(v);
          changedSecrets.push(f.key);
        }
      } else if (a.action === "remove") {
        if (before.secretsSet.includes(f.key)) changedSecrets.push(f.key);
      } else if (before.secretsSet.includes(f.key)) {
        if (stored === null || stored[f.key] === undefined) errors[`secrets.${f.key}`] = `${f.label} can no longer be read (the encryption key changed). Enter it again.`;
        else {
          secrets[f.key] = stored[f.key];
          if (before.hints[f.key]) hints[f.key] = before.hints[f.key];
        }
      }
      if (d.enabled && f.required && !secrets[f.key] && !errors[`secrets.${f.key}`]) errors[`secrets.${f.key}`] = `${f.label} is required to turn ${entry.name} on`;
    }
    if (Object.keys(errors).length) return fail("Please fix the highlighted fields.", errors);

    const secretsSet = Object.keys(secrets);
    const publicConfig = { fields, secretsSet, hints };
    const secretCipher = secretsSet.length ? sealSecret(JSON.stringify(secrets), gatewaySecretContext(tid, d.provider)) : null;
    await db.paymentGatewayConfig.upsert({
      where: { tenantId_provider: { tenantId: tid, provider: d.provider } },
      create: { tenantId: tid, provider: d.provider, enabled: d.enabled, sandbox: d.sandbox, publicConfig: json(publicConfig), secretCipher },
      update: { enabled: d.enabled, sandbox: d.sandbox, publicConfig: json(publicConfig), secretCipher },
    });

    const fieldsChanged = Object.keys({ ...before.fields, ...fields }).filter((k) => before.fields[k] !== fields[k]);
    const toggled = !!row?.enabled !== d.enabled || (row ? row.sandbox !== d.sandbox : false);
    await audit({
      tenantId: tid,
      actorKind: "TENANT",
      actorId: ctx.user.id,
      actorName: ctx.user.name,
      action: "settings.update",
      entity: "PaymentGatewayConfig",
      entityId: d.provider,
      // names only: never a credential value
      meta: { section: "payment_gateway", provider: d.provider, enabled: d.enabled, sandbox: d.sandbox, fieldsChanged, credentialsChanged: changedSecrets },
    });
    if (changedSecrets.length || fieldsChanged.length || toggled) {
      notifyTenant(ctx, {
        subject: `Payment gateway ${entry.name} settings were changed`,
        text: [
          `${ctx.user.name} changed the ${entry.name} gateway on ${ctx.host}: ${d.enabled ? "ON" : "OFF"}, ${d.sandbox ? "sandbox (test)" : "LIVE"}.`,
          fieldsChanged.length || changedSecrets.length ? `Changed: ${[...fieldsChanged, ...changedSecrets].join(", ")}` : "",
          "If this was not you or your team, sign in and check Payments immediately, and change your password.",
        ]
          .filter(Boolean)
          .join("\n"),
      }).catch(() => undefined);
    }
    revalidateTenant(tid);
    const view = (await listGatewayViews(tid, await adminOrigin(ctx.host))).find((v) => v.provider === d.provider) as GatewayView;
    return success(`${entry.name} saved.`, { view });
  } catch (e) {
    if (e instanceof AuthError) return fail(e.message);
    log.error("payment.gateway_save_failed", errorFields(e));
    return fail(dbErrorMessage(e));
  }
}

/** Harmless call with the SAVED credentials (nothing is charged). */
export async function testGatewayConnection(provider: unknown): Promise<ActionResult<{ ok: boolean }>> {
  try {
    const ctx = await requireTenantAdminAction();
    requireRole(ctx.user, ["OWNER", "ADMIN"]);
    if (typeof provider !== "string" || !(provider in gatewayFactories)) return fail("Unknown payment gateway.");
    const rl = await rateLimit({ bucket: `gwtest:${ctx.user.id}`, limit: 10, windowSec: 600, tenantId: ctx.tenant.id });
    if (!rl.ok) return fail("Too many tests. Try again in a few minutes.");
    const adapter = await gatewayAdapter(ctx.tenant.id, ctx.host, provider, false);
    if (!adapter?.testConnection) return fail("Save the complete credentials first.");
    const r = await adapter.testConnection();
    log.info("payment.gateway_test", { tenantId: ctx.tenant.id, provider, ok: r.ok });
    return r.ok ? success(r.message, { ok: true }) : fail(r.message);
  } catch (e) {
    if (e instanceof AuthError) return fail(e.message);
    log.error("payment.gateway_test_failed", errorFields(e));
    return fail("The test could not run. Please try again.");
  }
}

const RM = {
  linkExpired: ls("This link has expired. Open your order from the confirmation message again.", "یہ لنک پرانا ہو گیا ہے۔ تصدیقی پیغام سے اپنا آرڈر دوبارہ کھولیں۔"),
  tooMany: ls("Too many attempts. Please wait a few minutes and try again.", "بہت زیادہ کوششیں۔ چند منٹ بعد دوبارہ کوشش کریں۔"),
  paid: ls("This payment is already complete. Thank you!", "یہ ادائیگی پہلے ہی مکمل ہو چکی ہے۔ شکریہ!"),
  unavailable: ls("Online payment is not available for this order right now. Please contact us on WhatsApp.", "اس آرڈر کے لیے آن لائن ادائیگی فی الحال دستیاب نہیں۔ براہ کرم واٹس ایپ پر رابطہ کریں۔"),
  missing: ls("Order not found.", "آرڈر نہیں ملا۔"),
  failed: ls("Something went wrong. Please try again.", "کچھ غلط ہو گیا۔ براہ کرم دوبارہ کوشش کریں۔"),
  redirecting: ls("Opening the payment page…", "ادائیگی کا صفحہ کھل رہا ہے…"),
};

/** Start a new attempt for the order's unpaid online payment; authorised by the order link token. */
export async function retryOnlinePayment(input: unknown): Promise<ActionResult<{ redirectUrl?: string; paid?: boolean }>> {
  const tc = await requireRequestTenant();
  const lang = await currentLang();
  const raw = (input && typeof input === "object" ? input : {}) as { number?: unknown; token?: unknown };
  const number = typeof raw.number === "number" ? raw.number : Number(raw.number);
  if (!hasModule(tc, "ecommerce") || tc.tenant.status === "SUSPENDED") return fail(t(RM.unavailable, lang));
  if (!Number.isInteger(number) || !verifyOrderToken("shop", tc.tenant.id, number, raw.token)) return fail(t(RM.linkExpired, lang));
  const ip = await clientIp();
  const a = await rateLimit({ bucket: `payretry:${ip}`, limit: 10, windowSec: 600, tenantId: tc.tenant.id });
  const b = await rateLimit({ bucket: `payretry:order:${number}`, limit: 8, windowSec: 3600, tenantId: tc.tenant.id });
  if (!a.ok || !b.ok) return fail(t(RM.tooMany, lang));
  try {
    const r = await retryOnlinePaymentFor(tc, number);
    if (r.kind === "redirect") return success(t(RM.redirecting, lang), { redirectUrl: r.url });
    if (r.kind === "paid") return success(t(RM.paid, lang), { paid: true });
    return fail(t(r.kind === "missing" ? RM.missing : RM.unavailable, lang));
  } catch (e) {
    log.error("payment.retry_failed", { tenantId: tc.tenant.id, ...errorFields(e) });
    return fail(t(RM.failed, lang));
  }
}
