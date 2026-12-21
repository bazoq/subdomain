import { Flame, Leaf, Sparkles, Star } from "lucide-react";
import { t, type Lang } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { rs } from "../strings";

/*
 * veg: white on emerald-600 was 3.6–3.8:1 at 10px (below AA); it now paints emerald-700 (5.5:1). The `bg-emerald-600`
 * class name stays on purpose: template selectors key on it (pizza-07's outline chips `[&>span.bg-emerald-600]:text-…`,
 * the old pizza-01/03/04 fixes), and the chip redefines that colour locally, so the class paints emerald-700.
 * New template selectors should use `[data-tag=veg]`.
 */
const TAG_STYLES: Record<string, { cls: string; Icon: typeof Flame; label: keyof typeof rs }> = {
  spicy: { cls: "bg-red-600 text-white", Icon: Flame, label: "spicy" },
  veg: { cls: "bg-emerald-600 text-white [--color-emerald-600:var(--color-emerald-700)]", Icon: Leaf, label: "veg" },
  bestseller: { cls: "bg-t-accent text-t-accent-fg", Icon: Star, label: "bestseller" },
  new: { cls: "bg-t-primary text-t-primary-fg", Icon: Sparkles, label: "new" },
};

/** Small badges for item tags (spicy / veg / bestseller / new); corners follow the theme radius. Each chip has `data-tag`. */
export function TagBadges({ tags, lang, className, compact }: { tags: string[]; lang: Lang; className?: string; compact?: boolean }) {
  const known = tags.filter((x) => x in TAG_STYLES);
  if (!known.length) return null;
  return (
    <div className={cn("flex flex-wrap gap-1", className)}>
      {known.map((tag) => {
        const s = TAG_STYLES[tag];
        return (
          <span
            key={tag}
            data-tag={tag}
            // Urdu: 10px uppercase tracked Nastaliq was unreadable (and has no case); the Urdu text-xs step instead
            className={cn("inline-flex items-center gap-1 rounded-[var(--t-radius)] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide shadow-sm ring-1 ring-white/80 rtl:text-xs rtl:tracking-normal rtl:normal-case", s.cls)}
            title={t(rs[s.label], lang)}
          >
            <s.Icon className="size-3" />
            {compact ? null : t(rs[s.label], lang)}
          </span>
        );
      })}
    </div>
  );
}
