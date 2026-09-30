"use client";

import type * as React from "react";
import { usePathname } from "next/navigation";

/** Pages that render their own version of the layout's search / chip band. */
const PATTERNS = {
  // Checkout is a focused form: the search + category band only pushes the fields down.
  checkout: /\/checkout\/?$/,
  // The shop listing pages have their own search box right under the band.
  shop: /\/shop(?:\/c\/[^/]+)?\/?$/,
} as const;

/**
 * Hides its children on the given route. The layout is shared by every page and does not receive the pathname,
 * so this small client gate reads it instead. Matching is done on the path end, so it works whether the pathname
 * is the public path or the tenant-rewritten one.
 */
export function HideOnRoute({ route, children }: { route: keyof typeof PATTERNS; children: React.ReactNode }) {
  const pathname = usePathname() ?? "";
  return PATTERNS[route].test(pathname) ? null : children;
}
