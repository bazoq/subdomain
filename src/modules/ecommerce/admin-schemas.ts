/**
 * zod schemas for the ecommerce admin actions of workstream C4 (src/modules/ecommerce/admin-actions.ts).
 * Kept out of the "use server" module (it may only export async functions); client forms import them too.
 */
import { z } from "zod";
import { MANUAL_METHODS } from "@/server/payments/types";
import { categoryInputSchema } from "./schemas";

/** `{ en, ur? }` with per-language length limits; empty Urdu is dropped. */
const localizedText = (max: number, label: string) =>
  z
    .object({ en: z.string().trim().max(max, `${label}: at most ${max} characters`).default(""), ur: z.string().trim().max(max, `${label} (Urdu): at most ${max} characters`).optional() })
    .default({ en: "" })
    .transform((v) => (v.ur ? { en: v.en, ur: v.ur } : { en: v.en }));

/** Category form: the C1 fields + intro text and SEO title / description per language. */
export const categoryFormSchema = categoryInputSchema.extend({
  description: localizedText(2000, "Description"),
  seoTitle: localizedText(120, "SEO title"),
  seoDescription: localizedText(300, "SEO description"),
});
export type CategoryFormInput = z.input<typeof categoryFormSchema>;

/** Stored `ProductCategory.seo`: only the parts that have text. */
export function categorySeoJson(d: { seoTitle: { en: string; ur?: string }; seoDescription: { en: string; ur?: string } }): Record<string, { en: string; ur?: string }> {
  const out: Record<string, { en: string; ur?: string }> = {};
  if (d.seoTitle.en || d.seoTitle.ur) out.title = d.seoTitle;
  if (d.seoDescription.en || d.seoDescription.ur) out.description = d.seoDescription;
  return out;
}

export const BULK_PRODUCT_OPS = ["activate", "deactivate", "move", "delete"] as const;
export type BulkProductOp = (typeof BULK_PRODUCT_OPS)[number];

export const bulkProductsSchema = z.object({
  ids: z.array(z.string().min(1).max(60)).min(1, "Select at least one product").max(200, "Select at most 200 products at a time"),
  op: z.enum(BULK_PRODUCT_OPS),
  /** target of "move"; null / "" = uncategorised */
  categoryId: z.union([z.string().max(60), z.null(), z.literal("")]).optional().transform((v) => v || null),
});

/** Methods staff can record money with: cash (COD key) and the manual transfer methods. */
export const RECORDABLE_METHODS = ["COD", ...MANUAL_METHODS] as const;
export type RecordableMethod = (typeof RECORDABLE_METHODS)[number];

const reference = z
  .string()
  .trim()
  .max(60, "Reference: at most 60 characters")
  .optional()
  .transform((v) => v || null);
const note = z
  .string()
  .trim()
  .max(300, "Note: at most 300 characters")
  .optional()
  .transform((v) => v || null);

export const recordPaymentSchema = z.object({
  method: z.enum(RECORDABLE_METHODS, { message: "Choose how the money was received" }),
  amount: z.coerce.number({ message: "Enter the amount in rupees" }).int("Enter a whole number of rupees").min(1, "Enter the amount received").max(100_000_000),
  reference,
  note,
});
export type RecordPaymentInput = z.input<typeof recordPaymentSchema>;

/** Online gateway method key ("ONLINE:safepay"): refunds of gateway payments are made in the gateway portal, then recorded here. */
export const ONLINE_METHOD_RE = /^ONLINE:[a-z0-9_-]{1,30}$/;

export const refundPaymentSchema = z.object({
  method: z.union([z.enum(RECORDABLE_METHODS), z.string().regex(ONLINE_METHOD_RE)], { message: "Choose how the money was sent back" }),
  amount: z.coerce.number({ message: "Enter the amount in rupees" }).int("Enter a whole number of rupees").min(1, "Enter the amount refunded").max(100_000_000),
  reference,
  note,
});
export type RefundPaymentInput = z.input<typeof refundPaymentSchema>;

export const rejectPaymentSchema = z.object({
  reason: z.string().trim().max(200, "Reason: at most 200 characters").optional().transform((v) => v || null),
});
