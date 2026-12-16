"use client";

/**
 * Lightweight cart-count hook for template headers. Works with or without <OrderProvider>:
 * subscribes to localStorage + cart change events via useSyncExternalStore.
 */
import * as React from "react";
import { ShoppingBag } from "lucide-react";
import { cn } from "@/lib/utils";
import { cartCountLabel } from "@/modules/shared/i18n-format";
import { FOOD_CART_EVENT, foodCartKey } from "./order-provider";

const cache = new Map<string, { raw: string | null; count: number }>();

function readCount(host: string): number {
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(foodCartKey(host));
  } catch {
    raw = null;
  }
  const c = cache.get(host);
  if (c && c.raw === raw) return c.count;
  let count = 0;
  if (raw) {
    try {
      const parsed = JSON.parse(raw) as { lines?: { qty?: number }[] };
      count = (parsed.lines ?? []).reduce((n, l) => n + (typeof l.qty === "number" ? l.qty : 0), 0);
    } catch {
      count = 0;
    }
  }
  cache.set(host, { raw, count });
  return count;
}

function subscribe(host: string, cb: () => void) {
  const onStorage = (e: StorageEvent) => {
    if (e.key === null || e.key === foodCartKey(host)) cb();
  };
  window.addEventListener(FOOD_CART_EVENT, cb);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(FOOD_CART_EVENT, cb);
    window.removeEventListener("storage", onStorage);
  };
}

export function useCartCount(host: string): number {
  const sub = React.useCallback((cb: () => void) => subscribe(host, cb), [host]);
  return React.useSyncExternalStore(
    sub,
    () => readCount(host),
    () => 0,
  );
}

const URDU_SCRIPT = /[\u0600-\u06FF]/;

/**
 * Header link to checkout with a count bubble. The accessible name carries the count ("Cart, 2 items" /
 * "کارٹ، 2 آئٹمز"); the language follows `lang`, else the script of the (already localized) `label`.
 * The bubble takes the surface's contrast pair (`--t-pop` / `--t-pop-fg`, globals.css): primary on light bars,
 * the bar's own foreground on primary / dark bars, where a primary bubble disappeared.
 */
export function CartCountLink({ host, className, label, lang }: { host: string; className?: string; label?: string; lang?: "en" | "ur" }) {
  const count = useCartCount(host);
  const name = label ?? "Your order";
  const l = lang ?? (URDU_SCRIPT.test(name) ? "ur" : "en");
  return (
    <a href="/menu/checkout" className={cn("relative inline-flex items-center gap-2", className)} aria-label={cartCountLabel(name, count, l)}>
      <ShoppingBag className="size-5" aria-hidden="true" />
      {label ? <span>{label}</span> : null}
      {count > 0 ? (
        <span aria-hidden="true" className="absolute -end-2 -top-2 flex min-w-5 items-center justify-center rounded-full bg-[var(--t-pop,var(--t-primary))] px-1 text-[10px] font-bold leading-5 text-[var(--t-pop-fg,var(--t-primary-fg))]">
          {count > 99 ? "99+" : count}
        </span>
      ) : null}
    </a>
  );
}
