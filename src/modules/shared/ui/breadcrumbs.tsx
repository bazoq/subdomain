import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { t, ui, type Lang } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export type Crumb = { label: string; href?: string };

/**
 * tone:
 *  - "default": muted text on the page background
 *  - "light":   on a dark (t-dark) surface → dark-fg colours
 *  - "inherit": follow the parent's text colour (e.g. primary-fg on a primary surface)
 * `light` is kept as a shorthand for tone="light".
 */
export function Breadcrumbs({
  items,
  lang,
  light,
  tone,
  className,
}: {
  items: Crumb[];
  lang: Lang;
  light?: boolean;
  tone?: "default" | "light" | "inherit";
  className?: string;
}) {
  const all: Crumb[] = [{ label: t(ui.home, lang), href: "/" }, ...items];
  const mode = tone ?? (light ? "light" : "default");
  return (
    <nav
      aria-label={lang === "ur" ? "صفحے کا راستہ" : "Breadcrumb"}
      className={cn("text-sm", mode === "light" && "text-t-dark-fg/70", mode === "default" && "text-t-muted-fg", mode === "inherit" && "text-inherit", className)}
    >
      <ol className="flex flex-wrap items-center gap-1.5">
        {all.map((c, i) => {
          const last = i === all.length - 1;
          return (
            <li key={i} className="flex items-center gap-1.5">
              {i > 0 ? <ChevronRight className="size-3.5 opacity-60 rtl:rotate-180" aria-hidden="true" /> : null}
              {c.href && !last ? (
                <Link
                  href={c.href}
                  className={cn(
                    "transition hover:underline",
                    mode === "light" && "hover:text-t-dark-fg",
                    mode === "default" && "hover:text-t-fg",
                    // full opacity: 80% dropped small white crumbs on bright primaries (coral, red) below 4.5:1
                    mode === "inherit" && "underline-offset-2",
                  )}
                >
                  {c.label}
                </Link>
              ) : (
                <span
                  aria-current={last ? "page" : undefined}
                  className={cn("font-medium", mode === "light" && "text-t-dark-fg", mode === "default" && "text-t-fg")}
                >
                  {c.label}
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
