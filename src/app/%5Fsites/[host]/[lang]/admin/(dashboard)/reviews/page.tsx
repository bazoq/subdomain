import Link from "next/link";
import { BadgeCheck, ExternalLink, MessageSquareQuote } from "lucide-react";
import { requireTenantAdmin } from "@/server/auth/guards";
import { db } from "@/server/db";
import type { Prisma } from "@/generated/prisma/client";
import { PageHeader, EmptyState } from "@/components/ui/card";
import { Pagination } from "@/components/ui/pagination";
import { StatusBadge } from "@/components/ui/badge";
import { Select } from "@/components/ui/input";
import { Button, buttonVariants } from "@/components/ui/button";
import { t, type LocalizedString } from "@/lib/i18n";
import { formatDate } from "@/lib/utils";
import { orderLabel } from "@/modules/ecommerce/ui";
import { REVIEW_STATUSES, reviewsEnabled, type ReviewStatusValue } from "@/modules/reviews/rules";
import { RatingStars } from "@/modules/reviews/ui/rating-stars";
import { AdminReviewActions } from "@/modules/reviews/ui/admin-review-actions";

const PAGE = 20;
type SP = { status?: string; rating?: string; product?: string; page?: string };
const STATUS_LABEL: Record<ReviewStatusValue, string> = { PENDING: "Waiting for approval", APPROVED: "Published", REJECTED: "Rejected" };

/**
 * Review moderation: newest first with the queue (PENDING) on top; filters by status, rating and product. Cards at
 * every width (reviews are text). Approve / reject for every admin role, delete for owner / admin.
 */
