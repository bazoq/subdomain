import "server-only";
import type { Lang } from "@/lib/i18n";
import type { GatewayResult } from "./shared";

/**
 * Internal gateway adapter contract (C2). The public PaymentProvider (types.ts) that placeOrder sees is built on top of
 * it in providers/index.ts; the /api/pay routes and the retry action use the adapter directly.
 */

/** Decrypted gateway configuration for one tenant (secrets never leave the server). */
export interface GatewayConfigInput {
  tenantId: string;
  host: string;
  sandbox: boolean;
  publicConfig: Record<string, unknown>;
  /** decrypted secrets; never logged, never sent to the client */
  secrets: Record<string, string>;
}

/** The Payment row of one attempt, as the adapters see it. */
export interface AttemptRow {
  id: string;
  tenantId: string;
  orderId: string;
  providerRef: string;
  amount: number;
  status: string;
  raw: Record<string, unknown>;
}

export interface BeginInput {
  ref: string;
  amount: number;
  orderNumber: number;
  orderLabel: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string | null;
  lang: Lang;
  /** absolute URLs on the tenant host; returnUrl has no query string (JazzCash needs the exact registered URL) */
  returnUrl: string;
  cancelUrl: string;
  callbackUrl: string;
  /** Payment.raw of this attempt (a page refresh re-opens the start link: adapters may reuse their session) */
  previousRaw?: Record<string, unknown>;
}

export type BeginResult = ({ kind: "redirect"; url: string } | { kind: "form"; action: string; fields: Record<string, string> }) & {
  /** non-secret values to remember on the attempt (e.g. the Safepay tracker) */
  raw?: Record<string, string | number | boolean | null>;
};

/** A browser return or a server-to-server callback, already read once (bodies can only be read once). */
export interface IncomingRequest {
  kind: "return" | "callback";
  method: string;
  query: URLSearchParams;
  form: URLSearchParams | null;
  json: Record<string, unknown> | null;
  rawBody: string;
  headers: Headers;
}

/** Where the attempt of an incoming request is: by our reference, or by a value stored in Payment.raw. */
export interface Locator {
  ref?: string;
  rawKey?: { key: string; value: string };
}

export interface GatewayAdapter {
  provider: string;
  /** create the gateway session for one attempt (network only, no DB writes) */
  begin(input: BeginInput): Promise<BeginResult>;
  /** unverified lookup hint; null = not a request of this gateway */
  locate(req: IncomingRequest): Locator | null;
  /**
   * Verify signature / hash (timing-safe), reference, merchant, amount and currency against the attempt, and confirm the
   * outcome server-side where the gateway offers a status inquiry. Throws GatewayError on anything forged or mismatched.
   */
  verify(req: IncomingRequest, attempt: AttemptRow): Promise<GatewayResult>;
  /** server-side status of an attempt (before a retry, or when the return was inconclusive) */
  inquire?(attempt: AttemptRow): Promise<GatewayResult>;
  /** harmless call that proves the credentials work */
  testConnection?(): Promise<{ ok: boolean; message: string }>;
  /** body the gateway expects in answer to a server-to-server callback */
  callbackAck?(ok: boolean): Response;
}
