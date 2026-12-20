import { z } from "zod";
import type { MenuSize } from "./types";

/*
 * Menu item sizes (JSON column): the zod schema lives here, not in ./types, because ./types is imported by the
 * storefront's Client Components and zod would ship to every visitor's browser with it.
 */
export const menuSizeSchema = z.object({
  name: z.string().trim().min(1).max(40),
  price: z.coerce.number().int().min(0),
});
export const menuSizesSchema = z.array(menuSizeSchema).max(8);

/** The schema's output and the client-safe `MenuSize` type stay identical (compile-time check). */
type Same<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false;
const MENU_SIZE_MATCHES: Same<z.infer<typeof menuSizeSchema>, MenuSize> = true;
void MENU_SIZE_MATCHES;

export function parseSizes(raw: unknown): MenuSize[] {
  const r = menuSizesSchema.safeParse(raw ?? []);
  return r.success ? r.data : [];
}
