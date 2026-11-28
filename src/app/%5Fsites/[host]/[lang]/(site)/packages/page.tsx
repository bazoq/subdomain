import type { Metadata } from "next";
import { getSiteContext, requireTenant } from "@/server/site";
import { tenantPageMetadata } from "@/server/site-seo";
import { requireModulePage } from "@/modules/shared/module-gate";
import { Container } from "@/templates/ui";
import { t, type Lang } from "@/lib/i18n";
import { getDestinations, getPackages } from "@/modules/travel/queries";
import { isPackageKind, kindLabel } from "@/modules/travel/helpers";
import { PackageGrid, PackageSearch, PackageTabs, travelStrings as ts } from "@/modules/travel/ui";

/** Reads `searchParams` (filters, pagination, pre-fill or an order token), so it renders per request; never ISR-cached. */
export const dynamic = "force-dynamic";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;
const str = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)?.trim().slice(0, 120) ?? "";

/** One line under the page title, also the meta description: fully in the page language. */
function intro(lang: Lang, name: string): string {
  return lang === "ur"
    ? `${name} کے عمرہ، حج، شمالی علاقہ جات کے ٹورز اور بین الاقوامی ہالیڈے پیکجز۔ آن لائن یا واٹس ایپ پر بک کریں۔`
    : // a name ending in "." ("Travel Co.") supplies the sentence period itself, never "Co.."
      `Umrah, Hajj, northern-areas tours and international holiday packages from ${name.replace(/\.+$/, "")}. Book online or on WhatsApp.`;
}

export async function generateMetadata(): Promise<Metadata> {
  const [ctx, tc] = await Promise.all([getSiteContext(), requireTenant()]);
  requireModulePage(ctx, "travel");
  return tenantPageMetadata(tc, ctx.lang, {
    title: t(ts.packages, ctx.lang),
    description: intro(ctx.lang, ctx.tenant.name),
    path: "/packages",
  });
}

export default async function PackagesPage({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const ctx = await getSiteContext();
  requireModulePage(ctx, "travel");
  const filters = { kind: str(sp.kind).toUpperCase(), destination: str(sp.destination), q: str(sp.q) };
  const page = Math.max(1, Number.parseInt(str(sp.page) || "1", 10) || 1);
  const [result, destinations] = await Promise.all([getPackages(ctx.tenant.id, { ...filters, page }), getDestinations(ctx.tenant.id)]);

  return (
    <Container className="py-10 sm:py-14">
      <header className="mb-8 max-w-2xl">
        {/* The eyebrow names the active package type (not the tenant name, which the header already shows). */}
        {isPackageKind(filters.kind) ? <span className="t-eyebrow">{kindLabel(filters.kind, ctx.lang, { plural: true })}</span> : null}
        <h1 className="font-heading mt-2 text-3xl font-bold tracking-tight sm:text-4xl">{t(ts.ourPackages, ctx.lang)}</h1>
        <p className="mt-3 text-t-muted-fg rtl:leading-loose">{intro(ctx.lang, ctx.tenant.name)}</p>
      </header>
      <PackageSearch ctx={ctx} destinations={destinations} className="mb-6 max-w-none" />
      <PackageTabs ctx={ctx} current={filters.kind} counts={result.kinds} params={{ destination: filters.destination, q: filters.q }} className="mb-8" />
      <PackageGrid result={result} ctx={ctx} params={filters} />
    </Container>
  );
}
