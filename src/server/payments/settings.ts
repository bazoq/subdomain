/**
 * Tenant payment settings: `Tenant.settings.payments` (manual methods + COD rules).
 *
 * Client-safe on purpose (no "server-only", no DB): `src/lib/tenant-settings.ts` embeds the lenient read schema so the
 * settings store keeps the section, and the admin payments form imports the types and validators.
 *
 * The COD on/off switch itself stays `settings.commerce.codEnabled` (one source of truth, also used by SEO and
 * templates); the payments page edits it together with this section in one transaction (savePaymentSettings).
 *
 * - READ schema (`paymentSettingsSchema`): lenient, defaults everywhere. Everything is disabled by default, so an
 *   existing store keeps behaving exactly as before (COD only).
 * - WRITE schema (`paymentSettingsWriteSchema`): strict. PK IBAN (PK + 22 chars, mod-97 checked), PK mobile numbers for
 *   wallets / Raast IDs, required account details for every enabled method.
 */
import { z } from "zod";
import type { LocalizedString } from "@/lib/i18n";
import { formatPkPhone, normalizePkPhone } from "@/lib/utils";
import type { TenantSettings } from "@/lib/tenant-settings";
import { MANUAL_METHODS, PAYMENT_METHOD_META, type ManualMethodKey, type OnlineMethodInfo, type PaymentDetailLine, type PaymentInstructions, type PaymentMethodKey } from "./types";

/* ───────────────────────── validators ───────────────────────── */

/** "pk36 scbl 0000 0011 2345 6702" → "PK36SCBL0000001123456702" when it is a valid Pakistani IBAN, else null. */
export function normalizePkIban(raw: string): string | null {
  const s = (raw ?? "").replace(/[\s-]/g, "").toUpperCase();
  if (!/^PK\d{2}[A-Z]{4}[A-Z0-9]{16}$/.test(s)) return null;
  // ISO 13616 mod-97 check: move the first 4 chars to the end, letters → 10..35, remainder must be 1
  const rearranged = s.slice(4) + s.slice(0, 4);
  let rem = 0;
  for (const ch of rearranged) {
    const v = ch >= "A" && ch <= "Z" ? String(ch.charCodeAt(0) - 55) : ch;
    for (const d of v) rem = (rem * 10 + Number(d)) % 97;
  }
  return rem === 1 ? s : null;
}

/** "PK36SCBL0000001123456702" → "PK36 SCBL 0000 0011 2345 6702" (display). */
export function formatIban(iban: string): string {
  return iban.replace(/(.{4})/g, "$1 ").trim();
}

/** Pakistani MOBILE number (03XX…) normalised to +923XXXXXXXXX; landlines are rejected (wallets are mobile accounts). */
export function normalizePkMobile(raw: string): string | null {
  const n = normalizePkPhone(raw ?? "");
  return n && /^\+923\d{9}$/.test(n) ? n : null;
}

/** Bank account number as typed, minus spaces: digits and dashes, 6–30 characters. */
export function normalizeAccountNumber(raw: string): string | null {
  const s = (raw ?? "").trim().replace(/\s+/g, "");
  return /^[0-9][0-9-]{4,28}[0-9]$/.test(s) ? s : null;
}

/* ───────────────────────── READ schema (lenient) ───────────────────────── */

const bankAccountSchema = z.object({
  bank: z.string().default(""),
  accountTitle: z.string().default(""),
  accountNumber: z.string().default(""),
  iban: z.string().default(""),
});
export type BankAccount = z.infer<typeof bankAccountSchema>;

const walletSchema = z.object({
  enabled: z.boolean().default(false),
  /** +923XXXXXXXXX (mobile account / Raast ID) */
  number: z.string().default(""),
  /** account title shown to the customer */
  title: z.string().default(""),
});
export type WalletSettings = z.infer<typeof walletSchema>;

