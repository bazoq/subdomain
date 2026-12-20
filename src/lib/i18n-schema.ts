import { z } from "zod";
import type { LocalizedString } from "@/lib/i18n";

/** zod schema of a stored text field { en, ur? } (server-side validation; kept out of `@/lib/i18n`, see there). */
export const localizedString = z.object({
  en: z.string(),
  ur: z.string().optional(),
});

// the schema and the plain type must stay the same shape
type Same<A, B> = [A] extends [B] ? ([B] extends [A] ? true : never) : never;
export const LOCALIZED_STRING_MATCHES: Same<z.infer<typeof localizedString>, LocalizedString> = true;
