"use client";

import * as React from "react";
import { usePathname } from "next/navigation";

/**
 * Hides the floating "View order" bar on the checkout page, where it covered the order-notes field
 * and duplicated the "Place order" button of the summary.
 */
export function CartBarGate({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  if (pathname?.startsWith("/menu/checkout")) return null;
  return <>{children}</>;
}
