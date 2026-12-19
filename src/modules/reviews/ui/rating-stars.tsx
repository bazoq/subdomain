import { Star } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Five stars filled to `value` (fractions too: 4.3 fills 86%). One image for assistive technology (`label`, e.g.
 * "4.3 out of 5 stars"); the icons are decorative. In RTL the fill starts on the right, the reading start.
 * No client code: usable on server and client components.
 */
export function RatingStars({ value, label, size = "sm", className }: { value: number; label: string; size?: "sm" | "md" | "lg"; className?: string }) {
  const pct = Math.max(0, Math.min(100, (value / 5) * 100));
  const icon = size === "lg" ? "size-6" : size === "md" ? "size-5" : "size-4";
  const row = (filled: boolean) =>
    Array.from({ length: 5 }, (_, i) => <Star key={i} className={cn(icon, "shrink-0", filled ? "fill-current" : "")} aria-hidden="true" focusable="false" />);
  return (
    <span role="img" aria-label={label} className={cn("relative inline-flex w-fit align-middle", className)}>
      <span className="flex text-[color-mix(in_srgb,var(--t-muted-fg)_55%,transparent)]">{row(false)}</span>
      <span className="absolute inset-y-0 start-0 flex overflow-hidden text-amber-500" style={{ width: `${pct}%` }}>
        {row(true)}
      </span>
    </span>
  );
}
