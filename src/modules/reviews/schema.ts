import { z } from "zod";
import { cleanText } from "@/lib/clean-text";
import { REVIEW_LIMITS } from "./rules";

/* The review form's server-side schema: kept out of ./rules, which the storefront's Client Components import. */

/** Form keys → field error keys; the messages are localized by the action (strings.ts). */
export const reviewInputSchema = z.object({
  productId: z.string().trim().min(1).max(40),
  rating: z.coerce.number().int().min(1).max(5),
  name: z
    .string()
    .transform((s) => cleanText(s))
    .pipe(z.string().min(REVIEW_LIMITS.nameMin).max(REVIEW_LIMITS.nameMax)),
  title: z
    .string()
    .optional()
    .transform((s) => cleanText(s ?? ""))
    .pipe(z.string().max(REVIEW_LIMITS.titleMax)),
  body: z
    .string()
    .transform((s) => cleanText(s, { multiline: true }))
    .pipe(z.string().min(REVIEW_LIMITS.bodyMin).max(REVIEW_LIMITS.bodyMax)),
  /** honeypot: must stay empty */
  website: z.string().max(200).optional(),
});
export type ReviewInput = z.infer<typeof reviewInputSchema>;
