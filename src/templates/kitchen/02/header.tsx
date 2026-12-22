"use client";

/** kitchen-02 two-tier retail header: utility top bar, main bar with a big GET /shop?q= search, category mega-strip. */
import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Languages, Menu, MessageCircle, Phone, Search, X } from "lucide-react";
import type { HeaderCtx } from "@/templates/client-ctx";
import { ls, t, ui } from "@/lib/i18n";
import { cn, formatPkPhone, whatsappLink } from "@/lib/utils";
import { contactPlace } from "@/lib/contact-place";
import { splitLangPrefix } from "@/lib/lang-url";
import { Img } from "@/templates/ui/image";
import { CartButton } from "@/modules/ecommerce/ui/cart-button";
import { sui } from "@/modules/ecommerce/ui/strings";

/** chrome labels for assistive tech (the platform ui dictionary has no menu strings) */
const A11Y = {
  open: ls("Open menu", "مینیو کھولیں"),
  close: ls("Close menu", "مینیو بند کریں"),
  menu: ls("Menu", "مینیو"),
  lang: ls("Switch language", "زبان بدلیں"),
  // names the header search landmark: the listing pages have a second search form, named "Search products" by the
  // shared filters, and two search landmarks with one name fail axe landmark-unique
  search: ls("Search the store", "اسٹور میں تلاش کریں"),
};

