"use client";

import * as React from "react";
import { usePathname } from "next/navigation";

/**
 * Hides the floating "View order" bar on the checkout page, where it covered the order-notes field on phones
 * and duplicated the "Place order" button of the order summary.
 */
export function CartBarGate({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  if (pathname?.includes("/menu/checkout")) return null;
  return <>{children}</>;
}
