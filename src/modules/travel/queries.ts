import "server-only";
import { cache } from "react";
import { db } from "@/server/db";
import type { Prisma } from "@/generated/prisma/client";
import { slugify } from "@/lib/utils";
import { asLocalized } from "@/modules/shared/content-types";
import { DESTINATION_URDU, PACKAGES_PAGE_SIZE } from "./constants";
import { isPackageKind } from "./helpers";

/** English keys whose built-in Urdu name contains `q` (an Urdu search for "دبئی" finds "Dubai, UAE"). */
function destinationKeysForUrdu(q: string): string[] {
  if (!/[\u0600-\u06FF]/.test(q)) return [];
  return Object.entries(DESTINATION_URDU)
    .filter(([, ur]) => ur.includes(q))
    .map(([en]) => en);
}

/** Destination match on the English key, the package's own Urdu label and the built-in Urdu names. */
function destinationWhere(q: string): Prisma.TravelPackageWhereInput[] {
  return [
    { destination: { contains: q, mode: "insensitive" } },
    { destinationLabel: { path: ["ur"], string_contains: q } },
    ...destinationKeysForUrdu(q).map((en): Prisma.TravelPackageWhereInput => ({ destination: { contains: en, mode: "insensitive" } })),
  ];
}

export interface PackageListOptions {
  kind?: string;
  destination?: string;
  q?: string;
  featured?: boolean;
  page?: number;
  take?: number;
}

/** Public package listing with kind/destination/keyword filters, pagination and kind counts. */
export const getPackages = cache(async (tenantId: string, opts: PackageListOptions = {}) => {
  const take = Math.min(Math.max(opts.take ?? PACKAGES_PAGE_SIZE, 1), 50);
  const page = Math.max(opts.page ?? 1, 1);
  const base: Prisma.TravelPackageWhereInput = { tenantId, isActive: true };
  const and: Prisma.TravelPackageWhereInput[] = [];
  if (opts.kind && isPackageKind(opts.kind)) and.push({ kind: opts.kind });
  if (opts.featured) and.push({ isFeatured: true });
  if (opts.destination) and.push({ OR: destinationWhere(opts.destination) });
  const q = opts.q?.trim();
  if (q) {
    const qs = slugify(q);
    and.push({
      OR: [
        { title: { path: ["en"], string_contains: q } },
        { title: { path: ["ur"], string_contains: q } },
        ...(qs ? [{ slug: { contains: qs } }] : []),
        ...destinationWhere(q),
      ],
    });
  }
  const where: Prisma.TravelPackageWhereInput = and.length ? { ...base, AND: and } : base;
  const [items, total, kinds] = await Promise.all([
    db.travelPackage.findMany({ where, orderBy: [{ isFeatured: "desc" }, { sortOrder: "asc" }, { createdAt: "desc" }], take, skip: (page - 1) * take }),
    db.travelPackage.count({ where }),
    db.travelPackage.groupBy({ by: ["kind"], where: base, _count: { _all: true } }),
  ]);
  return {
    items,
    total,
    page,
    pageCount: Math.max(1, Math.ceil(total / take)),
    kinds: kinds.map((k) => ({ value: k.kind, count: k._count._all })),
  };
});
export type PackageListResult = Awaited<ReturnType<typeof getPackages>>;

export const getPackage = cache(async (tenantId: string, slug: string) => db.travelPackage.findFirst({ where: { tenantId, slug, isActive: true } }));

/** Featured packages for home pages, topped up with newest ones when there are not enough featured. */
export const getFeaturedPackages = cache(async (tenantId: string, take = 6, kind?: string) => {
  const base: Prisma.TravelPackageWhereInput = { tenantId, isActive: true, ...(kind && isPackageKind(kind) ? { kind } : {}) };
  const featured = await db.travelPackage.findMany({ where: { ...base, isFeatured: true }, orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }], take });
  if (featured.length >= take) return featured;
  const rest = await db.travelPackage.findMany({ where: { ...base, isFeatured: false }, orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }], take: take - featured.length });
  return [...featured, ...rest];
});

/**
 * Distinct destinations (English keys) with active package counts and the first Urdu label a package gives the
 * destination (`destinationLabel`, `{}` when none), sorted by key.
 */
export const getDestinations = cache(async (tenantId: string) => {
  const rows = await db.travelPackage.findMany({ where: { tenantId, isActive: true }, select: { destination: true, destinationLabel: true }, take: 500 });
  const map = new Map<string, { destination: string; destinationLabel: { en: string; ur?: string } | Record<string, never>; count: number }>();
  for (const r of rows) {
    const hit = map.get(r.destination) ?? { destination: r.destination, destinationLabel: {}, count: 0 };
    hit.count++;
    const label = asLocalized(r.destinationLabel);
    if (!("ur" in hit.destinationLabel) && label.ur) hit.destinationLabel = { en: r.destination, ur: label.ur };
    map.set(r.destination, hit);
  }
  return [...map.values()].sort((a, b) => a.destination.localeCompare(b.destination));
});
