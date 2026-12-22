import Link from "next/link";
import { SearchX } from "lucide-react";
import type { SiteContext } from "@/templates/types";
import { t, type Lang } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { gridSizes } from "@/lib/responsive-image";
import type { PackageListResult } from "../queries";
import { packagesHref } from "../helpers";
import { ts } from "../strings";
import { PackageCard } from "./package-card";

/** Server component: grid of packages + pagination. `params` keep current filters in page links. */
export function PackageGrid({
  result,
  ctx,
  params = {},
  className,
  columns = 3,
}: {
  result: PackageListResult;
  ctx: SiteContext;
  params?: Record<string, string | undefined>;
  className?: string;
  columns?: 2 | 3 | 4;
}) {
  const lang = ctx.lang;
  const n = result.items.length;
  if (n === 0) {
    return (
      <div className={cn("t-card flex flex-col items-center px-6 py-16 text-center", className)}>
        <SearchX className="size-10 text-t-muted-fg" aria-hidden="true" />
        <p className="mt-3 font-heading text-lg font-semibold">{t(ts.noPackages, lang)}</p>
        <p className="mt-1 text-sm text-t-muted-fg">{t(ts.noPackagesHint, lang)}</p>
        <Link href="/packages" className="t-btn t-btn-outline mt-5 text-sm">
          {t(ts.clearFilters, lang)}
        </Link>
      </div>
    );
  }
  // "{n} packages found": the count is a bidi-isolated number with a little inline padding in Urdu only, because
  // the Nastaliq space is so narrow that "10 پیکجز" read as one glued word (English keeps its plain space).
  const [before, after = ""] = t(result.total === 1 ? ts.packageFoundOne : ts.packagesFound, lang).split("{n}");
  // 3 columns: a short last row is balanced on a 6-track grid (cards span 2 tracks; the cards of an unbalanced
  // tail span 3 so 10 packages read 3/3/2/2 and 8 read 3/3/2) instead of leaving a lone or off-centre card.
  const rem = n % 3;
  const wide = columns === 3 && n > 3 ? (rem === 1 ? 4 : rem === 2 ? 2 : 0) : 0;
  // card photo widths: `columns` per row from lg (gap-5); the wide tail cards are 2 per row there
  const imageSizes = gridSizes({ base: 1, sm: 2, lg: columns, gap: 20, gapSm: 20 });
  const wideSizes = gridSizes({ base: 1, sm: 2, gap: 20, gapSm: 20 });
  return (
    <div className={className}>
      <p className="mb-4 text-sm text-t-muted-fg" aria-live="polite">
        {before}
        <bdi className="font-semibold text-t-fg rtl:px-1">{result.total}</bdi>
        {after}
      </p>
      <div className={cn("grid gap-5 sm:grid-cols-2", columns === 3 && "lg:grid-cols-6", columns === 4 && "lg:grid-cols-4")}>
        {result.items.map((pkg, i) => (
          <PackageCard
            key={pkg.id}
            pkg={pkg}
            ctx={ctx}
            className={cn(
              columns === 3 && "lg:col-span-2",
              // wider tail cards get a wider photo so their rows stay about as tall as the 3-up rows
              i >= n - wide && "lg:col-span-3 lg:[&>div:first-child]:aspect-[16/9]",
            )}
            imageSizes={i >= n - wide ? wideSizes : imageSizes}
          />
        ))}
      </div>
      <PackagesPagination page={result.page} pageCount={result.pageCount} hrefFor={(p) => packagesHref({ ...params, page: p })} lang={lang} />
    </div>
  );
}

export function PackagesPagination({ page, pageCount, hrefFor, lang = "en" }: { page: number; pageCount: number; hrefFor: (p: number) => string; lang?: Lang }) {
  if (pageCount <= 1) return null;
  const pages = Array.from({ length: pageCount }, (_, i) => i + 1).filter((p) => p === 1 || p === pageCount || Math.abs(p - page) <= 1);
  const cls = "inline-flex min-w-9 items-center justify-center rounded-[var(--t-radius)] border border-t-border px-3 py-2 text-sm font-medium hover:bg-t-muted";
  return (
    <nav className="mt-8 flex flex-wrap items-center justify-center gap-2" aria-label={lang === "ur" ? "صفحات" : "Pagination"}>
      {page > 1 ? (
        <Link href={hrefFor(page - 1)} className={cls} rel="prev" aria-label={lang === "ur" ? "پچھلا" : "Previous"}>
          ‹
        </Link>
      ) : null}
      {pages.map((p, i) => (
        <span key={p} className="contents">
          {i > 0 && pages[i - 1] !== p - 1 ? <span className="px-1 text-t-muted-fg">…</span> : null}
          {p === page ? (
            <span className={cn(cls, "border-t-primary bg-t-primary text-t-primary-fg")} aria-current="page">
              {p}
            </span>
          ) : (
            <Link href={hrefFor(p)} className={cls}>
              {p}
            </Link>
          )}
        </span>
      ))}
      {page < pageCount ? (
        <Link href={hrefFor(page + 1)} className={cls} rel="next" aria-label={lang === "ur" ? "اگلا" : "Next"}>
          ›
        </Link>
      ) : null}
    </nav>
  );
}