const codSchema = z.object({
  /** extra line under "Cash on delivery" in checkout (optional) */
  note: z.string().default(""),
  noteUr: z.string().optional(),
  /** COD only for orders up to this total (PKR); undefined = no limit */
  maxOrderTotal: z.number().int().min(1).optional(),
  /** COD orders pay the delivery charge in advance (via a prepay method); the rest on delivery */
  shippingInAdvance: z.boolean().default(false),
});

const bankSchema = z.object({
  enabled: z.boolean().default(false),
  accounts: z.array(bankAccountSchema).max(5).default([]),
  instructions: z.string().default(""),
  instructionsUr: z.string().optional(),
});

const WALLET_DEFAULT: WalletSettings = { enabled: false, number: "", title: "" };

/**
 * PAYMENT_LINK (C2): a hosted payment page / link the owner created at any gateway without a platform adapter
 * (Bank Alfalah, HBL, PayFast, XPay …). The customer opens it, pays, and submits the transaction reference.
 */
const paymentLinkSchema = z.object({
  enabled: z.boolean().default(false),
  /** gateway name shown to the customer ("Bank Alfalah", "PayFast") */
  provider: z.string().default(""),
  /** https URL of the payment page */
  url: z.string().default(""),
  instructions: z.string().default(""),
  instructionsUr: z.string().optional(),
});
export type PaymentLinkSettings = z.infer<typeof paymentLinkSchema>;
const PAYMENT_LINK_DEFAULT: PaymentLinkSettings = { enabled: false, provider: "", url: "", instructions: "" };

/** "https://…" with a public host, ≤ 500 chars; anything else (http, javascript:, localhost, credentials) → null. */
export function normalizePaymentLinkUrl(raw: string): string | null {
  const s = (raw ?? "").trim();
  if (!s || s.length > 500) return null;
  let u: URL;
  try {
    u = new URL(s);
  } catch {
    return null;
  }
  if (u.protocol !== "https:" || u.username || u.password) return null;
  const host = u.hostname.toLowerCase();
  if (!host.includes(".") || host.endsWith(".localhost") || host === "localhost" || /^[\d.]+$/.test(host) || host.startsWith("[")) return null;
  return u.toString();
}

export const paymentSettingsSchema = z.object({
  cod: codSchema.default({ note: "", shippingInAdvance: false }),
  bank: bankSchema.default({ enabled: false, accounts: [], instructions: "" }),
  jazzcash: walletSchema.default(WALLET_DEFAULT),
  easypaisa: walletSchema.default(WALLET_DEFAULT),
  raast: walletSchema.default(WALLET_DEFAULT),
  nayapay: walletSchema.default(WALLET_DEFAULT),
  sadapay: walletSchema.default(WALLET_DEFAULT),
  paymentLink: paymentLinkSchema.default(PAYMENT_LINK_DEFAULT),
});
export type PaymentSettings = z.infer<typeof paymentSettingsSchema>;
export type WalletKey = "jazzcash" | "easypaisa" | "raast" | "nayapay" | "sadapay";

export const DEFAULT_PAYMENT_SETTINGS: PaymentSettings = {
  cod: { note: "", shippingInAdvance: false },
  bank: { enabled: false, accounts: [], instructions: "" },
  jazzcash: { ...WALLET_DEFAULT },
  easypaisa: { ...WALLET_DEFAULT },
  raast: { ...WALLET_DEFAULT },
  nayapay: { ...WALLET_DEFAULT },
  sadapay: { ...WALLET_DEFAULT },
  paymentLink: { ...PAYMENT_LINK_DEFAULT },
};

/** Manual method key ↔ settings key of a wallet-shaped method. */
export const WALLET_METHODS: Record<WalletKey, ManualMethodKey> = {
  jazzcash: "JAZZCASH_WALLET",
  easypaisa: "EASYPAISA_WALLET",
  raast: "RAAST",
  nayapay: "NAYAPAY",
  sadapay: "SADAPAY",
};
const METHOD_WALLET = Object.fromEntries(Object.entries(WALLET_METHODS).map(([k, v]) => [v, k])) as Record<ManualMethodKey, WalletKey | undefined>;

