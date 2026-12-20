import { Languages } from "lucide-react";
import type { HeaderCtx } from "@/templates/client-ctx";
import type { Lang } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { LangSwitchLink } from "./fab-avoid";

/* Client-safe: Client Components (template headers) import LangSwitch from here, never from the barrel. */

/** Href that switches the language cookie and returns to `back` (same-origin path only). */
export function langSwitchHref(to: Lang, back = "/") {
  const safeBack = back.startsWith("/") && !back.startsWith("//") ? back : "/";
  return `/api/lang?to=${to}&back=${encodeURIComponent(safeBack)}`;
}

export function LangSwitch({ ctx, className, currentPath = "/" }: { ctx: Pick<HeaderCtx, "lang"> & { settings: Pick<HeaderCtx["settings"], "languages"> }; className?: string; currentPath?: string }) {
  if (!ctx.settings.languages.urduEnabled) return null;
  const other: Lang = ctx.lang === "ur" ? "en" : "ur";
  const label = other === "ur" ? "اردو" : "English";
  const title = other === "ur" ? "Switch to Urdu" : "انگریزی میں دیکھیں";
  return (
    <LangSwitchLink
      to={other}
      href={langSwitchHref(other, currentPath)}
      hrefLang={other}
      lang={other}
      aria-label={title}
      title={title}
      className={cn("inline-flex items-center gap-1 text-sm font-medium", className)}
    >
      <Languages className="size-4" aria-hidden="true" focusable="false" />
      {label}
    </LangSwitchLink>
  );
}
