"use client";

/**
 * Full menu: sticky category nav with scroll-spy, search, items per category,
 * item customizer modal. Must be rendered inside <OrderProvider>.
 */
import * as React from "react";
import { Search, X } from "lucide-react";
import { ls, t, ui } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { rs } from "../strings";
import type { MenuCategoryDto, MenuItemDto, RestaurantCtx } from "../types";
import { useOrder, useOrderTypeFromUrl } from "./order-provider";
import { MenuItemCard, cardSizesFor, needsCustomizer, type MenuLayout } from "./menu-item-card";
import { ItemCustomizer, buildCartLine } from "./item-customizer";

const CLEAR_SEARCH = ls("Clear search", "تلاش صاف کریں");

export function MenuBrowser({
  ctx,
  categories,
  layout = "cards",
  columns = 3,
  showSearch = true,
  stickyTop = "0px",
  className,
}: {
  ctx: RestaurantCtx;
  categories: MenuCategoryDto[];
  layout?: MenuLayout;
  /** grid columns on desktop for the "cards" layout */
  columns?: 2 | 3 | 4;
  showSearch?: boolean;
  /** CSS offset for the sticky nav when the template header is sticky (e.g. "64px") */
  stickyTop?: string;
  className?: string;
}) {
  const lang = ctx.lang;
  const order = useOrder();
  // /menu?type=pickup from a pickup-first CTA preselects the checkout's order type
  useOrderTypeFromUrl(order.setOrderType);
  const [query, setQuery] = React.useState("");
  const [active, setActive] = React.useState<string>(categories[0]?.id ?? "");
  const [selected, setSelected] = React.useState<{ item: MenuItemDto; session: number } | null>(null);
  const [open, setOpen] = React.useState(false);
  const navRef = React.useRef<HTMLDivElement>(null);
  const suppressSpy = React.useRef(false);
  const suppressTimer = React.useRef<number | null>(null);

  const allItems = React.useMemo(() => categories.flatMap((c) => c.items), [categories]);

  const openItem = React.useCallback((item: MenuItemDto) => {
    setSelected((prev) => ({ item, session: (prev?.session ?? 0) + 1 }));
    setOpen(true);
  }, []);

  // deep link: /menu#item-<slug> opens the customizer (initial hash + hashchange)
  React.useEffect(() => {
    const check = () => {
      const m = /^#item-(.+)$/.exec(window.location.hash);
      if (!m) return;
      const item = allItems.find((i) => i.slug === decodeURIComponent(m[1]));
      if (item) openItem(item);
    };
    const id = window.setTimeout(check, 0);
    window.addEventListener("hashchange", check);
    return () => {
      window.clearTimeout(id);
      window.removeEventListener("hashchange", check);
    };
  }, [allItems, openItem]);

  // scroll-spy: the active category is the last section whose top has passed a line 30% down the viewport; above the
  // first section that is the first category (an IntersectionObserver band missed a fast scroll back to the top and
  // left the last chip active), and at the very bottom it is the last one (a short last section never reached the line)
  React.useEffect(() => {
    if (query) return;
    const sections = categories.map((c) => document.getElementById(`cat-${c.id}`)).filter((el): el is HTMLElement => !!el);
    if (!sections.length) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      if (suppressSpy.current) return;
      const line = window.innerHeight * 0.3;
      const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
      let current = sections[0];
      if (atBottom && window.scrollY > 0) current = sections[sections.length - 1];
      else for (const el of sections) if (el.getBoundingClientRect().top <= line) current = el;
      setActive(current.id.replace("cat-", ""));
    };
    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [categories, query]);

  // keep active pill in view
  React.useEffect(() => {
    const el = navRef.current?.querySelector<HTMLElement>(`[data-cat="${active}"]`);
    el?.scrollIntoView({ block: "nearest", inline: "center", behavior: "smooth" });
  }, [active]);

  const jump = (id: string) => {
    setActive(id);
    suppressSpy.current = true;
    if (suppressTimer.current) window.clearTimeout(suppressTimer.current);
    suppressTimer.current = window.setTimeout(() => {
      suppressSpy.current = false;
    }, 800);
    const el = document.getElementById(`cat-${id}`);
    if (!el) return;
    const offset = (navRef.current?.getBoundingClientRect().height ?? 0) + 8 + (parseInt(stickyTop, 10) || 0);
    window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - offset, behavior: "smooth" });
  };

  const quickAdd = (item: MenuItemDto) => {
    if (needsCustomizer(item)) return openItem(item);
    order.add(buildCartLine(item, {}, lang));
  };

  const q = query.trim().toLowerCase();
  const filtered: MenuCategoryDto[] = q
    ? categories
        .map((c) => ({
          ...c,
          items: c.items.filter((i) => `${t(i.name, "en")} ${t(i.name, "ur")} ${t(i.description, lang)} ${i.tags.join(" ")}`.toLowerCase().includes(q)),
        }))
        .filter((c) => c.items.length)
    : categories;

  // cards: centred flex rows (fixed card widths = the old grid tracks). Per category the desktop column count avoids a
  // last row with a single card (4 items in 3 columns left one card alone): one column more, else one fewer, else the
  // requested count (the lone card is then centred). A category shorter than one row (2 items in 3 columns) starts at
  // the heading's edge instead: centred, it left an empty gap on both sides under a start-aligned heading.
  const colsFor = (count: number) => {
    const orphan = (n: number) => count > n && count % n === 1;
    return !orphan(columns) ? columns : columns < 4 && !orphan(columns + 1) ? columns + 1 : columns > 2 && !orphan(columns - 1) ? columns - 1 : columns;
  };
  const gridCls = (count: number) => {
    if (layout === "list") return "grid gap-3 md:grid-cols-2";
    if (layout !== "cards") return "";
    const cols = colsFor(count);
    return cn(
      "flex flex-wrap gap-4 [&>*]:w-full sm:[&>*]:w-[calc((100%-1rem)/2)]",
      count < cols ? "justify-start" : "justify-center",
      cols === 2 ? "" : cols === 4 ? "lg:[&>*]:w-[calc((100%-3rem)/4)]" : "lg:[&>*]:w-[calc((100%-2rem)/3)]",
    );
  };

  return (
    <div className={cn("relative", className)} dir={ctx.dir}>
      {/* sticky nav + search */}
      <div ref={navRef} className="sticky z-30 -mx-4 border-b border-t-border bg-t-bg/95 px-4 py-2 backdrop-blur sm:mx-0 sm:px-0" style={{ top: stickyTop }}>
        {/* phones: search on its own row under the chips (side by side it squeezed the chip scroller under the input) */}
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          {/* below lg the chips can overflow: the far edge fades so a cut chip reads as "more, scroll" (mirrored in RTL) */}
          <div className="flex min-w-0 flex-1 gap-1 overflow-x-auto py-1 [scrollbar-width:none] max-lg:pe-6 max-lg:[mask-image:linear-gradient(to_right,#000_calc(100%-2.5rem),transparent)] max-lg:rtl:[mask-image:linear-gradient(to_left,#000_calc(100%-2.5rem),transparent)] [&::-webkit-scrollbar]:hidden">
            {categories.map((c) => (
              <button
                key={c.id}
                type="button"
                data-cat={c.id}
                onClick={() => jump(c.id)}
                className={cn(
                  "shrink-0 whitespace-nowrap rounded-[var(--t-radius)] px-3.5 py-1.5 text-sm font-medium transition",
                  active === c.id && !q ? "bg-t-primary text-t-primary-fg shadow" : "bg-t-muted text-t-fg hover:bg-t-primary/15",
                )}
              >
                {t(c.name, lang)}
              </button>
            ))}
          </div>
          {showSearch ? (
            <div className="relative w-full shrink-0 sm:w-56">
              <Search className="pointer-events-none absolute start-2.5 top-1/2 size-4 -translate-y-1/2 text-t-muted-fg" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t(rs.searchMenu, lang)}
                aria-label={t(ui.search, lang)}
                className="t-input h-9 ps-8 pe-7 text-sm"
              />
              {query ? (
                <button type="button" onClick={() => setQuery("")} className="absolute end-2 top-1/2 -translate-y-1/2 text-t-muted-fg" aria-label={t(CLEAR_SEARCH, lang)}>
                  <X className="size-4" />
                </button>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>

      {filtered.length === 0 ? <p className="py-16 text-center text-t-muted-fg">{t(rs.noResults, lang)}</p> : null}

      {filtered.map((c) => (
        <section key={c.id} id={`cat-${c.id}`} className="scroll-mt-24 py-6 sm:py-8">
          <h2 className="font-heading mb-4 text-2xl font-bold">{t(c.name, lang)}</h2>
          <div className={gridCls(c.items.length)}>
            {c.items.map((item) => (
              <MenuItemCard key={item.id} item={item} ctx={ctx} layout={layout} onSelect={openItem} onQuickAdd={quickAdd} imageSizes={layout === "cards" ? cardSizesFor(colsFor(c.items.length)) : undefined} />
            ))}
          </div>
        </section>
      ))}

      <ItemCustomizer
        key={selected ? `${selected.item.id}:${selected.session}` : "none"}
        item={selected?.item ?? null}
        ctx={ctx}
        open={open}
        onClose={() => setOpen(false)}
        onAdd={(line) => order.add(line)}
      />
    </div>
  );
}
