import Link from "next/link";
import { Star } from "lucide-react";
import { t, type Lang } from "@/lib/i18n";
import { WRITE_REVIEW_HASH } from "../rules";
import { rui } from "../strings";

/**
 * Account order page, delivered orders only: one "Review this product" link per product the shop still shows. The
 * link opens the product page's review form (#write-review). The caller passes the visible products only.
 */
export function ReviewYourItems({ items, lang }: { items: { key: string; name: string; slug: string }[]; lang: Lang }) {
  if (!items.length) return null;
  return (
    <section aria-labelledby="rate-items-title" className="rounded-[var(--t-radius)] border border-t-border bg-t-card p-4 sm:p-5">
      <h2 id="rate-items-title" className="font-heading flex items-center gap-2 text-lg font-semibold">
        <Star className="size-5 text-amber-500" aria-hidden="true" />
        {t(rui.rateItems, lang)}
      </h2>
      <p className="mt-1 text-sm text-t-muted-fg">{t(rui.rateItemsHint, lang)}</p>
      <ul className="mt-3 divide-y divide-t-border">
        {items.map((i) => (
          <li key={i.key} className="flex flex-wrap items-center justify-between gap-2 py-2">
            <span className="text-sm font-medium">{i.name}</span>
            <Link href={`/shop/${i.slug}#${WRITE_REVIEW_HASH}`} className="t-btn t-btn-outline min-h-11 px-4 text-sm">
              {t(rui.reviewThis, lang)}
              <span className="sr-only">: {i.name}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
