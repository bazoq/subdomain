import "server-only";
import { GATEWAY_ENDPOINTS } from "./catalog";
import { GatewayError, gatewayFetchJson, hmacHex, newProviderRef, pick, pktStamp, safeEqual, type GatewayResult } from "./shared";
import type { AttemptRow, GatewayAdapter, GatewayConfigInput, IncomingRequest } from "./adapter";

/**
 * JazzCash Hosted Checkout (Page Redirection v1.1) + Payment Inquiry.
 *
 * Source: JazzCash sandbox documentation (sandbox.jazzcash.com.pk/SandboxDocumentation, v4.2 "API References" /
 * "Resources"). NB: that host refused every connection from the build network on 2026-12-17, so the algorithm below is
 * the documented v1.1 one as known, NOT re-read that day; the owner's sandbox run (gateways.md checklist) is the gate.
 * Mistakes fail closed: a wrong hash makes JazzCash reject the request and makes our verification reject the answer —
 * nothing can be marked paid by it.
 *
 *  pp_SecureHash = UPPER(hex(HMAC-SHA256(key = integrity salt,
 *                   message = salt + "&" + values of every non-empty "pp…" field except pp_SecureHash,
 *                             sorted by field name (ASCII), joined with "&")))
 *  pp_Amount is in paisa (Rs × 100). pp_TxnDateTime / pp_TxnExpiryDateTime: yyyyMMddHHmmss, Pakistan time.
 *  Return / IPN: pp_ResponseCode "000" = success, "124" / "157" = pending (voucher / wallet), anything else = failed.
 *  Inquiry: POST <base>/ApplicationAPI/API/PaymentInquiry/Inquire {pp_TxnRefNo, pp_MerchantID, pp_Password,
 *  pp_SecureHash} → pp_ResponseCode "000" (inquiry ok) + pp_PaymentResponseCode "121" / pp_Status "Completed" = paid.
 */

export const JAZZCASH_PENDING = new Set(["124", "157"]);
const PAID_INQUIRY = "121";

/** The documented secure hash over a field map (also used for responses and the IPN acknowledgement). */
export function jazzcashHash(salt: string, fields: Record<string, string | undefined | null>): string {
  const keys = Object.keys(fields)
    .filter((k) => k.startsWith("pp") && k !== "pp_SecureHash" && fields[k] !== undefined && fields[k] !== null && String(fields[k]) !== "")
    .sort();
  const message = [salt, ...keys.map((k) => String(fields[k]))].join("&");
  return hmacHex("sha256", salt, message).toUpperCase();
}

export function jazzcashUrls(sandbox: boolean) {
  const base = sandbox ? GATEWAY_ENDPOINTS.jazzcash.sandbox.base : GATEWAY_ENDPOINTS.jazzcash.live.base;
  return { form: `${base}/CustomerPortal/transactionmanagement/merchantform/`, inquiry: `${base}/ApplicationAPI/API/PaymentInquiry/Inquire` };
}

/** Every "pp…" field of a return form / IPN body as strings. */
function ppFields(req: IncomingRequest): Record<string, string> {
  const out: Record<string, string> = {};
  if (req.form) for (const [k, v] of req.form) if (k.startsWith("pp")) out[k] = v;
  if (req.json) for (const [k, v] of Object.entries(req.json)) if (k.startsWith("pp") && (typeof v === "string" || typeof v === "number")) out[k] = String(v);
  if (!req.form && !req.json) for (const [k, v] of req.query) if (k.startsWith("pp")) out[k] = v;
  return out;
}

const RAW_KEYS = ["pp_ResponseCode", "pp_ResponseMessage", "pp_RetreivalReferenceNo", "pp_TxnType", "pp_BankID", "pp_AuthCode", "pp_PaymentResponseCode", "pp_Status"] as const;

