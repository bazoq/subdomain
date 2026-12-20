import type { SiteContext } from "@/templates/types";
import { Container, SectionHeading } from "@/templates/ui";
import { t, type LocalizedString } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { getGallery } from "@/modules/shared/queries";
import { GalleryGrid } from "@/modules/shared/ui/islands";
import type { GalleryImage } from "@/modules/shared/ui/gallery-grid";

type HeadingData = { eyebrow?: LocalizedString | string; title?: LocalizedString; album?: string };

export async function GalleryBlock({
  ctx,
  album,
  variant = "grid",
  columns = 3,
  take = 12,
  heading,
  light,
  className,
  id = "gallery",
  bare,
  square,
}: {
  ctx: SiteContext;
  /** defaults to the album configured in the gallery section, then "general"; "all" = every album */
  album?: string;
  variant?: "grid" | "masonry" | "strip";
  columns?: 2 | 3 | 4;
  take?: number;
  heading?: HeadingData;
  light?: boolean;
  className?: string;
  id?: string;
  bare?: boolean;
  /** square-corner tiles for templates whose cards ignore the theme radius (default: tiles follow `--t-radius`) */
  square?: boolean;
}) {
  const sec = (ctx.sections.gallery?.data as HeadingData | undefined) ?? {};
  const wanted = album ?? sec.album ?? "general";
  let rows = await getGallery(ctx.tenant.id, wanted, take);
  // An album that only comes from the section settings (e.g. an older "lookbook" default) and has no photos
  // yet falls back to every album, so the section is not silently dropped. An album the template passes
  // explicitly (e.g. gym "transformations") is respected: that section stays hidden until it has photos.
  if (!rows.length && album === undefined && wanted !== "all") rows = await getGallery(ctx.tenant.id, "all", take);
  if (!rows.length) return null;
  const h = heading ?? sec;
  const items: GalleryImage[] = rows.map((r) => ({ id: r.id, src: r.imageUrl, caption: t(r.caption as LocalizedString, ctx.lang) }));
  // Templates that restyle the old CSS-columns masonry (its `.columns-*` wrapper, `.break-inside-avoid` tiles or the
  // photos' heights) keep that layout; everyone else gets the level-ended flex masonry.
  const legacyMasonry = /columns-|break-inside|_img/.test(className ?? "");
  const body = <GalleryGrid items={items} variant={variant} columns={columns} lang={ctx.lang} legacyMasonry={legacyMasonry} rounded={!square} />;
  if (bare) return <div className={className}>{body}</div>;
  return (
    <section id={id} className={cn("py-16 sm:py-20", light && "bg-t-dark text-t-dark-fg", className)}>
      <Container>
        <SectionHeading eyebrow={h.eyebrow} title={h.title} lang={ctx.lang} light={light} />
        {body}
      </Container>
    </section>
  );
}