export function RetailHeader({ ctx, categories }: { ctx: HeaderCtx; categories: { label: string; href: string }[] }) {
  const rawPath = usePathname() ?? "/";
  // the address bar path carries the language prefix on the non-default language (/ur/shop); nav hrefs, the active
  // state and the listing check use the page path without it
  const pathname = splitLangPrefix(rawPath)?.rest ?? rawPath;
  // drawer state is keyed by pathname so navigating closes it without an effect
  const [openAt, setOpenAt] = React.useState<string | null>(null);
  const open = openAt === pathname;
  const setOpen = (v: boolean) => setOpenAt(v ? pathname : null);
  const triggerRef = React.useRef<HTMLButtonElement>(null);
  const panelRef = React.useRef<HTMLDivElement>(null);
  // A layout effect: focus moves into the dialog in the same commit that shows it. A passive effect can run after the
  // next paint (late on a busy phone), so a quick Tab could still leave from the toggle into the page behind.
  React.useLayoutEffect(() => {
    if (!open) return;
    const panel = panelRef.current;
    const trigger = triggerRef.current;
    // move focus into the dialog, keep Tab inside it, lock the page scroll, and hand focus back on close
    panel?.querySelector<HTMLElement>("button")?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpenAt(null);
      if (e.key !== "Tab" || !panel) return;
      const items = Array.from(panel.querySelectorAll<HTMLElement>("a[href], button"));
      const first = items[0];
      const last = items[items.length - 1];
      if (!panel.contains(document.activeElement)) {
        // focus is still outside (e.g. on the toggle): Tab enters the dialog instead of the page behind it
        e.preventDefault();
        (e.shiftKey ? last : first)?.focus();
      } else if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last?.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first?.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
      trigger?.focus({ preventScroll: true });
    };
  }, [open]);

  const lang = ctx.lang;
  const listing = pathname === "/shop" || pathname.startsWith("/shop/c/");
  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`));
  const other = lang === "ur" ? "en" : "ur";
  const langHref = `/api/lang?to=${other}&back=${encodeURIComponent(rawPath)}`;
  // keep the query and hash (e.g. /shop?q=kettle&sort=newest) when switching language; the server href is the no-JS fallback
  const keepQuery = (e: React.MouseEvent<HTMLAnchorElement>) => {
    const back = `${window.location.pathname}${window.location.search}${window.location.hash}`;
    e.currentTarget.href = `/api/lang?to=${other}&back=${encodeURIComponent(back)}`;
  };
  // drawer links close it explicitly: a same-page link such as "/#about" does not change the pathname
  const close = () => setOpenAt(null);
  const phone = ctx.settings.contact.phone;
  const wa = ctx.settings.contact.whatsapp || phone;
  // display form "0300 1234567" (the raw "+923001234567" stays in the tel: link)
  const phoneText = phone ? formatPkPhone(phone) : "";
  // the Urdu city on Urdu pages (settings.contact.cityUr, else the Urdu name of a known city)
  const place = contactPlace(ctx.settings.contact, lang).city || ctx.tenant.name;

  const searchForm = (id: string, cls?: string) => (
    <form action="/shop" method="get" role="search" aria-label={t(A11Y.search, lang)} className={cn("relative flex items-center", cls)}>
      <label htmlFor={id} className="sr-only">
        {t(ui.search, lang)}
      </label>
      <input id={id} name="q" type="search" placeholder={t(sui.searchPlaceholder, lang)} className="t-input h-11 w-full ps-10! text-sm" />
      <Search className="pointer-events-none absolute start-3 size-4 text-t-muted-fg" aria-hidden="true" />
      <button type="submit" className="t-btn t-btn-primary ms-2 h-11 shrink-0 px-5 text-sm font-bold uppercase">
        {t(ui.search, lang)}
      </button>
    </form>
  );

  return (
    <header className="sticky top-0 z-50 bg-t-bg shadow-sm">
      {/* tier 1 — utility bar */}
      <div className="bg-t-dark text-t-dark-fg">
        <div className="t-container flex h-9 items-center justify-between gap-4 text-xs">
          <p className="truncate font-medium">{place}</p>
          <div className="flex items-center gap-4">
            {phone ? (
              <a href={`tel:${phone}`} className="inline-flex items-center gap-1.5 font-semibold hover:text-t-accent">
                <Phone className="size-3.5" /> <span dir="ltr">{phoneText}</span>
              </a>
            ) : null}
            {wa ? (
              <a href={whatsappLink(wa)} target="_blank" rel="noreferrer" className="hidden items-center gap-1.5 font-semibold hover:text-t-accent sm:inline-flex">
                <MessageCircle className="size-3.5" /> {t(ui.whatsapp, lang)}
              </a>
            ) : null}
            {ctx.settings.languages.urduEnabled ? (
              <a href={langHref} onClick={keepQuery} className="inline-flex items-center gap-1 font-semibold hover:text-t-accent" title={t(A11Y.lang, lang)} lang={other} hrefLang={other}>
                <Languages className="size-3.5" /> {other === "ur" ? "اردو" : "English"}
              </a>
            ) : null}
          </div>
        </div>
      </div>

      {/* tier 2 — logo, search, cart */}
      <div className="border-b-2 border-t-border">
        <div className="t-container flex h-16 items-center gap-4 lg:h-20 lg:gap-8">
          {/* min-w-0 + truncate: a long shop name may shrink on the narrowest phones instead of pushing the menu button off-screen */}
          <Link href="/" className="flex min-w-0 items-center md:shrink-0" aria-label={ctx.tenant.name}>
            {ctx.settings.branding.logoUrl ? (
              <Img src={ctx.settings.branding.logoUrl} alt={ctx.tenant.name} loading="eager" className="h-9 w-auto max-w-36 object-contain lg:h-12" />
            ) : (
              <span className="font-heading truncate text-xl font-extrabold uppercase tracking-tight text-t-primary max-[359px]:text-base lg:text-2xl">{ctx.tenant.name}</span>
            )}
          </Link>
          {searchForm("shop-q-desktop", "hidden flex-1 md:flex")}
          {/* below 390px the cart shows only its icon and count badge (its aria-label still names it), so the shop name fits.
              From md, where the search bar sits beside it, the label is uppercase bold like the Search button and the cart
              is as tall as it (44px); on phones the wider uppercase label would truncate "CHEFLINE APPLIANCES" at 390px */}
          <div className="ms-auto flex shrink-0 items-center gap-1 md:ms-0">
            <CartButton ctx={{ lang }} mode="drawer" showLabel className="h-10 shrink-0 rounded-[var(--t-radius)] bg-t-primary px-3 text-t-primary-fg hover:bg-t-primary/90 md:h-11 md:px-4 md:uppercase md:[&>span.text-sm]:font-bold max-[389px]:[&>span.text-sm]:hidden" />
            <button ref={triggerRef} type="button" onClick={() => setOpen(true)} className="inline-flex size-10 shrink-0 items-center justify-center rounded-[var(--t-radius)] hover:bg-t-muted lg:hidden" aria-label={t(A11Y.open, lang)} aria-expanded={open} aria-controls="mobile-nav">
              <Menu className="size-6" />
            </button>
          </div>
        </div>
        {/* the listing pages (/shop, /shop/c/...) already have their own search field under the title, so the phone
            row is dropped there: two identical search boxes, and 56px less sticky header over the product grid */}
        {listing ? null : <div className="t-container pb-3 md:hidden">{searchForm("shop-q-mobile")}</div>}
      </div>

      {/* tier 3 — category mega-strip. The red #dc2626 is AA on white but 4.39:1 on this grey strip, so the active
          and hover red is the ink token, deepened 12% here (about 5.4:1) */}
      <div className="hidden border-b-4 border-t-primary bg-t-muted [--t-ink:color-mix(in_srgb,var(--t-primary-ink),#000_12%)] lg:block">
        <div className="t-container flex items-center gap-1 overflow-x-auto py-1">
          {ctx.nav.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              aria-current={isActive(n.href) ? "page" : undefined}
              className={cn("shrink-0 px-3 py-2 text-xs font-bold uppercase tracking-wide transition hover:text-t-primary-ink rtl:text-sm rtl:tracking-normal", isActive(n.href) && "text-t-primary-ink")}
            >
              {t(n.label, lang)}
            </Link>
          ))}
          <span className="mx-2 h-5 w-px bg-t-border" aria-hidden="true" />
          {categories.map((c) => (
            <Link
              key={c.href}
              href={c.href}
              aria-current={isActive(c.href) ? "page" : undefined}
              className={cn("shrink-0 px-3 py-2 text-xs font-semibold text-t-muted-fg transition hover:text-t-primary-ink rtl:text-sm", isActive(c.href) && "text-t-primary-ink")}
            >
              {c.label}
            </Link>
          ))}
        </div>
      </div>

      {/* mobile drawer. Closed, it is also visibility:hidden, so the off-canvas panel is not a rendered, visible dialog.
          The visibility transition is on the closed state only: closing, it holds "visible" for the 150ms slide-out;
          opening, the drawer is visible at once, so the effect above can focus the close button */}
      <div id="mobile-nav" className={cn("fixed inset-0 z-[60] lg:hidden", open ? "visible" : "pointer-events-none invisible transition-[visibility]")} aria-hidden={!open} inert={!open}>
        <div className={cn("absolute inset-0 bg-black/50 transition-opacity", open ? "opacity-100" : "opacity-0")} onClick={() => setOpen(false)} />
        <div className={cn("absolute inset-y-0 end-0 flex w-[85%] max-w-sm flex-col bg-t-bg text-t-fg transition-transform", open ? "translate-x-0 shadow-2xl" : "translate-x-full rtl:-translate-x-full")} ref={panelRef} role="dialog" aria-modal="true" aria-label={t(A11Y.menu, lang)}>
          <div className="flex items-center justify-between border-b-2 border-t-border px-4 py-3">
            <span className="font-heading text-lg font-extrabold uppercase text-t-primary">{ctx.tenant.name}</span>
            <button type="button" onClick={() => setOpen(false)} className="rounded-[var(--t-radius)] p-2 hover:bg-t-muted" aria-label={t(A11Y.close, lang)}>
              <X className="size-6" />
            </button>
          </div>
          <nav className="flex-1 overflow-y-auto px-2 py-3" aria-label={t(A11Y.menu, lang)}>
            {ctx.nav.map((n) => (
              <Link key={n.href} href={n.href} onClick={close} aria-current={isActive(n.href) ? "page" : undefined} className={cn("block px-3 py-3 text-base font-bold uppercase hover:bg-t-muted", isActive(n.href) && "text-t-primary")}>
                {t(n.label, lang)}
              </Link>
            ))}
            {categories.length ? (
              <div className="mt-3 border-t border-t-border pt-3">
                {categories.map((c) => (
                  <Link key={c.href} href={c.href} onClick={close} aria-current={isActive(c.href) ? "page" : undefined} className={cn("block px-3 py-2.5 text-sm font-medium text-t-muted-fg hover:bg-t-muted hover:text-t-primary", isActive(c.href) && "text-t-primary")}>
                    {c.label}
                  </Link>
                ))}
              </div>
            ) : null}
            {ctx.settings.languages.urduEnabled ? (
              <a href={langHref} onClick={keepQuery} lang={other} hrefLang={other} className="mt-3 flex items-center gap-2 border-t border-t-border px-3 py-3 text-base font-bold hover:bg-t-muted">
                <Languages className="size-5" /> {other === "ur" ? "اردو" : "English"}
              </a>
            ) : null}
          </nav>
          {phone ? (
            <div className="border-t-2 border-t-border p-4">
              <a href={`tel:${phone}`} className="t-btn t-btn-primary w-full font-bold uppercase">
                <Phone className="size-4" /> <span dir="ltr">{phoneText}</span>
              </a>
            </div>
          ) : null}
        </div>
      </div>
    </header>
  );
}
