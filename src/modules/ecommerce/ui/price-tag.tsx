import { cn, formatPKR } from "@/lib/utils";
import { salePercent } from "../pricing";

/** "Rs 4,800" with a non-breaking space, so the amount never splits and keeps its gap inside RTL text. */
const amount = (n: number) => formatPKR(n).replace(" ", "\u00a0");

/** Price with optional struck-through compare price and % off pill. Amounts and the pill are isolated LTR runs for Urdu pages. */
export function PriceTag({
  price,
  comparePrice,
  from,
  size = "md",
  className,
  showPercent = true,
}: {
  price: number;
  comparePrice?: number | null;
  /** prefix "From" when the product has cheaper variants */
  from?: string;
  size?: "sm" | "md" | "lg";
  className?: string;
  showPercent?: boolean;
}) {
  const pct = salePercent(price, comparePrice ?? null);
  const sizes = { sm: "text-sm", md: "text-base", lg: "text-2xl" } as const;
  return (
    <span className={cn("inline-flex flex-wrap items-baseline gap-x-2 gap-y-0.5", className)}>
      {from ? <span className="text-xs text-t-muted-fg">{from}</span> : null}
      <bdi dir="ltr" className={cn("font-heading whitespace-nowrap font-bold text-t-fg", sizes[size])}>
        {amount(price)}
      </bdi>
      {pct ? (
        <>
          <bdi dir="ltr" className={cn("whitespace-nowrap text-t-muted-fg line-through", size === "lg" ? "text-base" : "text-xs")}>
            {amount(comparePrice as number)}
          </bdi>
          {showPercent ? <span dir="ltr" className="rounded-full bg-t-accent px-1.5 py-0.5 text-[10px] font-bold uppercase leading-none text-t-accent-fg">-{pct}%</span> : null}
        </>
      ) : null}
    </span>
  );
}
