import Link from "next/link";

/**
 * Previous / Next pager for admin lists. Deliberately NOT a client component: pages pass `hrefFor` (a function),
 * and functions cannot cross the server → client boundary — when this lived in the "use client" table module,
 * every admin list that rendered it crashed with "Functions cannot be passed directly to Client Components".
 */
export function Pagination({ page, pageCount, hrefFor, label = "Pagination" }: { page: number; pageCount: number; hrefFor: (p: number) => string; label?: string }) {
  if (pageCount <= 1) return null;
  const cls = "inline-flex min-h-10 items-center rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500";
  const disabled = "inline-flex min-h-10 items-center rounded-md border border-slate-200 bg-slate-50 px-3 py-1.5 text-sm text-slate-400";
  return (
    <nav aria-label={label} className="mt-4 flex items-center justify-between text-sm text-slate-600">
      <span aria-live="polite">
        Page {page} of {pageCount}
      </span>
      <div className="flex gap-2">
        {page > 1 ? (
          <Link className={cls} href={hrefFor(page - 1)} rel="prev">
            Previous
          </Link>
        ) : (
          <span className={disabled} aria-disabled="true">
            Previous
          </span>
        )}
        {page < pageCount ? (
          <Link className={cls} href={hrefFor(page + 1)} rel="next">
            Next
          </Link>
        ) : (
          <span className={disabled} aria-disabled="true">
            Next
          </span>
        )}
      </div>
    </nav>
  );
}
