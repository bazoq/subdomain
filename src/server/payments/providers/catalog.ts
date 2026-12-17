/**
 * Online gateway catalogue (C2): names, checkout labels, admin credential fields and setup notes.
 *
 * Client-safe on purpose (no "server-only", no secrets, no DB): the admin gateway form and the server adapters both read
 * it, so the field rules the browser checks are exactly the rules the server enforces.
 *
 * Endpoint origins are listed here too, so tests can check them against the adapters.
 */
import type { LocalizedString } from "@/lib/i18n";
import type { PaymentIcon } from "../types";

export interface GatewayField {
  key: string;
  label: string;
  /** stored sealed (secret box), never sent back to the browser */
  secret: boolean;
  required: boolean;
  /** JS regex source the trimmed value must match */
  pattern: string;
  /** shown under an invalid value */
  message: string;
  help?: string;
  placeholder?: string;
  /** fixed choices (rendered as a select) */
  options?: { value: string; label: string }[];
}

export interface GatewayCatalogEntry {
  key: string;
  name: string;
  label: LocalizedString;
  description: LocalizedString;
  icon: PaymentIcon;
  fields: GatewayField[];
  /** official developer documentation */
  docsUrl: string;
  /** where the merchant signs up / finds the keys */
  portalUrl?: string;
  /** short setup steps for the admin (English; admin is English-only) */
  setup: string[];
  /** what the "callback URL" is called in the provider's portal; null = the provider needs none */
  callbackName: string | null;
  supportsTest: boolean;
  /** dev / test only: never registered when NODE_ENV === "production" */
  devOnly?: boolean;
}

/** Printable ASCII without spaces (API keys, passwords, salts). */
const TOKEN = (min: number, max: number) => `^[\\x21-\\x7E]{${min},${max}}$`;

export const GATEWAY_CATALOG: readonly GatewayCatalogEntry[] = [
  {
    key: "safepay",
    name: "Safepay",
    label: { en: "Card / bank account (Safepay)", ur: "کارڈ / بینک اکاؤنٹ (سیف پے)" },
    description: { en: "Pay securely by debit / credit card on Safepay's checkout page.", ur: "سیف پے کے محفوظ صفحے پر ڈیبٹ / کریڈٹ کارڈ سے ادائیگی کریں۔" },
    icon: "credit-card",
    fields: [
      { key: "apiKey", label: "API key (public key)", secret: false, required: true, pattern: TOKEN(8, 200), message: "Paste the API key from Safepay › Developers › API (no spaces).", placeholder: "sec_…" },
      { key: "secretKey", label: "Secret key", secret: true, required: true, pattern: TOKEN(8, 300), message: "Paste the secret key from Safepay › Developers › API (no spaces)." },
      { key: "webhookSecret", label: "Webhook shared secret", secret: true, required: true, pattern: TOKEN(8, 300), message: "Paste the shared secret from Safepay › Developers › Endpoints (no spaces)." },
    ],
    docsUrl: "https://safepay-docs.netlify.app/",
    portalUrl: "https://getsafepay.com",
    setup: [
      "Create a Safepay merchant account (sandbox first) at getsafepay.com.",
      "Developers › API: copy the API key and the secret key.",
      "Developers › Endpoints: add the webhook URL below, then copy its shared secret.",
      "Keep “Sandbox” on, run a test payment, then switch to live keys and turn Sandbox off.",
    ],
    callbackName: "Webhook endpoint",
    supportsTest: true,
  },
  {
    key: "jazzcash",
    name: "JazzCash",
    label: { en: "JazzCash (wallet / card)", ur: "جاز کیش (والیٹ / کارڈ)" },
    description: { en: "Pay with your JazzCash wallet or card on JazzCash's secure page.", ur: "جاز کیش کے محفوظ صفحے پر اپنے جاز کیش والیٹ یا کارڈ سے ادائیگی کریں۔" },
    icon: "smartphone",
    fields: [
      { key: "merchantId", label: "Merchant ID", secret: false, required: true, pattern: "^[A-Za-z0-9]{3,20}$", message: "Letters and digits only, e.g. MC12345.", placeholder: "MC12345" },
      { key: "password", label: "Password", secret: true, required: true, pattern: TOKEN(4, 64), message: "Paste the password from the JazzCash merchant portal (no spaces)." },
      { key: "integritySalt", label: "Integrity salt", secret: true, required: true, pattern: TOKEN(4, 64), message: "Paste the integrity salt from the JazzCash merchant portal (no spaces)." },
      {
        key: "txnType",
        label: "Payment type",
        secret: false,
        required: false,
        pattern: "^(|MWALLET|MPAY|OTC)$",
        message: "Choose a payment type.",
        help: "“Customer chooses” lets the customer pick wallet, card or voucher on JazzCash's page (if enabled on your account).",
        options: [
          { value: "", label: "Customer chooses on JazzCash's page" },
          { value: "MWALLET", label: "JazzCash mobile wallet" },
          { value: "MPAY", label: "Card" },
          { value: "OTC", label: "Voucher (pay at a JazzCash shop)" },
        ],
      },
    ],
    docsUrl: "https://sandbox.jazzcash.com.pk/SandboxDocumentation/v4.2/ApiReferences.html",
    portalUrl: "https://sandbox.jazzcash.com.pk/Sandbox/",
    setup: [
      "Register on the JazzCash sandbox portal and get a sandbox Merchant ID, password and integrity salt.",
      "In the portal set the Return URL to the return URL below and the IPN URL to the callback URL below.",
      "Keep “Sandbox” on and run the test payments; JazzCash then issues live credentials.",
    ],
    callbackName: "IPN URL",
    supportsTest: true,
  },
  {
    key: "mock",
    name: "Test gateway (development only)",
    label: { en: "Test payment (development)", ur: "ٹیسٹ ادائیگی (ڈیولپمنٹ)" },
    description: { en: "Local test gateway: Pay / Fail / Cancel. Never available on the live site.", ur: "مقامی ٹیسٹ گیٹ وے۔ لائیو سائٹ پر کبھی دستیاب نہیں۔" },
    icon: "credit-card",
    fields: [],
    docsUrl: "",
    setup: ["Development / test only. It is never registered on a production build."],
    callbackName: null,
    supportsTest: true,
    devOnly: true,
  },
];

export function gatewayEntry(key: string): GatewayCatalogEntry | undefined {
  return GATEWAY_CATALOG.find((g) => g.key === key);
}

/** Error message for one field value, or null when it is valid ("" is valid for optional fields). */
export function gatewayFieldError(field: GatewayField, value: string): string | null {
  const v = (value ?? "").trim();
  if (!v) return field.required ? `${field.label} is required` : null;
  return new RegExp(field.pattern).test(v) ? null : field.message;
}

/** Gateway hosts (used by tests to keep adapters and docs in sync). */
export const GATEWAY_ENDPOINTS = {
  safepay: {
    sandbox: { api: "https://sandbox.api.getsafepay.com", checkout: "https://sandbox.api.getsafepay.com/checkout" },
    live: { api: "https://api.getsafepay.com", checkout: "https://getsafepay.com/checkout" },
  },
  jazzcash: {
    sandbox: { base: "https://sandbox.jazzcash.com.pk" },
    live: { base: "https://payments.jazzcash.com.pk" },
  },
} as const;