/* ───────────────────────── WRITE schema (strict) ───────────────────────── */

export const PAYMENT_MESSAGES = {
  fixFields: "Please fix the highlighted fields.",
  bank: "Enter the bank name",
  accountTitle: "Enter the account title (name on the account)",
  accountNumber: "Account number: digits and dashes only, 6–30 characters",
  iban: "Enter a valid Pakistani IBAN: PK + 22 characters, e.g. PK36SCBL0000001123456702",
  accountOrIban: "Enter the account number or the IBAN",
  needAccount: "Add at least one bank account, or turn bank transfer off",
  mobile: "Enter a valid Pakistani mobile number, e.g. 0300 1234567",
  title: "Enter the account title (name on the account)",
  maxTotal: "Enter a whole number above 0, or leave blank for no limit",
  needPrepay: "Turn on bank transfer or a wallet first: customers pay the delivery charge through it",
  linkProvider: "Enter the name of the payment provider, e.g. Bank Alfalah",
  linkUrl: "Enter the full https:// address of your payment page",
  tooLong: (n: number) => `Keep it under ${n} characters`,
} as const;

const text = (max: number) => z.string().trim().max(max, PAYMENT_MESSAGES.tooLong(max));
const optText = (max: number) => z.preprocess((v) => (typeof v === "string" && v.trim() === "" ? undefined : v), text(max).optional());

const bankAccountWriteSchema = z
  .object({
    bank: z.string().trim().min(2, PAYMENT_MESSAGES.bank).max(80, PAYMENT_MESSAGES.tooLong(80)),
    accountTitle: z.string().trim().min(2, PAYMENT_MESSAGES.accountTitle).max(80, PAYMENT_MESSAGES.tooLong(80)),
    accountNumber: z
      .string()
      .trim()
      .default("")
      .transform((v, ctx) => {
        if (!v) return "";
        const n = normalizeAccountNumber(v);
        if (!n) {
          ctx.addIssue({ code: "custom", message: PAYMENT_MESSAGES.accountNumber });
          return z.NEVER;
        }
        return n;
      }),
    iban: z
      .string()
      .trim()
      .default("")
      .transform((v, ctx) => {
        if (!v) return "";
        const n = normalizePkIban(v);
        if (!n) {
          ctx.addIssue({ code: "custom", message: PAYMENT_MESSAGES.iban });
          return z.NEVER;
        }
        return n;
      }),
  })
  .superRefine((a, ctx) => {
    if (!a.accountNumber && !a.iban) ctx.addIssue({ code: "custom", message: PAYMENT_MESSAGES.accountOrIban, path: ["accountNumber"] });
  });

const walletWriteSchema = z
  .object({
    enabled: z.boolean().default(false),
    number: z.string().trim().default(""),
    title: z.string().trim().max(80, PAYMENT_MESSAGES.tooLong(80)).default(""),
  })
  .transform((w, ctx) => {
    let number = "";
    if (w.number) {
      const n = normalizePkMobile(w.number);
      if (!n) ctx.addIssue({ code: "custom", message: PAYMENT_MESSAGES.mobile, path: ["number"] });
      else number = n;
    } else if (w.enabled) ctx.addIssue({ code: "custom", message: PAYMENT_MESSAGES.mobile, path: ["number"] });
    if (w.enabled && w.title.length < 2) ctx.addIssue({ code: "custom", message: PAYMENT_MESSAGES.title, path: ["title"] });
    return { enabled: w.enabled, number, title: w.title };
  });

