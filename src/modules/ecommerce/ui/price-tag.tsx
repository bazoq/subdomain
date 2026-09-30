import type { Lang } from "@/lib/i18n";
import { cn, formatNumber, formatPKR } from "@/lib/utils";
import { salePercent } from "../pricing";

/**
 * A rupee amount as one unbreakable, isolated run.
 *  - EN: "Rs 4,800" (LTR). A negative amount reads "-Rs 420".
 *  - UR: "4,800 روپے" read right to left; the number (with its sign) is its own LTR run, so "-420" never becomes "420-".
 * Without `lang` both are rendered and the page direction picks one (`rtl:` = Urdu), for callers that have no language
 * (the templates' own product cards).
 */
export function Money({ value, lang, className }: { value: number; lang?: Lang; className?: string }) {
  const n = Number.isFinite(value) ? Math.round(value) : 0;
  const en = (
    <bdi dir="ltr" className={cn("whitespace-nowrap", className)}>
      {formatPKR(n).replace(" ", " ")}
    </bdi>
  );
  const ur = (
    <bdi dir="rtl" className={cn("whitespace-nowrap", className)}>
      <bdi dir="ltr">{`${n < 0 ? "-" : ""}${formatNumber(Math.abs(n), "ur")}`}</bdi>
      {" روپے"}
    </bdi>
  );
  if (lang === "en") return en;
  if (lang === "ur") return ur;
  return (
    <>
      <span className="rtl:hidden">{en}</span>
      <span className="hidden rtl:inline">{ur}</span>
    </>
  );
}

/**
 * Price with optional struck-through compare price and % off pill. Amounts and the pill are isolated runs for Urdu pages.
 * `lang` picks "Rs 4,800" / "4,800 روپے"; without it the page direction decides (see `Money`).
 */
export function PriceTag({
  price,
  comparePrice,
  from,
  size = "md",
  className,
  showPercent = true,
  lang,
}: {
  price: number;
  comparePrice?: number | null;
  /** prefix "From" when the product has cheaper variants */
  from?: string;
  size?: "sm" | "md" | "lg";
  className?: string;
  showPercent?: boolean;
  lang?: Lang;
}) {
  const pct = salePercent(price, comparePrice ?? null);
  const sizes = { sm: "text-sm", md: "text-base", lg: "text-2xl" } as const;
  return (
    <span className={cn("inline-flex flex-wrap items-baseline gap-x-2 gap-y-0.5", className)}>
      {from ? <span className="text-xs text-t-muted-fg">{from}</span> : null}
      <bdi className={cn("font-heading whitespace-nowrap font-bold text-t-fg", sizes[size])}>
        <Money value={price} lang={lang} />
      </bdi>
      {pct ? (
        <>
          <bdi className={cn("whitespace-nowrap text-t-muted-fg line-through", size === "lg" ? "text-base" : "text-xs")}>
            <Money value={comparePrice as number} lang={lang} />
          </bdi>
          {showPercent ? <span dir="ltr" className="rounded-[var(--t-radius)] bg-t-accent px-1.5 py-0.5 text-[10px] font-bold uppercase leading-none text-t-accent-fg">-{pct}%</span> : null}
        </>
      ) : null}
    </span>
  );
}
