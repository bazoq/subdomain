import "server-only";
import { db } from "@/server/db";
import type { TenantContext } from "@/server/tenant";
import { log } from "@/lib/log";
import { checkoutPaymentConfig, manualInstructions, type CheckoutPaymentConfig, type PaymentSettings } from "./settings";
import { onlineProviders } from "./providers";
import { configComplete, loadGatewayInput, readPublic } from "./providers/config";
import { isManualMethod, onlineMethodKey, providerOf, type ManualMethodKey, type OnlineMethodInfo, type PaymentProvider } from "./types";

/**
 * Payment provider registry: manual methods (C1, built from Tenant.settings.payments) and online gateways (C2, built
 * from PaymentGatewayConfig rows + providers/index.ts).
 */

/** Manual provider: "creating" a payment only returns the account details to pay to (nothing leaves the server). */
export function manualProvider(method: ManualMethodKey, settings: PaymentSettings): PaymentProvider {
  return {
    key: method,
    kind: "manual",
    async createPayment(_order, amount) {
      const instructions = manualInstructions(settings, method, amount);
      if (!instructions) throw new Error(`payment method ${method} is not configured`);
      return instructions;
    },
  };
}

/**
 * Online gateways the tenant has enabled and that have an adapter. C2: decrypt `secretCipher` here (or in the adapter
 * factory) — the decrypted secrets must never be returned to a client component.
 */
export async function enabledOnlineMethods(tenantId: string): Promise<OnlineMethodInfo[]> {
  const known = Object.keys(onlineProviders);
  if (!known.length) return [];
  try {
    const rows = await db.paymentGatewayConfig.findMany({ where: { tenantId, enabled: true, provider: { in: known } }, select: { provider: true, publicConfig: true }, orderBy: { provider: "asc" } });
    // C2: only gateways whose credentials are complete (and whose secrets can be opened on this server)
    return rows.filter((r) => configComplete(r.provider, readPublic(r.publicConfig))).map((r) => {
      const def = onlineProviders[r.provider];
      return { key: onlineMethodKey(r.provider), label: def.label, description: def.description, icon: def.icon ?? "credit-card" };
    });
  } catch (e) {
    // a gateway lookup failure must not take the checkout down: manual methods + COD still work
    log.warn("payments.online_lookup_failed", { tenantId, error: (e as Error).message });
    return [];
  }
}

/** Everything the checkout (client + placeOrder) needs about the store's payment options. */
export async function getCheckoutPaymentConfig(tc: Pick<TenantContext, "tenant" | "settings">): Promise<CheckoutPaymentConfig> {
  return checkoutPaymentConfig(tc.settings, await enabledOnlineMethods(tc.tenant.id));
}

/** Provider for a method key, or null (COD has no provider; unknown / disabled online methods → null). */
export async function getPaymentProvider(tc: Pick<TenantContext, "tenant" | "settings" | "host">, method: string): Promise<PaymentProvider | null> {
  if (isManualMethod(method)) return manualProvider(method, tc.settings.payments);
  const provider = providerOf(method);
  if (!provider || !onlineProviders[provider]) return null;
  // C2: enabled + complete config row, secrets decrypted server-side only
  const input = await loadGatewayInput(tc.tenant.id, tc.host, provider, true);
  return input ? onlineProviders[provider].create(input) : null;
}