export const paymentSettingsWriteSchema = z.object({
  cod: z.object({
    note: text(200).default(""),
    noteUr: optText(200),
    maxOrderTotal: z.preprocess(
      (v) => (v === "" || v === null || v === undefined || v === 0 ? undefined : typeof v === "string" ? Number(v) : v),
      z.number(PAYMENT_MESSAGES.maxTotal).int(PAYMENT_MESSAGES.maxTotal).min(1, PAYMENT_MESSAGES.maxTotal).max(100_000_000, PAYMENT_MESSAGES.maxTotal).optional(),
    ),
    shippingInAdvance: z.boolean().default(false),
  }),
  bank: z
    .object({
      enabled: z.boolean().default(false),
      accounts: z.array(bankAccountWriteSchema).max(5, "Up to 5 bank accounts").default([]),
      instructions: text(500).default(""),
      instructionsUr: optText(500),
    })
    .superRefine((b, ctx) => {
      if (b.enabled && b.accounts.length === 0) ctx.addIssue({ code: "custom", message: PAYMENT_MESSAGES.needAccount, path: ["accounts"] });
    }),
  jazzcash: walletWriteSchema,
  easypaisa: walletWriteSchema,
  raast: walletWriteSchema,
  nayapay: walletWriteSchema,
  sadapay: walletWriteSchema,
  paymentLink: z
    .object({
      enabled: z.boolean().default(false),
      provider: z.string().trim().max(60, PAYMENT_MESSAGES.tooLong(60)).default(""),
      url: z.string().trim().default(""),
      instructions: text(500).default(""),
      instructionsUr: optText(500),
    })
    .default(PAYMENT_LINK_DEFAULT)
    .transform((l, ctx) => {
      let url = "";
      if (l.url) {
        const n = normalizePaymentLinkUrl(l.url);
        if (!n) ctx.addIssue({ code: "custom", message: PAYMENT_MESSAGES.linkUrl, path: ["url"] });
        else url = n;
      } else if (l.enabled) ctx.addIssue({ code: "custom", message: PAYMENT_MESSAGES.linkUrl, path: ["url"] });
      if (l.enabled && l.provider.length < 2) ctx.addIssue({ code: "custom", message: PAYMENT_MESSAGES.linkProvider, path: ["provider"] });
      return { enabled: l.enabled, provider: l.provider, url, instructions: l.instructions, ...(l.instructionsUr ? { instructionsUr: l.instructionsUr } : {}) };
    }),
});
export type PaymentSettingsWrite = z.input<typeof paymentSettingsWriteSchema>;

/** zod issues → `{ "bank.accounts.0.iban": message }` (first message per path). */
export function paymentFieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.map(String).join(".") || "payments";
    if (!out[key]) out[key] = issue.message;
  }
  return out;
}

/* ───────────────────────── derived views ───────────────────────── */

/** A manual method counts as enabled only when it is switched on AND fully configured. */
export function manualMethodEnabled(p: PaymentSettings, key: ManualMethodKey): boolean {
  if (key === "BANK_TRANSFER") return p.bank.enabled && p.bank.accounts.some((a) => a.bank && a.accountTitle && (a.accountNumber || a.iban));
  if (key === "PAYMENT_LINK") return p.paymentLink.enabled && p.paymentLink.provider.trim().length >= 2 && !!normalizePaymentLinkUrl(p.paymentLink.url);
  const w = METHOD_WALLET[key];
  if (!w) return false;
  const wallet = p[w];
  return wallet.enabled && !!normalizePkMobile(wallet.number) && wallet.title.trim().length > 0;
}

export function enabledManualMethods(p: PaymentSettings): ManualMethodKey[] {
  return MANUAL_METHODS.filter((k) => manualMethodEnabled(p, k));
}

/**
 * What the checkout needs to know about the store's payment options (no account numbers: those are shown on the
 * order page after the order is placed). Serialisable: passed from the checkout page to the client form.
 */
export interface CheckoutPaymentConfig {
  codEnabled: boolean;
  codMaxTotal: number | null;
  shippingInAdvance: boolean;
  codNote: LocalizedString | null;
  /** enabled non-COD methods in display order: manual first, then online gateways */
  prepayMethods: PaymentMethodKey[];
  /** labels of the online gateways in `prepayMethods` (C2) */
  online: OnlineMethodInfo[];
}

