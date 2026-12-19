import { t, type Lang } from "@/lib/i18n";
import { availableStock } from "../pricing";
import type { ProductDTO, VariantDTO } from "../types";
import { fmt, sui } from "./strings";

/**
 * What a product (or one of its variants) can promise right now, for the stock pill, the card badge and the
 * add-to-cart button. Made-to-order products are never "in stock": they are prepared after the order (lead time).
 */
export type StockState =
  | { kind: "mto"; days: number | null }
  | { kind: "out" }
  | { kind: "low"; left: number }
  | { kind: "in" };

export type StockProduct = Pick<ProductDTO, "trackStock" | "stock" | "variants"> & { madeToOrder?: boolean; leadTimeDays?: number | null };

/** Low-stock threshold of the storefront ("Only N left" at N ≤ 5). */
export const LOW_STOCK = 5;

export function stockState(product: StockProduct, variant?: Pick<VariantDTO, "stock"> | null, lowThreshold = LOW_STOCK): StockState {
  if (product.madeToOrder) {
    const d = product.leadTimeDays;
    return { kind: "mto", days: d != null && Number.isFinite(d) && d > 0 ? Math.floor(d) : null };
  }
  const avail = availableStock(product, variant);
  if (avail <= 0) return { kind: "out" };
  if (Number.isFinite(avail) && avail <= lowThreshold) return { kind: "low", left: avail };
  return { kind: "in" };
}

/** "Made to order · ships in ~14 days" / "Only 2 left" / "Sold out" / "In stock" (EN + UR). */
export function stockLabel(state: StockState, lang: Lang): string {
  switch (state.kind) {
    case "mto":
      return state.days ? fmt(t(sui.madeToOrderShips, lang), { n: state.days }) : t(sui.madeToOrder, lang);
    case "out":
      return t(sui.soldOut, lang);
    case "low":
      return fmt(t(sui.lowStock, lang), { n: state.left });
    default:
      return t(sui.inStock, lang);
  }
}
