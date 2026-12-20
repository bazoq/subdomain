import type { SiteContext } from "@/templates/types";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { getFeaturedItems } from "../queries";
import { rs } from "../strings";
import { toRestaurantCtx } from "../types";
import { MenuItemCard } from "./islands";
import type { MenuLayout } from "./menu-item-card";

/**
 * Server component: featured menu items linking to /menu#item-<slug>. Renders nothing when there are none.
 * Items sit in centred wrapping rows, so a partial last row (e.g. 2 or 4 items on a 3-column desktop) is centred
 * instead of leaving empty columns. `showCta={false}` drops the built-in "See full menu" links when the template
 * renders its own section button; `eyebrow` adds the section's small label above the title.
 */
export async function FeaturedItems({
  ctx,
  take = 6,
  title,
  eyebrow,
  showCta = true,
  layout = "cards",
  className,
}: {
  ctx: SiteContext;
  take?: number;
  title?: string;
  eyebrow?: string;
  showCta?: boolean;
  layout?: MenuLayout;
  className?: string;
}) {
  const items = await getFeaturedItems(ctx.tenant.id, take);
  if (!items.length) return null;
  const rc = toRestaurantCtx(ctx);
  const itemCls = layout === "cards" ? "w-full sm:w-[calc((100%-1rem)/2)] lg:w-[calc((100%-2rem)/3)]" : "w-full md:w-[calc((100%-0.75rem)/2)]";
  return (
    <section className={cn("py-12 sm:py-16", className)}>
      <div className="t-container">
        <div className="mb-8 flex items-end justify-between gap-4">
          <div className="min-w-0">
            {eyebrow ? <p className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-t-primary rtl:tracking-normal">{eyebrow}</p> : null}
            <h2 className="font-heading text-3xl font-bold tracking-tight sm:text-4xl">{title ?? t(rs.popular, ctx.lang)}</h2>
          </div>
          {showCta ? (
            <a href="/menu" className="t-btn t-btn-outline hidden shrink-0 text-sm sm:inline-flex">
              {t(rs.seeFullMenu, ctx.lang)}
            </a>
          ) : null}
        </div>
        <div className={cn("flex flex-wrap justify-center", layout === "cards" ? "gap-4" : "gap-3")}>
          {items.map((item) => (
            <MenuItemCard key={item.id} item={item} ctx={rc} layout={layout} className={itemCls} />
          ))}
        </div>
        {showCta ? (
          <a href="/menu" className="t-btn t-btn-outline mt-6 flex w-full text-sm sm:hidden">
            {t(rs.seeFullMenu, ctx.lang)}
          </a>
        ) : null}
      </div>
    </section>
  );
}
