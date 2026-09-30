"use client";

import type * as React from "react";
import { usePathname } from "next/navigation";

/**
 * Hides its children on the checkout page. The floating "View order" bar duplicated the checkout's own order
 * summary there and, on phones, sat on top of the form fields and the "Place order" button.
 */
export function HideOnCheckout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  return pathname?.endsWith("/menu/checkout") ? null : children;
}
