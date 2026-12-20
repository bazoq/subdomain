"use client";

import * as React from "react";
import { Check, Plus } from "lucide-react";
import { ls, t, type Lang } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { maxQtyFor } from "../pricing";
import type { ProductDTO } from "../types";
import { useCart } from "./cart-provider";
import { fmt, sui } from "./strings";
import { trackEvent } from "@/modules/marketing/events";
import { productTrackItem } from "@/modules/marketing/items";

/** Short confirmation for the card button ("Added to cart" does not fit a phone card in Urdu); screen readers get the full text. */
const addedShort = ls("Added", "شامل ہو گیا");

/**
 * One-click add for simple (variant-less) products on cards. The confirmation keeps the theme's primary colours (a
 * fixed green clashed with dark themes) and swaps the icon and label for 2.5s.
 */
export function QuickAddButton({ product, lang, className, label }: { product: ProductDTO; lang: Lang; className?: string; /** visible label instead of the short "Add" (e.g. "Add to cart" on a full-width card button) */ label?: string }) {
  const cart = useCart();
  const [added, setAdded] = React.useState(false);
  const timer = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  React.useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  const name = t(product.name, lang);

  function onClick(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    cart.add(
      {
        productId: product.id,
        slug: product.slug,
        name,
        imageUrl: product.images[0],
        unitPrice: product.price,
        requiresPrescription: product.requiresPrescription,
        maxQty: maxQtyFor(product),
      },
      1,
    );
    trackEvent({ name: "add_to_cart", items: [productTrackItem(product, { quantity: 1 })] });
    setAdded(true);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setAdded(false), 2500);
  }

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={fmt(t(sui.addNamed, lang), { name })}
      className={cn("t-btn t-btn-primary px-3 py-2 text-sm", className)}
    >
      {added ? <Check className="size-4" /> : <Plus className="size-4" />}
      <span>{added ? t(addedShort, lang) : (label ?? t(sui.quickAdd, lang))}</span>
      {/* the button keeps its "Add <product> to cart" name; screen readers hear the confirmation from this live region */}
      <span aria-live="polite" className="sr-only">
        {added ? `${name}: ${t(sui.added, lang)}` : ""}
      </span>
    </button>
  );
}
