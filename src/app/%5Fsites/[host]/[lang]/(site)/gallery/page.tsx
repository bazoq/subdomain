import type { Metadata } from "next";
import Link from "next/link";
import { getSiteContext, requireTenant } from "@/server/site";
import { breadcrumbJsonLd, nameInSentence, tenantPageMetadata } from "@/server/site-seo";
import { JsonLd } from "@/components/site/json-ld";
import { db } from "@/server/db";
import { Container } from "@/templates/ui";
import { ls, t, ui, type Lang, type LocalizedString } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { PageHero } from "@/modules/shared/ui/page-hero";
import { GalleryGrid } from "@/modules/shared/ui/gallery-grid";

/** Reads `searchParams` (filters, pagination, pre-fill or an order token), so it renders per request; never ISR-cached. */
export const dynamic = "force-dynamic";

type Props = { searchParams: Promise<{ album?: string }> };

export async function generateMetadata(): Promise<Metadata> {
  const [ctx, tc] = await Promise.all([getSiteContext(), requireTenant()]);
  return tenantPageMetadata(tc, ctx.lang, { title: t(ui.gallery, ctx.lang), description: ctx.lang === "ur" ? `${nameInSentence(ctx.tenant.name)} کی تصاویر۔` : `Photos from ${nameInSentence(ctx.tenant.name)}.`, path: "/gallery" });
}

/** Album keys the seed, section defaults and the admin's examples use; any other key is shown title-cased. */
const ALBUM_LABELS: Record<string, LocalizedString> = {
  general: ls("General", "عمومی"),
  portfolio: ls("Portfolio", "پورٹ فولیو"),
  lookbook: ls("Lookbook", "لُک بُک"),
  transformations: ls("Transformations", "تبدیلیاں"),
  shop: ls("Shop", "دکان"),
  products: ls("Products", "پروڈکٹس"),
  events: ls("Events", "تقریبات"),
};

function albumLabel(a: string, lang: Lang) {
  const known = ALBUM_LABELS[a.toLowerCase()];
  return known ? t(known, lang) : a.replace(/[-_]+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

export default async function GalleryPage({ searchParams }: Props) {
  const [ctx, tc, { album }] = await Promise.all([getSiteContext(), requireTenant(), searchParams]);
  const albums = (await db.galleryItem.groupBy({ by: ["album"], where: { tenantId: ctx.tenant.id }, _count: { _all: true }, orderBy: { album: "asc" } })).map((a) => ({ name: a.album, count: a._count._all }));
  const current = album && albums.some((a) => a.name === album) ? album : "all";
  const rows = await db.galleryItem.findMany({ where: { tenantId: ctx.tenant.id, ...(current !== "all" ? { album: current } : {}) }, orderBy: [{ album: "asc" }, { sortOrder: "asc" }], take: 200 });
  const title = t(ui.gallery, ctx.lang);
  const total = albums.reduce((n, a) => n + a.count, 0);
  const tab = (name: string, label: string, count: number) => (
    <Link
      key={name}
      href={name === "all" ? "/gallery" : `/gallery?album=${encodeURIComponent(name)}`}
      aria-current={current === name ? "page" : undefined}
      // pill on rounded themes, square on radius-none ones (the OpenBadge rule: the radius scaled up, clamped to a pill)
      className={cn("inline-flex items-center gap-1.5 rounded-[calc(var(--t-radius,9999px)*1000)] border px-4 py-2 text-sm font-medium transition", current === name ? "border-t-primary bg-t-primary text-t-primary-fg" : "border-t-border hover:bg-t-muted")}
    >
      {/* bdi: a custom (Latin) album name keeps its count on the correct side in Urdu. The count takes a solid AA ink
          (primary-fg on the active tab, the muted ink otherwise): text at opacity-70 was 3.46:1 (printing-01/03) */}
      <bdi>{label}</bdi> <span className={cn("text-xs", current === name ? "text-t-primary-fg" : "text-t-muted-fg")}>{count}</span>
    </Link>
  );

  return (
    <>
      <JsonLd data={breadcrumbJsonLd(tc, [{ name: t(ui.home, ctx.lang), path: "/" }, { name: title, path: "/gallery" }], tc.host, ctx.lang)} />
      <PageHero ctx={ctx} title={title} breadcrumbs={[{ label: title }]} variant="gradient" />
      <section className="py-12 sm:py-16">
        <Container>
          {albums.length > 1 ? (
            <nav aria-label={ctx.lang === "ur" ? "البمز" : "Albums"} className="mb-8 flex flex-wrap gap-2">
              {tab("all", t(ui.all, ctx.lang), total)}
              {albums.map((a) => tab(a.name, albumLabel(a.name, ctx.lang), a.count))}
            </nav>
          ) : null}
          {rows.length === 0 ? (
            <p className="t-card px-6 py-16 text-center text-t-muted-fg">{ctx.lang === "ur" ? "ابھی کوئی تصویر نہیں۔" : "No photos yet."}</p>
          ) : (
            <GalleryGrid items={rows.map((r) => ({ id: r.id, src: r.imageUrl, caption: t(r.caption as LocalizedString, ctx.lang) }))} variant="masonry" columns={3} lang={ctx.lang} />
          )}
        </Container>
      </section>
    </>
  );
}
