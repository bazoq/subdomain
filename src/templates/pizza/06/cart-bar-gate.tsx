"use client";

import * as React from "react";
import { usePathname } from "next/navigation";

/**
 * Hides the floating "View order" bar on the checkout page, where it sat over the order summary
 * and duplicated the "Place order" button right below it.
 */
export function CartBarGate({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  if (pathname?.startsWith("/menu/checkout")) return null;
  return <>{children}</>;
}