export function createJazzcashAdapter(cfg: GatewayConfigInput): GatewayAdapter | null {
  const merchantId = typeof cfg.publicConfig.merchantId === "string" ? cfg.publicConfig.merchantId.trim() : "";
  const txnType = typeof cfg.publicConfig.txnType === "string" ? cfg.publicConfig.txnType : "";
  const password = cfg.secrets.password ?? "";
  const salt = cfg.secrets.integritySalt ?? "";
  if (!merchantId || !password || !salt) return null;
  const urls = jazzcashUrls(cfg.sandbox);

  async function inquiry(ref: string): Promise<{ http: number; body: Record<string, unknown> | null }> {
    const req = { pp_TxnRefNo: ref, pp_MerchantID: merchantId, pp_Password: password };
    const { status, json } = await gatewayFetchJson("jazzcash", urls.inquiry, {
      method: "POST",
      headers: { "content-type": "application/json", accept: "application/json" },
      body: JSON.stringify({ ...req, pp_SecureHash: jazzcashHash(salt, req) }),
    });
    return { http: status, body: json && typeof json === "object" ? (json as Record<string, unknown>) : null };
  }

  async function inquire(attempt: Pick<AttemptRow, "providerRef" | "amount">): Promise<GatewayResult> {
    let r: Awaited<ReturnType<typeof inquiry>>;
    try {
      r = await inquiry(attempt.providerRef);
    } catch {
      return { ref: attempt.providerRef, status: "PENDING", raw: { inquiry: "unreachable" }, source: "inquiry" };
    }
    const b = r.body ?? {};
    const raw = pick(b, RAW_KEYS);
    if (r.http !== 200 || String(b.pp_ResponseCode ?? "") !== "000") return { ref: attempt.providerRef, status: "PENDING", raw: { ...raw, inquiryHttp: r.http }, source: "inquiry" };
    if (typeof b.pp_TxnRefNo === "string" && b.pp_TxnRefNo && b.pp_TxnRefNo !== attempt.providerRef) throw new GatewayError("reference", "inquiry answered for another reference");
    const pay = String(b.pp_PaymentResponseCode ?? "");
    const statusText = String(b.pp_Status ?? "").toLowerCase();
    const amount = b.pp_Amount !== undefined && b.pp_Amount !== "" ? Number(b.pp_Amount) / 100 : undefined;
    const status: GatewayResult["status"] = pay === PAID_INQUIRY || statusText === "completed" ? "PAID" : !pay || JAZZCASH_PENDING.has(pay) || statusText === "pending" ? "PENDING" : "FAILED";
    return { ref: attempt.providerRef, status, amount, currency: "PKR", raw, source: "inquiry" };
  }

  return {
    provider: "jazzcash",
    async begin(input) {
      const now = new Date();
      const fields: Record<string, string> = {
        pp_Version: "1.1",
        pp_TxnType: txnType,
        pp_Language: "EN",
        pp_MerchantID: merchantId,
        pp_SubMerchantID: "",
        pp_Password: password,
        pp_BankID: "",
        pp_ProductID: "",
        pp_TxnRefNo: input.ref,
        pp_Amount: String(input.amount * 100),
        pp_TxnCurrency: "PKR",
        pp_TxnDateTime: pktStamp(now),
        pp_BillReference: `ORD${input.orderNumber}`,
        pp_Description: `Order ${input.orderLabel}`.replace(/[^A-Za-z0-9 -]/g, "").slice(0, 100),
        pp_TxnExpiryDateTime: pktStamp(new Date(now.getTime() + 24 * 3600_000)),
        // must match the Return URL registered in the JazzCash portal exactly (no query string)
        pp_ReturnURL: input.returnUrl,
        ppmpf_1: "",
        ppmpf_2: "",
        ppmpf_3: "",
        ppmpf_4: "",
        ppmpf_5: "",
      };
      fields.pp_SecureHash = jazzcashHash(salt, fields);
      return { kind: "form", action: urls.form, fields };
    },
    locate(req) {
      const ref = ppFields(req).pp_TxnRefNo;
      return ref ? { ref } : null;
    },
    async verify(req, attempt) {
      const f = ppFields(req);
      const given = (f.pp_SecureHash ?? "").toUpperCase();
      if (!given || !safeEqual(jazzcashHash(salt, f), given)) throw new GatewayError("signature", "JazzCash secure hash mismatch");
      if (f.pp_TxnRefNo !== attempt.providerRef) throw new GatewayError("reference", "pp_TxnRefNo does not match");
      if (f.pp_MerchantID && f.pp_MerchantID !== merchantId) throw new GatewayError("merchant", "pp_MerchantID does not match");
      if (f.pp_Amount && Number(f.pp_Amount) !== attempt.amount * 100) throw new GatewayError("amount", "pp_Amount does not match");
      if (f.pp_TxnCurrency && f.pp_TxnCurrency !== "PKR") throw new GatewayError("currency", "pp_TxnCurrency is not PKR");
      const code = f.pp_ResponseCode ?? "";
      const raw = pick(f, RAW_KEYS);
      const source = req.kind === "return" ? "return" : "callback";
      if (code !== "000" && !JAZZCASH_PENDING.has(code)) return { ref: attempt.providerRef, status: "FAILED", amount: attempt.amount, currency: "PKR", providerTxnId: f.pp_RetreivalReferenceNo, raw, source };
      // success / pending in the browser return or IPN → the inquiry API decides
      const confirmed = await inquire(attempt);
      return { ...confirmed, providerTxnId: f.pp_RetreivalReferenceNo || undefined, raw: { ...raw, ...confirmed.raw }, source };
    },
    inquire,
    async testConnection() {
      try {
        const r = await inquiry(newProviderRef(0));
        const code = String(r.body?.pp_ResponseCode ?? "");
        const msg = String(r.body?.pp_ResponseMessage ?? "").slice(0, 120);
        const ok = r.http === 200 && !!code && !["110", "115", "401"].includes(code);
        return { ok, message: `JazzCash ${cfg.sandbox ? "sandbox" : "live"} answered ${code || `HTTP ${r.http}`}${msg ? `: ${msg}` : ""}${ok ? " (credentials accepted; the test reference does not exist, nothing charged)." : ". Check the Merchant ID, password, integrity salt and the Sandbox switch."}` };
      } catch (e) {
        return { ok: false, message: `JazzCash did not answer: ${(e as Error).message}` };
      }
    },
    callbackAck(ok) {
      const body = { pp_ResponseCode: ok ? "000" : "001", pp_ResponseMessage: ok ? "IPN received" : "IPN rejected" };
      return Response.json({ ...body, pp_SecureHash: jazzcashHash(salt, body) }, { status: 200 });
    },
  };
}