export default async function ReviewsAdminPage({ searchParams }: { searchParams: Promise<SP> }) {
  const ctx = await requireTenantAdmin();
  const tid = ctx.tenant.id;
  const sp = await searchParams;
  const page = Math.max(1, Math.min(500, Number(sp.page) || 1));
  const status = (REVIEW_STATUSES as readonly string[]).includes(sp.status ?? "") ? (sp.status as ReviewStatusValue) : undefined;
  const ratingN = Number(sp.rating);
  const rating = Number.isInteger(ratingN) && ratingN >= 1 && ratingN <= 5 ? ratingN : undefined;
  const productId = typeof sp.product === "string" && sp.product.length <= 40 ? sp.product : undefined;
  const where: Prisma.ProductReviewWhereInput = {
    tenantId: tid,
    ...(status ? { status } : {}),
    ...(rating ? { rating } : {}),
    ...(productId ? { productId } : {}),
  };
  const [rows, total, byStatus, byProduct] = await Promise.all([
    db.productReview.findMany({
      where,
      // enum order: PENDING, APPROVED, REJECTED → the queue first
      orderBy: [{ status: "asc" }, { createdAt: "desc" }, { id: "desc" }],
      take: PAGE,
      skip: (page - 1) * PAGE,
      include: {
        product: { select: { id: true, name: true, slug: true, isActive: true } },
        order: { select: { id: true, number: true } },
      },
    }),
    db.productReview.count({ where }),
    db.productReview.groupBy({ by: ["status"], where: { tenantId: tid }, _count: { _all: true } }),
    db.productReview.groupBy({ by: ["productId"], where: { tenantId: tid }, _count: { _all: true } }),
  ]);
  const products = byProduct.length
    ? await db.product.findMany({ where: { tenantId: tid, id: { in: byProduct.map((p) => p.productId) } }, select: { id: true, name: true } })
    : [];
  const productName = (name: unknown) => t(name as LocalizedString, "en");
  const productOptions = products.map((p) => ({ id: p.id, name: productName(p.name), n: byProduct.find((b) => b.productId === p.id)?._count._all ?? 0 })).sort((a, b) => a.name.localeCompare(b.name));
  const countOf = (s: ReviewStatusValue) => byStatus.find((b) => b.status === s)?._count._all ?? 0;
  const all = byStatus.reduce((n, b) => n + b._count._all, 0);
  const canDelete = ctx.user.role === "OWNER" || ctx.user.role === "ADMIN";
  const pharmacy = ctx.category.modules.includes("medical");
  const reviewsOn = reviewsEnabled(ctx.category.modules, ctx.settings.commerce);
  const prefix = ctx.settings.commerce.orderPrefix;
  const filtered = Boolean(status || rating || productId);

  const qs = (over: Partial<SP>) => {
    const u = new URLSearchParams();
    const v = { status, rating: rating ? String(rating) : undefined, product: productId, ...over };
    if (v.status) u.set("status", v.status);
    if (v.rating) u.set("rating", v.rating);
    if (v.product) u.set("product", v.product);
    if (v.page && v.page !== "1") u.set("page", v.page);
    const s = u.toString();
    return `/admin/reviews${s ? `?${s}` : ""}`;
  };

  return (
    <>
      <PageHeader
        title="Reviews"
        description="Customers with an account review the products they bought. Nothing appears on your website until you approve it; only approved reviews count towards the star rating."
      />
      {pharmacy ? (
        <p className="mb-4 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          Pharmacies do not show product reviews: customer testimonials about medicines are not allowed in medicine promotion.
        </p>
      ) : !reviewsOn ? (
        <p className="mb-4 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          Reviews are turned off in{" "}
          <Link href="/admin/settings?tab=commerce" className="font-medium underline underline-offset-2">
            Settings › Store
          </Link>
          : the product pages show no reviews and customers cannot write new ones.
        </p>
      ) : null}

      <nav aria-label="Review status" className="mb-3 flex flex-wrap gap-2">
        {[{ key: undefined, label: "All", n: all }, ...REVIEW_STATUSES.map((s) => ({ key: s, label: STATUS_LABEL[s], n: countOf(s) }))].map((tab) => {
          const active = status === tab.key;
          return (
            <Link
              key={tab.label}
              href={qs({ status: tab.key, page: undefined })}
              aria-current={active ? "page" : undefined}
              className={buttonVariants({ variant: active ? "default" : "outline", className: "gap-2" })}
            >
              {tab.label}
              <span className={active ? "rounded-full bg-white px-2 text-xs font-semibold text-brand-700" : "rounded-full bg-slate-100 px-2 text-xs text-slate-700"}>{tab.n}</span>
            </Link>
          );
        })}
      </nav>

      <form className="mb-4 grid gap-2 rounded-xl border border-slate-200 bg-white p-3 shadow-sm sm:grid-cols-[1fr_160px_auto]" action="/admin/reviews" method="get">
        {status ? <input type="hidden" name="status" value={status} /> : null}
        <Select name="product" defaultValue={productId ?? ""} aria-label="Product">
          <option value="">All products</option>
          {productOptions.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name} ({p.n})
            </option>
          ))}
        </Select>
        <Select name="rating" defaultValue={rating ? String(rating) : ""} aria-label="Rating">
          <option value="">All ratings</option>
          {[5, 4, 3, 2, 1].map((r) => (
            <option key={r} value={r}>
              {r} star{r === 1 ? "" : "s"}
            </option>
          ))}
        </Select>
        <div className="flex gap-2">
          <Button type="submit" variant="secondary">
            Filter
          </Button>
          {filtered ? (
            <Link href="/admin/reviews" className={buttonVariants({ variant: "ghost" })}>
              Reset
            </Link>
          ) : null}
        </div>
      </form>

      {rows.length === 0 ? (
        <EmptyState
          icon={<MessageSquareQuote />}
          title={all === 0 ? "No reviews yet" : "Nothing matches"}
          description={all === 0 ? "When a customer reviews a product, it waits here for your approval." : "Try another status, rating or product."}
        />
      ) : (
        <>
          <ul className="space-y-3">
            {rows.map((r) => {
              const name = productName(r.product.name);
              return (
                <li key={r.id} className={`rounded-xl border bg-white p-4 shadow-sm ${r.status === "PENDING" ? "border-amber-300" : "border-slate-200"}`}>
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="flex min-w-0 flex-col sm:flex-row sm:items-center">
                      <Link href={`/admin/products/${r.product.id}`} className="inline-flex min-h-6 items-center font-medium text-slate-900 hover:underline">
                        {name}
                      </Link>
                      {r.product.isActive ? (
                        <a
                          href={`/shop/${r.product.slug}#reviews`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-6 items-center gap-1 text-xs text-slate-600 hover:text-slate-900 hover:underline sm:ms-2"
                        >
                          View on website
                          <ExternalLink className="size-3" aria-hidden="true" />
                          <span className="sr-only">(opens in a new tab)</span>
                        </a>
                      ) : null}
                    </div>
                    <StatusBadge status={r.status} />
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1">
                    <RatingStars value={r.rating} label={`${r.rating} out of 5 stars`} className="text-amber-500" />
                    {r.title ? <p className="font-semibold text-slate-900" dir="auto">{r.title}</p> : null}
                  </div>
                  <p className="mt-2 whitespace-pre-line text-sm text-slate-700" dir="auto">
                    {r.body}
                  </p>
                  <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                    {r.customerId ? (
                      <Link href={`/admin/customers/${r.customerId}`} className="font-medium text-slate-800 hover:underline" dir="auto">
                        {r.name}
                      </Link>
                    ) : (
                      <span className="font-medium text-slate-800" dir="auto">
                        {r.name}
                      </span>
                    )}
                    {r.verified ? (
                      <span className="inline-flex items-center gap-1 font-medium text-emerald-700">
                        <BadgeCheck className="size-3.5" aria-hidden="true" />
                        Verified purchase
                        {r.order ? (
                          <Link href={`/admin/orders/${r.order.id}`} className="underline underline-offset-2">
                            {orderLabel(prefix, r.order.number)}
                          </Link>
                        ) : null}
                      </span>
                    ) : (
                      <span>Not linked to a delivered order</span>
                    )}
                    <time dateTime={r.createdAt.toISOString()}>{formatDate(r.createdAt, true)}</time>
                  </p>
                  <div className="mt-3 border-t border-slate-100 pt-3">
                    <AdminReviewActions id={r.id} status={r.status} canDelete={canDelete} label={`by ${r.name} on ${name}`} />
                  </div>
                </li>
              );
            })}
          </ul>
          <Pagination page={page} pageCount={Math.max(1, Math.ceil(total / PAGE))} hrefFor={(p) => qs({ page: String(p) })} />
        </>
      )}
    </>
  );
}
