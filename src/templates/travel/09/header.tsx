"use client";

/**
 * travel-09 header: minimal wordmark, tiny uppercase nav, Instagram icon and a small dropdown panel on
 * phones/tablets. Client component so the dropdown closes on navigation, Escape and outside clicks (the
 * old no-JS <details> stayed open over the next page after following one of its links), and so the
 * language switch returns to the current page instead of the home page.
 */
import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import type { HeaderCtx } from "@/templates/client-ctx";
import { t, ui } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { Img } from "@/templates/ui/image";
import { LangSwitch } from "@/templates/ui/lang-switch";
import { SocialLinks } from "@/modules/shared/ui/social-links";

// The header pill used to read "Packages" right next to the "Packages" nav link; it is now the enquiry action.
const PLAN_TRIP = { en: "Plan a trip", ur: "ٹرپ پلان کریں" };

export function WanderlyHeader({ ctx }: { ctx: HeaderCtx }) {
  const lang = ctx.lang;
  const ig = ctx.settings.social.instagram;
  const pathname = usePathname() ?? "/";
  // open state is keyed by pathname, so following a link closes the panel without an effect
  const [openAt, setOpenAt] = React.useState<string | null>(null);
  const open = openAt === pathname;
  const wrapRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpenAt(null);
    const onDown = (e: PointerEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpenAt(null);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
    };
  }, [open]);

  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`));
  // A Latin wordmark keeps Syne in Urdu mode (the RTL rule swaps .font-heading to Nastaliq, which has
  // no Latin glyphs, so "WANDERLY" fell back to a generic serif).
  const latinName = !/[؀-ۿ]/.test(ctx.tenant.name);
  // Urdu labels drop the uppercase letter-spacing (it pulls Nastaliq glyphs apart) and get a readable size
  // (16px: 14px Nastaliq nav links read as tiny marks next to the Latin wordmark)
  const rtlText = "rtl:text-base rtl:font-normal rtl:tracking-normal";

  return (
    <header className="sticky top-0 z-50 border-b border-t-border bg-t-bg/95 text-t-fg backdrop-blur">
      <div className="t-container flex h-14 items-center justify-between gap-3 sm:gap-6">
        <Link href="/" className="flex min-w-0 items-center" aria-label={ctx.tenant.name}>
          {ctx.settings.branding.logoUrl ? (
            <Img src={ctx.settings.branding.logoUrl} alt={ctx.tenant.name} className="h-7 w-auto max-w-36 object-contain" />
          ) : (
            <span
              dir={latinName ? "ltr" : undefined}
              className={cn(
                // 320px phones: a tighter size/tracking keeps "WANDERLY" whole (it truncated to "WANDER…")
                "font-heading truncate whitespace-nowrap text-base font-extrabold uppercase tracking-[0.12em] min-[360px]:text-lg min-[360px]:tracking-[0.2em]",
                latinName ? "[font-family:var(--t-font-heading)]! leading-normal!" : "rtl:tracking-normal",
              )}
            >
              {ctx.tenant.name}
            </span>
          )}
        </Link>
        <nav className="hidden items-center gap-6 lg:flex" aria-label={t(ui.mainNavigation, lang)}>
          {ctx.nav.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              aria-current={isActive(n.href) ? "page" : undefined}
              className={cn(
                "whitespace-nowrap text-xs font-medium uppercase tracking-widest text-t-muted-fg transition hover:text-t-fg",
                rtlText,
                isActive(n.href) && "text-t-fg underline decoration-t-accent decoration-2 underline-offset-8",
              )}
            >
              {t(n.label, lang)}
            </Link>
          ))}
        </nav>
        <div className="flex shrink-0 items-center gap-3">
          <LangSwitch ctx={ctx} currentPath={pathname} className="hidden whitespace-nowrap text-xs uppercase tracking-widest sm:inline-flex" />
          {ig ? <SocialLinks social={{ instagram: ig }} size="sm" variant="ghost" lang={lang} /> : null}
          <Link
            href="/contact"
            className={cn(
              "hidden whitespace-nowrap rounded-full bg-t-primary px-4 py-2 text-xs font-bold uppercase tracking-widest text-t-primary-fg transition hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-t-primary md:inline-flex",
              rtlText,
            )}
          >
            {t(PLAN_TRIP, lang)}
          </Link>
          <div ref={wrapRef} className="relative lg:hidden">
            <button
              type="button"
              onClick={() => setOpenAt(open ? null : pathname)}
              className="flex size-9 items-center justify-center"
              aria-label={t(open ? ui.closeMenu : ui.openMenu, lang)}
              aria-expanded={open}
              aria-controls="t09-mobile-nav"
            >
              {open ? <X className="size-5" aria-hidden="true" /> : <Menu className="size-5" aria-hidden="true" />}
            </button>
            <nav
              id="t09-mobile-nav"
              hidden={!open}
              className="absolute end-0 top-11 z-50 w-64 max-w-[calc(100vw-2rem)] border border-t-border bg-t-bg p-4 shadow-xl"
              aria-label={t(ui.mainNavigation, lang)}
            >
              {ctx.nav.map((n) => (
                <Link
                  key={n.href}
                  href={n.href}
                  aria-current={isActive(n.href) ? "page" : undefined}
                  className={cn("block py-2 text-sm font-medium uppercase tracking-widest rtl:text-base rtl:tracking-normal", isActive(n.href) && "text-[color-mix(in_srgb,var(--t-accent)_80%,black)]")}
                >
                  {t(n.label, lang)}
                </Link>
              ))}
              <div className="mt-3 border-t border-t-border pt-3">
                <LangSwitch ctx={ctx} currentPath={pathname} className="text-xs uppercase tracking-widest" />
              </div>
            </nav>
          </div>
        </div>
      </div>
    </header>
  );
}
