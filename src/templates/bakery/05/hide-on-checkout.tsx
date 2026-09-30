"use client";

import type * as React from "react";
import { usePathname } from "next/navigation";

/**
 * Hides its children on the checkout page. There the floating "View order" bar repeats the checkout's own
 * order summary and, on phones, sits on top of the form fields.
 */
export function HideOnCheckout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  return pathname?.endsWith("/menu/checkout") ? null : children;
}
