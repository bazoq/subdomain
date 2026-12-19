"use client";

import * as React from "react";
import { BadgeCheck } from "lucide-react";
import { t, type Lang } from "@/lib/i18n";
import { cn, formatDate } from "@/lib/utils";
import { ERR_TEXT } from "@/modules/accounts/ui/form-kit";
import { loadReviews } from "../actions";
import { scriptLang, type ReviewDTO } from "../rules";
import { rui } from "../strings";
import { RatingStars } from "./rating-stars";

const fill = (s: string, vars: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? ""));

/** One approved review. Visitor text is rendered as plain text (React escapes it); `dir="auto"` lets an Urdu review on
 *  an English page (and the reverse) read in its own direction. */
export function ReviewItem({ review, lang }: { review: ReviewDTO; lang: Lang }) {
  return (
    <article className="border-b border-t-border py-5">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <RatingStars value={review.rating} label={fill(t(rui.outOf5, lang), { r: review.rating })} />
        {review.title ? (
          <h3 dir="auto" lang={scriptLang(review.title)} className="text-base font-semibold">
            {review.title}
          </h3>
        ) : null}
      </div>
      <p dir="auto" lang={scriptLang(review.body)} className="mt-2 whitespace-pre-line text-sm leading-relaxed text-t-fg/90">
        {review.body}
      </p>
      <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-t-muted-fg">
        <span dir="auto" lang={scriptLang(review.name)} className="font-medium text-t-fg">
          {review.name}
        </span>
        {review.verified ? (
          <span className="inline-flex items-center gap-1 font-medium text-[color-mix(in_srgb,#047857_70%,var(--t-fg))]">
            <BadgeCheck className="size-3.5" aria-hidden="true" />
            {t(rui.verified, lang)}
          </span>
        ) : null}
        <time dateTime={review.date}>{formatDate(review.date, false, lang)}</time>
      </p>
    </article>
  );
}

/**
 * Approved reviews of the product page: the first page comes with the cached page; "Show more" and "Verified
 * purchases only" load further pages through a server action (the page itself never reads cookies or query strings).
 */
export function ReviewList({
  productId,
  lang,
  initial,
  showFilter,
}: {
  productId: string;
  lang: Lang;
  initial: { reviews: ReviewDTO[]; total: number };
  /** both verified and other reviews exist */
  showFilter: boolean;
}) {
  const [items, setItems] = React.useState(initial.reviews);
  const [total, setTotal] = React.useState(initial.total);
  const [page, setPage] = React.useState(1);
  const [verifiedOnly, setVerifiedOnly] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState(false);
  const listRef = React.useRef<HTMLDivElement>(null);

  async function load(nextPage: number, onlyVerified: boolean) {
    setBusy(true);
    setError(false);
    try {
      const res = await loadReviews(productId, nextPage, onlyVerified);
      if (!res) throw new Error("unavailable");
      const firstNew = nextPage > 1 ? items.length : 0;
      setItems((prev) => (nextPage > 1 ? [...prev, ...res.reviews.filter((r) => !prev.some((p) => p.id === r.id))] : res.reviews));
      setTotal(res.total);
      setPage(nextPage);
      if (nextPage > 1) {
        // keyboard / screen-reader users continue at the first review that was added
        requestAnimationFrame(() => (listRef.current?.children[firstNew] as HTMLElement | undefined)?.focus());
      }
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      {showFilter ? (
        <label className="mb-4 inline-flex min-h-11 cursor-pointer items-center gap-2 text-sm">
          <input
            type="checkbox"
            className="size-4 accent-[var(--t-primary)]"
            checked={verifiedOnly}
            disabled={busy}
            onChange={(e) => {
              setVerifiedOnly(e.target.checked);
              void load(1, e.target.checked);
            }}
          />
          {t(rui.verifiedOnly, lang)}
        </label>
      ) : null}
      <div ref={listRef} aria-busy={busy || undefined}>
        {items.length ? (
          items.map((r) => (
            // focus target after "Show more" (programmatic only)
            <div key={r.id} tabIndex={-1} className="outline-none">
              <ReviewItem review={r} lang={lang} />
            </div>
          ))
        ) : (
          <p className="py-4 text-sm text-t-muted-fg">{t(verifiedOnly ? rui.noVerified : rui.empty, lang)}</p>
        )}
      </div>
      {error ? (
        <p role="alert" className={cn("mt-3 text-sm", ERR_TEXT)}>
          {t(rui.loadFailed, lang)}
        </p>
      ) : null}
      <p aria-live="polite" className="sr-only">
        {busy ? t(rui.loading, lang) : ""}
      </p>
      {items.length < total ? (
        <button type="button" onClick={() => void load(page + 1, verifiedOnly)} disabled={busy} aria-busy={busy || undefined} className="t-btn t-btn-outline mt-4 min-h-11 px-5 text-sm disabled:opacity-60">
          {busy ? t(rui.loading, lang) : t(rui.showMore, lang)}
        </button>
      ) : null}
    </div>
  );
}
