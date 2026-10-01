"use client";

/**
 * Sticky bottom bar (count + total + "View order"). Hidden while the order is empty, while the drawer is open and on
 * /menu/checkout (the checkout has its own order summary; the bar only covered its fields on phones).
 *
 * While it shows, the site footer gets extra bottom padding equal to the bar's height, so the last footer lines
 * (copyright, links) can still be scrolled clear of it.
 *
 * One bar per page: the template layout renders the bar and drawer for every page, and the shared /menu page renders
 * its own with `fallback`, which only shows when no layout bar/drawer is mounted (a layout without one still gets it).
 */
import * as React from "react";
import { usePathname } from "next/navigation";
import { ShoppingBag } from "lucide-react";
import { t } from "@/lib/i18n";
import { cn, formatPKR } from "@/lib/utils";
import { rs } from "../strings";
import type { RestaurantCtx } from "../types";
import { useOrder } from "./order-provider";

/* ---------- one bar / drawer per page ---------- */

type ChromeKind = "bar" | "drawer";
const mounted: Record<ChromeKind, number> = { bar: 0, drawer: 0 };
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
const subscribe = (cb: () => void) => {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
};

/**
 * Registers a primary (non-fallback) bar or drawer while it is mounted, and tells a fallback one whether a primary
 * exists. Returns true when this instance should stay hidden (it is a fallback and a primary is mounted).
 */
export function useCartChromeSlot(kind: ChromeKind, fallback: boolean): boolean {
  React.useLayoutEffect(() => {
    if (fallback) return;
    mounted[kind] += 1;
    emit();
    return () => {
      mounted[kind] -= 1;
      emit();
    };
  }, [kind, fallback]);
  const primaryMounted = React.useSyncExternalStore(
    subscribe,
    () => mounted[kind] > 0,
    () => false,
  );
  return fallback && primaryMounted;
}

/* ---------- footer spacer ---------- */

/** The page's site footer (not a drawer's or dialog's footer). */
function siteFooter(): HTMLElement | null {
  const all = Array.from(document.querySelectorAll<HTMLElement>("footer")).filter((f) => !f.closest('[role="dialog"], aside'));
  return all[all.length - 1] ?? null;
}

/**
 * The footer's own padding, recorded before the first spacer touches it. Shared by every spacer on the page so an
 * overlapping second one (a fallback bar, a re-run during navigation) never records the already padded value as the
 * "original" and puts it back after the order is cleared (the footer kept the extra space after checkout).
 */
const footerOriginal = new WeakMap<HTMLElement, { inline: string; base: number; users: number }>();

/** While `el` is shown, pads the site footer's bottom by its height so the fixed bar never hides the last lines. */
function useFooterSpacer(el: React.RefObject<HTMLDivElement | null>, active: boolean, pathname: string | null) {
  React.useLayoutEffect(() => {
    const bar = el.current;
    const footer = active ? siteFooter() : null;
    if (!bar || !footer) return;
    let rec = footerOriginal.get(footer);
    if (!rec) {
      rec = { inline: footer.style.paddingBottom, base: parseFloat(getComputedStyle(footer).paddingBottom) || 0, users: 0 };
      footerOriginal.set(footer, rec);
    }
    rec.users += 1;
    const { base } = rec;
    const apply = () => {
      footer.style.paddingBottom = `${base + bar.offsetHeight}px`;
    };
    apply();
    const ro = new ResizeObserver(apply);
    ro.observe(bar);
    return () => {
      ro.disconnect();
      const cur = footerOriginal.get(footer);
      if (!cur) return;
      cur.users -= 1;
      if (cur.users <= 0) {
        footer.style.paddingBottom = cur.inline;
        footerOriginal.delete(footer);
      }
    };
    // pathname: a page-level footer is replaced on navigation, so the spacer re-targets the new one
  }, [el, active, pathname]);
}

const isCheckout = (path: string | null) => !!path && /\/menu\/checkout\/?$/.test(path);

export function CartBar({
  ctx,
  className,
  fallback = false,
}: {
  ctx: RestaurantCtx;
  className?: string;
  /** render only when no other (layout) CartBar is mounted; used by the shared /menu page */
  fallback?: boolean;
}) {
  const { count, subtotal, hydrated, openDrawer, drawerOpen } = useOrder();
  const pathname = usePathname();
  const superseded = useCartChromeSlot("bar", fallback);
  const ref = React.useRef<HTMLDivElement>(null);
  const visible = hydrated && count > 0 && !drawerOpen && !superseded && !isCheckout(pathname);
  useFooterSpacer(ref, visible, pathname);
  if (!visible) return null;
  const lang = ctx.lang;
  return (
    <div ref={ref} className={cn("pointer-events-none fixed inset-x-0 bottom-0 z-40 px-4 pb-4 sm:pb-6", className)} dir={ctx.dir}>
      {/* one line at any width: nowrap spans, a compact gap/padding on phones, and below 420px (beside the WhatsApp
          float) the "View order" words become screen-reader only (the bag icon and the whole bar still open the order) */}
      <button
        type="button"
        onClick={openDrawer}
        data-fab-lift=""
        className="pointer-events-auto mx-auto flex w-full max-w-md items-center justify-between gap-2 rounded-full bg-t-primary px-4 py-3 text-t-primary-fg shadow-2xl transition hover:brightness-110 sm:gap-3 sm:px-5"
      >
        <span className="flex items-center gap-2 whitespace-nowrap text-sm font-semibold">
          <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-white/20 text-xs font-bold tabular-nums">{count}</span>
          {count === 1 ? t(rs.item, lang) : t(rs.items, lang)}
        </span>
        <span className="flex items-center gap-2 whitespace-nowrap text-sm font-semibold">
          <span className="max-[419px]:sr-only">{t(rs.viewOrder, lang)}</span>
          <ShoppingBag className="size-4 shrink-0" aria-hidden="true" />
        </span>
        <bdi className="whitespace-nowrap text-sm font-bold tabular-nums">{formatPKR(subtotal, { lang })}</bdi>
      </button>
    </div>
  );
}
