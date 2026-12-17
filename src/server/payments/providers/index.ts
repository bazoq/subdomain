/**
 * Online payment gateway adapters (workstream C2 owns this folder).
 *
 * Contract (src/server/payments/types.ts): each entry builds a PaymentProvider for one tenant from its decrypted
 * PaymentGatewayConfig row. `registry.ts` offers a gateway at checkout only when the tenant has an ENABLED, complete
 * config row for a provider listed here.
 *
 * createPayment never talks to the gateway: it only mints this attempt's merchant reference (stored by placeOrder as
 * Payment.providerRef) and returns a RELATIVE link to /api/pay/<provider>/start, which opens the gateway session from
 * the Payment row. Reasons: placeOrder only follows `kind: "redirect"` (JazzCash needs a form post), it does not pass
 * the Payment id, and a relative link works on every host and port.
 */
import "server-only";
import type { LocalizedString } from "@/lib/i18n";
import { onlineMethodKey, type PaymentIcon, type PaymentProvider } from "../types";
import { gatewayEntry } from "./catalog";
import { newProviderRef, startPath } from "./shared";
import type { GatewayAdapter, GatewayConfigInput } from "./adapter";
import { createSafepayAdapter } from "./safepay";
import { createJazzcashAdapter } from "./jazzcash";
import { createMockAdapter, mockAllowed } from "./mock";

export type { GatewayConfigInput } from "./adapter";

export interface OnlineProviderDefinition {
  /** checkout label + one-line explanation */
  label: LocalizedString;
  description: LocalizedString;
  icon?: PaymentIcon;
  /** build the adapter for one tenant; null when the config is incomplete */
  create(config: GatewayConfigInput): PaymentProvider | null;
}

type Factory = (config: GatewayConfigInput) => GatewayAdapter | null;

/** provider key → adapter factory. The mock exists only outside production. */
export const gatewayFactories: Readonly<Record<string, Factory>> = Object.freeze({
  safepay: createSafepayAdapter,
  jazzcash: createJazzcashAdapter,
  ...(mockAllowed() ? { mock: createMockAdapter } : {}),
});

// Registration-time guarantee (also unit-tested): a production build never knows the mock gateway.
if (process.env.NODE_ENV === "production" && "mock" in gatewayFactories) throw new Error("mock payment gateway registered in production");

function definition(key: string, factory: Factory): OnlineProviderDefinition {
  const entry = gatewayEntry(key);
  if (!entry) throw new Error(`gateway ${key} missing from the catalogue`);
  return {
    label: entry.label,
    description: entry.description,
    icon: entry.icon,
    create(config) {
      if (!factory(config)) return null;
      return {
        key: onlineMethodKey(key),
        kind: "online",
        async createPayment(order) {
          const ref = newProviderRef(order.number);
          return { kind: "redirect", url: startPath(config.tenantId, key, ref), providerRef: ref };
        },
      };
    },
  };
}

/** provider key ("safepay", "jazzcash", "mock" in dev) → definition (C1 contract). */
export const onlineProviders: Record<string, OnlineProviderDefinition> = Object.fromEntries(Object.entries(gatewayFactories).map(([k, f]) => [k, definition(k, f)]));