export function checkoutPaymentConfig(settings: Pick<TenantSettings, "commerce" | "payments">, online: OnlineMethodInfo[] = []): CheckoutPaymentConfig {
  const p = settings.payments;
  const note = p.cod.note.trim();
  return {
    codEnabled: settings.commerce.codEnabled,
    codMaxTotal: p.cod.maxOrderTotal ?? null,
    shippingInAdvance: p.cod.shippingInAdvance,
    codNote: note ? { en: note, ...(p.cod.noteUr?.trim() ? { ur: p.cod.noteUr.trim() } : {}) } : null,
    prepayMethods: [...enabledManualMethods(p), ...online.map((o) => o.key)],
    online,
  };
}

const L = {
  bank: { en: "Bank", ur: "بینک" },
  accountTitle: { en: "Account title", ur: "اکاؤنٹ ٹائٹل" },
  accountNumber: { en: "Account number", ur: "اکاؤنٹ نمبر" },
  iban: { en: "IBAN", ur: "آئی بی اے این" },
  mobile: { en: "Mobile account number", ur: "موبائل اکاؤنٹ نمبر" },
  raastId: { en: "Raast ID (mobile number)", ur: "راست آئی ڈی (موبائل نمبر)" },
  paymentPage: { en: "Payment page", ur: "ادائیگی کا صفحہ" },
} satisfies Record<string, LocalizedString>;

/**
 * Account details the customer pays to, for the order page (manual methods). Null when the method is not enabled
 * (e.g. switched off after the order was placed: the page then asks the customer to contact the store).
 */
export function manualInstructions(p: PaymentSettings, method: ManualMethodKey, amount: number): PaymentInstructions | null {
  if (!manualMethodEnabled(p, method)) return null;
  if (method === "BANK_TRANSFER") {
    const accounts = p.bank.accounts
      .filter((a) => a.bank && a.accountTitle && (a.accountNumber || a.iban))
      .map((a) => {
        const lines: PaymentDetailLine[] = [{ label: L.accountTitle, value: a.accountTitle, copy: true }];
        if (a.accountNumber) lines.push({ label: L.accountNumber, value: a.accountNumber, copy: true, ltr: true });
        if (a.iban) lines.push({ label: L.iban, value: formatIban(a.iban), copy: true, ltr: true });
        return { heading: { en: a.bank }, lines };
      });
    const note = p.bank.instructions.trim();
    return { kind: "instructions", method, amount, accounts, note: note ? { en: note, ...(p.bank.instructionsUr?.trim() ? { ur: p.bank.instructionsUr.trim() } : {}) } : null, needsReference: true };
  }
  if (method === "PAYMENT_LINK") {
    const l = p.paymentLink;
    const url = normalizePaymentLinkUrl(l.url) as string;
    const note = l.instructions.trim();
    return {
      kind: "instructions",
      method,
      amount,
      accounts: [{ heading: { en: l.provider.trim() }, lines: [{ label: L.paymentPage, value: new URL(url).host, href: url, ltr: true }] }],
      note: note ? { en: note, ...(l.instructionsUr?.trim() ? { ur: l.instructionsUr.trim() } : {}) } : null,
      needsReference: true,
    };
  }
  const w = p[METHOD_WALLET[method] as WalletKey];
  const meta = PAYMENT_METHOD_META[method];
  return {
    kind: "instructions",
    method,
    amount,
    accounts: [
      {
        heading: meta.label,
        lines: [
          { label: method === "RAAST" ? L.raastId : L.mobile, value: formatPkPhone(w.number), copy: true, ltr: true },
          { label: L.accountTitle, value: w.title, copy: true },
        ],
      },
    ],
    note: null,
    needsReference: true,
  };
}
