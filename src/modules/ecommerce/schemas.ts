/**
 * zod schemas + input types for the ecommerce server actions.
 * Kept out of actions.ts because a "use server" module may only export async functions.
 */
import { z } from "zod";
import { localizedString } from "@/lib/i18n-schema";
import { cleanText } from "@/lib/clean-text";
import { normalizePkPhone } from "@/lib/utils";
import { ORDER_STATUSES } from "./types";
import { ADVANCE_TYPES, type AdvanceTypeValue } from "./quote";
import { MAX_ORDER_LINES, MAX_ORDER_UNITS, MAX_QTY_PER_LINE } from "./pricing";

const optionalText = (max: number) => z.string().trim().max(max).optional().or(z.literal(""));
const money = z.coerce.number().int().min(0).max(100_000_000);
const optionalMoney = z.union([money, z.null(), z.literal("")]).optional().transform((v) => (v === "" || v === undefined || v === null ? null : v));

const keyValue = z.object({ key: z.string().trim().max(60), value: z.string().trim().max(500), valueUr: z.string().trim().max(500).optional() });

export const variantInputSchema = z.object({
  id: z.string().max(60).optional(),
  name: z.string().trim().min(1, "Variant name is required").max(120),
  options: z.record(z.string().max(40), z.string().max(80)),
  price: optionalMoney,
  sku: optionalText(80),
  stock: z.coerce.number().int().min(0).max(1_000_000).default(0),
  imageUrl: optionalText(1000),
  isActive: z.boolean().default(true),
});
export type VariantInput = z.infer<typeof variantInputSchema>;

export const productInputSchema = z.object({
  name: localizedString.refine((v) => v.en.trim().length > 0, { message: "Product name is required", path: ["en"] }),
  slug: z
    .string()
    .trim()
    .min(1, "Slug is required")
    .max(80)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lowercase letters, numbers and dashes only"),
  categoryId: z.union([z.string().max(60), z.null(), z.literal("")]).transform((v) => v || null),
  shortDesc: localizedString.default({ en: "" }),
  description: localizedString.default({ en: "" }),
  price: money,
  comparePrice: optionalMoney,
  costPrice: optionalMoney,
  sku: optionalText(80),
  stock: z.coerce.number().int().min(0).max(1_000_000).default(0),
  trackStock: z.boolean().default(true),
  images: z.array(z.string().max(1000)).max(12).default([]),
  tags: z.array(z.string().trim().min(1).max(40)).max(20).default([]),
  attributes: z.array(keyValue).max(30).default([]),
  specs: z.array(keyValue).max(60).default([]),
  variants: z.array(variantInputSchema).max(100).default([]),
  requiresPrescription: z.boolean().default(false),
  genericName: optionalText(120),
  manufacturer: optionalText(120),
  dosageForm: optionalText(60),
  strength: optionalText(60),
  isFeatured: z.boolean().default(false),
  isActive: z.boolean().default(true),
  seoTitle: optionalText(120),
  seoDescription: optionalText(300),
  // payment / fulfilment rules (src/modules/ecommerce/quote.ts). Optional so older admin forms keep working: an absent
  // field keeps the product's current value (see upsertProduct).
  codAllowed: z.boolean().optional(),
  madeToOrder: z.boolean().optional(),
  leadTimeDays: z.union([z.coerce.number().int().min(0, "Lead time cannot be negative").max(365, "Lead time: at most 365 days"), z.null(), z.literal("")]).optional().transform((v) => (v === "" ? null : v)),
  advanceType: z.enum(ADVANCE_TYPES as unknown as [AdvanceTypeValue, ...AdvanceTypeValue[]]).optional(),
  advanceValue: z.coerce.number().int("Enter a whole number").min(0).max(100_000_000).optional(),
}).superRefine((p, ctx) => {
  if (p.advanceType === "PERCENT" && (p.advanceValue == null || p.advanceValue < 1 || p.advanceValue > 100)) ctx.addIssue({ code: "custom", path: ["advanceValue"], message: "Advance percent must be between 1 and 100" });
  if (p.advanceType === "FIXED" && (p.advanceValue == null || p.advanceValue < 1)) ctx.addIssue({ code: "custom", path: ["advanceValue"], message: "Enter the advance per unit in rupees (1 or more)" });
  if (p.advanceType === "FIXED" && p.advanceValue != null && p.price > 0 && p.advanceValue > p.price) ctx.addIssue({ code: "custom", path: ["advanceValue"], message: "The advance per unit cannot be more than the price" });
});
export type ProductInput = z.input<typeof productInputSchema>;

export const categoryInputSchema = z.object({
  name: localizedString.refine((v) => v.en.trim().length > 0, { message: "Name is required", path: ["en"] }),
  slug: z
    .string()
    .trim()
    .min(1, "Slug is required")
    .max(80)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lowercase letters, numbers and dashes only"),
  parentId: z.union([z.string().max(60), z.null(), z.literal("")]).transform((v) => v || null),
  imageUrl: optionalText(1000),
  sortOrder: z.coerce.number().int().min(0).max(9999).default(0),
  isActive: z.boolean().default(true),
});
export type CategoryInput = z.input<typeof categoryInputSchema>;

