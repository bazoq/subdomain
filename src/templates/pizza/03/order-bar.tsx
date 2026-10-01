"use client";

/**
 * pizza-03 mobile order bar ("Order now" + call), pinned to the bottom on phones.
 * Hidden on /menu/checkout: there it pointed back to the menu and covered the order summary and the
 * "Place order" button (the shared CartBar hides itself on checkout for the same reason).
 */
import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Phone, ShoppingBag } from "lucide-react";

export function OrderBar({ orderLabel, callLabel, phone }: { orderLabel: string; callLabel: string; phone?: string }) {
  const pathname = usePathname();
  if (pathname && /\/menu\/checkout\/?$/.test(pathname)) return null;
  return (
    <div className="fixed inset-x-0 bottom-0 z-30 flex items-stretch gap-px border-t border-t-border bg-t-card md:hidden">
      {/* `!`: the unlayered `.t-btn` radius beats rounded-none, which left a floating pill instead of a flush bar */}
      <Link href="/menu" className="t-btn t-btn-primary flex-1 rounded-none! py-3.5 text-sm">
        <ShoppingBag className="size-4" aria-hidden="true" /> {orderLabel}
      </Link>
      {phone ? (
        <a href={`tel:${phone}`} className="flex w-16 items-center justify-center bg-t-muted text-t-primary" aria-label={callLabel}>
          <Phone className="size-5" aria-hidden="true" />
        </a>
      ) : null}
    </div>
  );
}
