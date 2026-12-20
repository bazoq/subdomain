/**
 * blades-01 product card: the text helpers (pure, unit tested in tests/unit/blades-01-card.test.ts).
 */
import type { Lang } from "@/lib/i18n";
import { attributeValue } from "@/modules/ecommerce/mappers";
import type { ProductDTO } from "@/modules/ecommerce/types";

type CardProduct = Pick<ProductDTO, "specs" | "attributes" | "tags">;

/** "Talwar (Mughal & Indo-Persian)" → "Talwar": chips and card labels carry the short name, the category page the full one. */
export function shortName(name: string): string {
  return name.replace(/\s*[(（][^)）]*[)）]\s*$/, "").trim() || name;
}

/** Steel or material from specs/attributes (a key naming the steel or material, not the handle's) or a well-known tag. */
export function steelOf(p: CardProduct, lang: Lang): string | null {
  const kv = [...p.specs, ...p.attributes].find((x) => /steel|material/i.test(x.key) && !/handle/i.test(x.key) && x.value);
  if (kv) return attributeValue(kv, lang);
  return p.tags.find((x) => /damascus|1095|d2|440c|5160|vg-?10|aus-?8|52100|carbon|stainless/i.test(x)) ?? null;
}

/**
 * One line of key facts under the name: the steel in short ("Damascus", not "Damascus (1095 + 15N20), about 200
 * layers") and the blade length. The full specification table is on the product page.
 */
export function cardFacts(p: CardProduct, lang: Lang): string {
  const steel = steelOf(p, lang)?.split(/[,،(（]/)[0].trim() || null;
  const len = [...p.specs, ...p.attributes].find((x) => /^(blade )?length$/i.test(x.key.trim()) && x.value);
  return [steel, len ? attributeValue(len, lang) : null].filter(Boolean).join(" · ");
}

/** A photo's address without its size / format query, to tell that two URLs are the same picture. */
export function photoKey(url: string | null | undefined): string {
  return url ? url.split("?")[0].trim().toLowerCase() : "";
}