export const couponInputSchema = z.object({
  code: z
    .string()
    .trim()
    .min(2, "Code is required")
    .max(40)
    .regex(/^[A-Za-z0-9_-]+$/, "Letters, numbers, dash and underscore only")
    .transform((s) => s.toUpperCase()),
  type: z.enum(["PERCENT", "FIXED"]),
  value: z.coerce.number().int().min(1, "Enter a value"),
  minOrder: z.coerce.number().int().min(0).default(0),
  maxUses: z.union([z.coerce.number().int().min(1), z.null(), z.literal("")]).transform((v) => (v === "" || v === null ? null : v)),
  expiresAt: optionalText(30),
  isActive: z.boolean().default(true),
});
export type CouponInput = z.input<typeof couponInputSchema>;

export const shippingZoneInputSchema = z.object({
  name: z.string().trim().min(1, "Zone name is required").max(80),
  cities: z.array(z.string().trim().min(1).max(60)).max(200).default([]),
  fee: money,
  freeAbove: optionalMoney,
  etaDays: optionalText(20),
  sortOrder: z.coerce.number().int().min(0).max(9999).default(0),
  isActive: z.boolean().default(true),
});
export type ShippingZoneInput = z.input<typeof shippingZoneInputSchema>;

export const orderStatusSchema = z.enum(ORDER_STATUSES);

/** Visitor text: control / bidi characters removed (security 1-D), then length-checked. */
const visitorLine = (min: number, max: number, message: string) => z.string().transform((v) => cleanText(v)).pipe(z.string().min(min, message).max(max, message));
// .optional() (not a union with undefined): zod 4 treats a missing key as "nonoptional" unless the schema is optional
const visitorText = (max: number) => z.string().optional().transform((v) => (v === undefined ? "" : cleanText(v, { multiline: true }))).pipe(z.string().max(max));
const visitorShort = (max: number) => z.string().optional().transform((v) => (v === undefined ? "" : cleanText(v))).pipe(z.string().max(max));

export const checkoutLineSchema = z.object({
  productId: z.string().min(1).max(60),
  // nullish (not a union with undefined): a line without the key is a product without options, not "expected nonoptional" (1-H)
  variantId: z.string().max(60).nullish().transform((v) => v || null),
  qty: z.coerce.number().int().min(1).max(MAX_QTY_PER_LINE),
});

export const checkoutInputSchema = z.object({
  items: z
    .array(checkoutLineSchema)
    .min(1, "Your cart is empty")
    .max(MAX_ORDER_LINES, "Too many different items")
    .refine((items) => items.reduce((n, i) => n + i.qty, 0) <= MAX_ORDER_UNITS, { message: "Too many items in one order" }),
  name: visitorLine(2, 80, "Please enter your full name"),
  phone: z.string().trim().min(7, "Please enter a valid mobile number").max(20),
  email: z.string().trim().email("Invalid email address").max(120).optional().or(z.literal("")),
  address: z.string().transform((v) => cleanText(v, { multiline: true })).pipe(z.string().min(8, "Please enter your complete address").max(500, "Please enter your complete address")),
  city: visitorLine(2, 60, "Please select your city"),
  notes: visitorText(1000),
  couponCode: optionalText(40),
  giftMessage: visitorText(300),
  ageConfirmed: z.boolean().optional(),
  prescriptionMediaId: optionalText(60),
  /** PaymentMethodKey chosen at checkout; validated against the quote's allowedMethods in placeOrder */
  paymentMethod: z.string().max(40).default("COD"),
  /** the customer placed the order under the policy consent line (LegalConsentNote); required by placeOrder */
  consent: z.boolean().optional(),
  /** totals the customer saw; when the server's differ the order is NOT placed and the fresh totals come back (1-F) */
  expectedTotal: z.number().int().min(0).max(100_000_000_000).optional(),
  expectedPayNow: z.number().int().min(0).max(100_000_000_000).optional(),
  /** random client-generated key; a retry with the same key never creates a second order */
  idempotencyKey: z
    .string()
    .regex(/^[A-Za-z0-9_-]{16,64}$/)
    .optional(),
  // honeypot: accepted here (any short value) so placeOrder can pretend success to a bot instead of naming the field (1-C)
  website: z.string().max(200).optional(),
});
export type CheckoutInput = z.input<typeof checkoutInputSchema>;

/** Customer submits the transfer reference (+ optional screenshot) for a manual payment on the order page. */
export const paymentReferenceSchema = z.object({
  number: z.coerce.number().int().min(1).max(1_000_000_000),
  token: z.string().min(16).max(128),
  reference: visitorShort(40).pipe(z.string().min(4, "Enter the transaction ID / reference").regex(/^[A-Za-z0-9][A-Za-z0-9 ._\/#-]*$/, "Use letters, digits, dashes and spaces only")),
  proofMediaId: optionalText(60),
  website: z.string().max(200).optional(),
});
export type PaymentReferenceInput = z.input<typeof paymentReferenceSchema>;

export const prescriptionInputSchema = z.object({
  name: visitorLine(2, 80, "Please enter your full name"),
  // checked here as well as in submitPrescription, so a bad number ("0300123") is reported together with a missing
  // file instead of only after it (the file error alone came back first; medical-01)
  phone: z
    .string()
    .trim()
    .min(7, "Please enter a valid mobile number")
    .max(20)
    .refine((v) => normalizePkPhone(v) != null, "Please enter a valid mobile number"),
  notes: visitorText(1000),
  mediaId: z.string().min(1, "Please upload your prescription").max(60),
  website: z.string().max(200).optional(), // honeypot (see checkoutInputSchema)
});
export type PrescriptionInput = z.input<typeof prescriptionInputSchema>;

export const prescriptionStatusSchema = z.enum(["PENDING", "VERIFIED", "REJECTED"]);
