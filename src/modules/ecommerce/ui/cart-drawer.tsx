"use client";

import * as React from "react";
import Link from "next/link";
import { ShoppingBag, X } from "lucide-react";
import { ls, t, ui } from "@/lib/i18n";
import { cn, formatNumber, formatPKR } from "@/lib/utils";
import { useDialogFocus } from "@/modules/shared/ui/use-dialog-focus";
import { cartKey, type LangCtx } from "../types";
import { CartLine } from "./cart-line";
import { useCart } from "./cart-provider";
import { sui } from "./strings";

const closeLabel = ls("Close cart", "کارٹ بند کریں");

/**
 * Optional slide-over cart. Mount once inside the provider (e.g. in a template layout) and open it with
 * `<CartButton mode="drawer" />` or `useCart().openDrawer()`.
 */
export function CartDrawer({ ctx }: { ctx?: LangCtx }) {
  const cart = useCart();
  const lang = ctx?.lang ?? cart.store?.lang ?? "en";
  const { isOpen, closeDrawer } = cart;
  const panelRef = React.useRef<HTMLElement>(null);
  const closeRef = React.useRef<HTMLButtonElement>(null);
  const titleId = React.useId();
  // modal keyboard contract: focus on the close button, Tab trapped, Escape closes, focus back on the cart button
  const { skipFocusReturn } = useDialogFocus(isOpen, panelRef, closeDrawer, closeRef);
  // links navigate away: no focus return to the header button of the page being left
  const closeAndGo = () => {
    skipFocusReturn();
    closeDrawer();
  };

  React.useEffect(() => {
    if (!isOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [isOpen]);

  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-50">
      <div className="absolute inset-0 bg-black/40" onClick={closeDrawer} aria-hidden="true" />
      <aside
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={cn("absolute inset-y-0 flex w-full max-w-md flex-col bg-t-bg text-t-fg shadow-2xl", "right-0 rtl:left-0 rtl:right-auto", "outline-none")}
      >
        <header className="flex items-center justify-between border-b border-t-border px-5 py-4">
          <h2 id={titleId} className="font-heading text-lg font-semibold">
            {t(sui.cartTitle, lang)} <span className="text-sm font-normal text-t-muted-fg">({formatNumber(cart.count, lang)})</span>
          </h2>
          {/* hover disc follows the theme corners (a round disc on square themes, clothing-02) */}
          <button ref={closeRef} type="button" onClick={closeDrawer} aria-label={t(closeLabel, lang)} className="rounded-[calc(var(--t-radius,9999px)*1000)] p-1.5 hover:bg-t-muted">
            <X className="size-5" />
          </button>
        </header>
        <div className="flex-1 divide-y divide-t-border overflow-y-auto px-5">
          {cart.items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center gap-3 text-center text-t-muted-fg">
              <ShoppingBag className="size-10" />
              <p>{t(ui.emptyCart, lang)}</p>
              <Link href="/shop" onClick={closeAndGo} className="t-btn t-btn-primary">
                {t(ui.continueShopping, lang)}
              </Link>
            </div>
          ) : (
            cart.items.map((item) => <CartLine key={cartKey(item)} item={item} lang={lang} compact />)
          )}
        </div>
        {cart.items.length ? (
          <footer className="border-t border-t-border px-5 py-4">
            <div className="flex justify-between text-sm">
              <span className="text-t-muted-fg">{t(ui.subtotal, lang)}</span>
              <span className="font-bold">{formatPKR(cart.subtotal, { lang })}</span>
            </div>
            <p className="mt-1 text-xs text-t-muted-fg">{t(sui.shippingAtCheckout, lang)}</p>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <Link href="/cart" onClick={closeAndGo} className="t-btn t-btn-outline">
                {t(sui.viewCart, lang)}
              </Link>
              <Link href="/checkout" onClick={closeAndGo} className="t-btn t-btn-primary">
                {t(ui.checkout, lang)}
              </Link>
            </div>
          </footer>
        ) : null}
      </aside>
    </div>
  );
}
