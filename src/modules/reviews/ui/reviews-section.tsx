import { t, type Lang } from "@/lib/i18n";
import { formatNumber } from "@/lib/utils";
import { histogramPercent, type RatingSummary, type ReviewDTO } from "../rules";
import { rui } from "../strings";
import { RatingStars } from "./rating-stars";
import { ReviewForm } from "./review-form";
import { ReviewList } from "./review-list";

const fill = (s: string, vars: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? ""));
const STARS = [5, 4, 3, 2, 1] as const;

/** "4.5" / "4" in the page's digits (Urdu keeps Latin digits, see localeFor). */
export function ratingText(value: number, lang: Lang): string {
  return Number.isInteger(value) ? formatNumber(value, lang) : value.toFixed(1);
}

/** Stars + average + count under the product title, linking to the reviews block (only when there are reviews). */
export function RatingLink({ summary, lang, className }: { summary: RatingSummary; lang: Lang; className?: string }) {
  if (!summary.count) return null;
  const avg = ratingText(summary.average, lang);
  const count = summary.count === 1 ? t(rui.countOne, lang) : fill(t(rui.countMany, lang), { n: formatNumber(summary.count, lang) });
  return (
    <a href="#reviews" className={`inline-flex min-h-6 items-center gap-2 text-sm hover:underline ${className ?? ""}`}>
      <RatingStars value={summary.average} label={fill(t(rui.outOf5, lang), { r: avg })} />
      <span className="font-medium">{avg}</span>
      <span className="text-t-muted-fg">({count})</span>
    </a>
  );
}

/**
 * Product page reviews block (server component, part of the ISR page): rating summary + histogram, the write-a-review
 * entry and the approved reviews. Only APPROVED reviews are counted or listed.
 */
export function ReviewsSection({
  productId,
  productSlug,
  lang,
  summary,
  first,
}: {
  productId: string;
  productSlug: string;
  lang: Lang;
  summary: RatingSummary;
  first: { reviews: ReviewDTO[]; total: number };
}) {
  const has = summary.count > 0;
  const avg = ratingText(summary.average, lang);
  return (
    <section id="reviews" aria-labelledby="reviews-title" className="mt-16 scroll-mt-24">
      <h2 id="reviews-title" className="font-heading mb-6 text-2xl font-bold">
        {t(rui.title, lang)}
      </h2>
      <div className="grid gap-8 lg:grid-cols-[minmax(0,20rem)_minmax(0,1fr)] lg:gap-12">
        <div className="space-y-5">
          {has ? (
            <div className="rounded-[var(--t-radius)] border border-t-border bg-t-card p-5">
              <div className="flex items-center gap-4">
                <p className="font-heading text-5xl font-bold leading-none" aria-hidden="true">
                  {avg}
                </p>
                <div className="space-y-1">
                  <RatingStars value={summary.average} label={fill(t(rui.outOf5, lang), { r: avg })} size="md" />
                  <p className="text-sm text-t-muted-fg">{summary.count === 1 ? t(rui.basedOnOne, lang) : fill(t(rui.basedOn, lang), { n: formatNumber(summary.count, lang) })}</p>
                </div>
              </div>
              <ul className="mt-5 space-y-2">
                {STARS.map((s) => {
                  const pct = histogramPercent(summary, s);
                  const n = summary.histogram[s];
                  return (
                    <li key={s} className="flex items-center gap-3 text-sm">
                      <span className="sr-only">{fill(t(rui.rowSr, lang), { s, n, p: pct })}</span>
                      <span aria-hidden="true" className="w-14 shrink-0 tabular-nums text-t-muted-fg">
                        {s === 1 ? t(rui.starRow, lang) : fill(t(rui.starsRow, lang), { s })}
                      </span>
                      <span aria-hidden="true" className="h-2 flex-1 overflow-hidden rounded-full bg-[color-mix(in_srgb,var(--t-fg)_14%,transparent)]">
                        <span className="block h-full rounded-full bg-amber-500" style={{ width: `${pct}%` }} />
                      </span>
                      <span aria-hidden="true" className="w-8 shrink-0 text-end tabular-nums text-t-muted-fg">
                        {formatNumber(n, lang)}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>
          ) : (
            <div className="rounded-[var(--t-radius)] border border-dashed border-t-border p-5">
              <p className="font-medium">{t(rui.empty, lang)}</p>
              <p className="mt-1 text-sm text-t-muted-fg">{t(rui.emptyHint, lang)}</p>
            </div>
          )}
          <div id="write-review" className="scroll-mt-24">
            <ReviewForm productId={productId} productSlug={productSlug} lang={lang} />
          </div>
        </div>
        {has ? <ReviewList productId={productId} lang={lang} initial={first} showFilter={summary.verified > 0 && summary.verified < summary.count} /> : null}
      </div>
    </section>
  );
}
