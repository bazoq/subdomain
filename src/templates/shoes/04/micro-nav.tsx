"use client";

/** shoes-04 uppercase micro-nav row under the centred logotype, with the current page marked (gold + hairline). */
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

export function MicroNav({ items, className, label }: { items: { href: string; label: string }[]; className: string; label: string }) {
  const pathname = usePathname() ?? "/";
  // same rule as the shared header: "/" only on the home page, other links also on their sub-pages; "/#about" never
  const isActive = (href: string) => !href.includes("#") && (href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`));
  return (
    <nav aria-label={label} className="flex flex-wrap items-center justify-center gap-x-10 gap-y-2 py-3">
      {items.map((n) => {
        const active = isActive(n.href);
        return (
          <Link
            key={n.href}
            href={n.href}
            aria-current={active ? "page" : undefined}
            // hover gold is the readable mix (raw champagne on the ivory ground is about 2.3:1 at 10px)
            className={cn(className, "border-b pb-1 transition hover:text-[color-mix(in_srgb,var(--t-accent)_55%,var(--t-fg))]", active ? "border-t-accent text-t-fg" : "border-transparent text-t-muted-fg")}
          >
            {n.label}
          </Link>
        );
      })}
    </nav>
  );
}
