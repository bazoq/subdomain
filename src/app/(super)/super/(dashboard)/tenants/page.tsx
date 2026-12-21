import Link from "next/link";
import { Globe, Plus, ExternalLink } from "lucide-react";
import { requireSuperPage } from "@/server/super/access";
import { db } from "@/server/db";
import { PageHeader, EmptyState } from "@/components/ui/card";
import { Table, THead, TBody, TR, TH, TD } from "@/components/ui/table";
import { Pagination } from "@/components/ui/pagination";
import { StatusBadge, Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import { CATEGORIES, getCategory } from "@/lib/categories";
import { getTemplateMeta } from "@/templates/registry";
import { hostUrl } from "@/config/site";
import { formatDate } from "@/lib/utils";
import type { Prisma } from "@/generated/prisma/client";
import { RefreshAllDemos } from "@/components/admin/super/demo-refresh";
import { demoIsOutdated } from "@/server/super/demo-refresh-rules";
import { DEMO_DATA_VERSION } from "../../../../../../prisma/seed/demo-data";

export const metadata = { title: "Websites" };
// "Refresh demo content" runs here (one demo per request): allow the longest function time of the plan
export const maxDuration = 60;

const PAGE = 25;

/** First value of a query parameter (`?q=a&q=b` arrives as an array). */
function one(v: string | string[] | undefined): string {
  return (Array.isArray(v) ? v[0] : v) ?? "";
}

export default async function TenantsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireSuperPage(["SUPERADMIN"]);
  const sp = await searchParams;
  const q = one(sp.q).trim().slice(0, 100);
  const category = one(sp.category).slice(0, 40);
  const status = one(sp.status);
  const demo = one(sp.demo); // "" all | "1" only demos | "0" hide demos
  const page = Math.min(10_000, Math.max(1, Math.trunc(Number(one(sp.page) || 1)) || 1));

  const where: Prisma.TenantWhereInput = {
    ...(q ? { OR: [{ name: { contains: q, mode: "insensitive" } }, { slug: { contains: q, mode: "insensitive" } }, { domains: { some: { hostname: { contains: q.toLowerCase() } } } }] } : {}),
    ...(category ? { category } : {}),
    ...(status === "DRAFT" || status === "ACTIVE" || status === "SUSPENDED" ? { status } : {}),
    ...(demo === "1" ? { isDemo: true } : demo === "0" ? { isDemo: false } : {}),
  };
  const [rows, total, demoRows] = await Promise.all([
    db.tenant.findMany({ where, orderBy: { createdAt: "desc" }, take: PAGE, skip: (page - 1) * PAGE, include: { domains: true } }),
    db.tenant.count({ where }),
    db.tenant.findMany({ where: { isDemo: true }, select: { id: true, slug: true, templateId: true, settings: true }, orderBy: { slug: "asc" } }),
  ]);
  // the platform's own demos (demo-<template>) seeded with older demo data than this deployment ships
  const outdated = demoRows.filter((d) => d.slug === `demo-${d.templateId}` && getTemplateMeta(d.templateId) && demoIsOutdated(d.settings, DEMO_DATA_VERSION)).map((d) => ({ id: d.id, label: d.templateId }));
  const pageCount = Math.max(1, Math.ceil(total / PAGE));
  const hrefFor = (p: number) => {
    const u = new URLSearchParams({ ...(q ? { q } : {}), ...(category ? { category } : {}), ...(status ? { status } : {}), ...(demo ? { demo } : {}), page: String(p) });
    return `/super/tenants?${u.toString()}`;
  };

  return (
    <>
      <PageHeader
        title="Websites"
        description={`${total} website${total === 1 ? "" : "s"} on the platform.`}
        actions={
          <Link href="/super/tenants/new" className={buttonVariants({})}>
            <Plus aria-hidden="true" /> New website
          </Link>
        }
      />
      {outdated.length ? (
        <div className="mb-4 flex flex-col gap-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-950 sm:flex-row sm:items-center sm:justify-between">
          <p>
            {outdated.length} demo website{outdated.length === 1 ? " has" : "s have"} older sample content than this version of the platform (demo data v{DEMO_DATA_VERSION}).
          </p>
          <RefreshAllDemos demos={outdated} />
        </div>
      ) : null}
      <form method="get" className="mb-4 grid gap-2 rounded-xl border border-slate-200 bg-white p-3 shadow-sm sm:grid-cols-[1fr_auto_auto_auto_auto]">
        <Input name="q" defaultValue={q} placeholder="Search name, slug or hostname" aria-label="Search name, slug or hostname" type="search" />
        <Select name="category" defaultValue={category} className="sm:w-48" aria-label="Category">
          <option value="">All categories</option>
          {CATEGORIES.map((c) => (
            <option key={c.key} value={c.key}>
              {c.name}
            </option>
          ))}
        </Select>
        <Select name="status" defaultValue={status} className="sm:w-36" aria-label="Status">
          <option value="">Any status</option>
          <option value="DRAFT">Draft</option>
          <option value="ACTIVE">Active</option>
          <option value="SUSPENDED">Suspended</option>
        </Select>
        <Select name="demo" defaultValue={demo} className="sm:w-36" aria-label="Demo websites">
          <option value="">Demos + real</option>
          <option value="0">Hide demos</option>
          <option value="1">Demos only</option>
        </Select>
        <Button type="submit" variant="secondary">
          Filter
        </Button>
      </form>

      {rows.length === 0 ? (
        <EmptyState
          icon={<Globe />}
          title="No websites found"
          description={q || category || status || demo ? "Try clearing the filters." : "Create the first customer website."}
          action={
            q || category || status || demo ? (
              <Link href="/super/tenants" className={buttonVariants({ variant: "outline" })}>
                Clear filters
              </Link>
            ) : (
              <Link href="/super/tenants/new" className={buttonVariants({})}>
                <Plus aria-hidden="true" /> New website
              </Link>
            )
          }
        />
      ) : (
        <Table>
          <THead>
            <tr>
              <TH>Name</TH>
              <TH>Category</TH>
              <TH>Template</TH>
              <TH>Primary hostname</TH>
              <TH>Status</TH>
              <TH>Created</TH>
            </tr>
          </THead>
          <TBody>
            {rows.map((t) => {
              const primary = t.domains.find((d) => d.isPrimary) ?? t.domains[0];
              const meta = getTemplateMeta(t.templateId);
              return (
                <TR key={t.id}>
                  <TD>
                    <Link href={`/super/tenants/${t.id}`} className="font-medium text-slate-900 hover:underline">
                      {t.name}
                    </Link>
                    {t.isDemo ? (
                      <Badge tone="purple" className="ml-2">
                        demo
                      </Badge>
                    ) : null}
                    <p className="text-xs text-slate-500">{t.slug}</p>
                  </TD>
                  <TD>{getCategory(t.category)?.name ?? t.category}</TD>
                  <TD>
                    <span className="text-slate-900">{meta?.name ?? "—"}</span>
                    {meta ? <span className="ml-1 font-mono text-xs text-brand-600">#{meta.code}</span> : null}
                    <p className="font-mono text-[11px] text-slate-500">{t.templateId}</p>
                  </TD>
                  <TD>
                    {primary ? (
                      <a href={hostUrl(primary.hostname)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-brand-600 hover:underline">
                        {primary.hostname}
                        <ExternalLink className="size-3" aria-hidden="true" />
                      </a>
                    ) : (
                      <span className="text-slate-500">no hostname</span>
                    )}
                    {t.domains.length > 1 ? <span className="ml-1 text-xs text-slate-500">+{t.domains.length - 1}</span> : null}
                  </TD>
                  <TD>
                    <StatusBadge status={t.status} />
                  </TD>
                  <TD className="text-xs text-slate-500">{formatDate(t.createdAt)}</TD>
                </TR>
              );
            })}
          </TBody>
        </Table>
      )}
      <Pagination page={page} pageCount={pageCount} hrefFor={hrefFor} />
    </>
  );
}
