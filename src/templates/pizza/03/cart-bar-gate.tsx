"use client";

import * as React from "react";
import { usePathname } from "next/navigation";

/**
 * Hides the layout's floating "View order" bar on the checkout page, where it covered the form fields and
 * duplicated the summary's "Place order" button.
 */
export function CartBarGate({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  if (pathname?.startsWith("/menu/checkout")) return null;
  return <>{children}</>;
}
