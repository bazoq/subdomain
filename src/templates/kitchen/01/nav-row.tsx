"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

/**
 * Desktop nav row under the centred logotype. Client-side only for the active state: the current page gets the
 * terracotta colour, a thin underline and `aria-current`. In-page anchors ("/#about") are never marked active.
 */
export function NavRow({ items, label, ur }: { items: { href: string; label: string }[]; label: string; ur: boolean }) {
  const pathname = usePathname() ?? "/";
  const isActive = (href: string) => !href.includes("#") && (href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`));
  return (
    <nav aria-label={label} className="t-container flex items-center justify-center gap-10">
      {items.map((n) => {
        const active = isActive(n.href);
        return (
          <Link
            key={n.href}
            href={n.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "border-b-2 py-2.5 transition hover:text-t-primary",
              active ? "border-t-primary text-t-primary" : "border-transparent text-t-muted-fg",
              // letter-spaced uppercase breaks Nastaliq joins, so Urdu gets a plain, larger label
              ur ? "text-base" : "text-[11px] font-semibold uppercase tracking-[0.25em]",
            )}
          >
            {n.label}
          </Link>
        );
      })}
    </nav>
  );
}
