import { MapPin, Search } from "lucide-react";
import type { SiteContext } from "@/templates/types";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { PACKAGE_KINDS } from "../constants";
import { kindLabel, packageDestination } from "../helpers";
import { ts } from "../strings";

/**
 * Hero search: destination + kind → GET /packages?destination=&kind=. No client JS needed.
 * `destinations` (from getDestinations) renders a datalist of suggestions: the value is the English key the
 * filter matches, the label the localized name (Urdu pages).
 */
export function PackageSearch({
  ctx,
  destinations,
  className,
  variant = "card",
}: {
  ctx: SiteContext;
  destinations?: (string | { destination: string; destinationLabel?: unknown })[];
  className?: string;
  variant?: "card" | "plain";
}) {
  const lang = ctx.lang;
  const listId = "pkg-destinations";
  return (
    <form
      method="get"
      action="/packages"
      role="search"
      aria-label={t(ts.searchPackages, lang)}
      className={cn("flex w-full max-w-3xl flex-col gap-2 sm:flex-row sm:items-stretch", variant === "card" && "t-card p-2 shadow-lg", className)}
    >
      <label className="relative flex-1">
        <span className="sr-only">{t(ts.destination, lang)}</span>
        <MapPin className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-t-muted-fg" aria-hidden="true" />
        <input name="destination" list={destinations?.length ? listId : undefined} placeholder={t(ts.anyDestination, lang)} className="t-input h-full ps-9 pe-3" />
        {destinations?.length ? (
          <datalist id={listId}>
            {destinations.map((d) => {
              const pkg = typeof d === "string" ? { destination: d } : d;
              const label = packageDestination(pkg, lang);
              return <option key={pkg.destination} value={pkg.destination} label={label !== pkg.destination ? label : undefined} />;
            })}
          </datalist>
        ) : null}
      </label>
      <label className="flex-1 sm:max-w-[200px]">
        <span className="sr-only">{t(ts.packageType, lang)}</span>
        <select name="kind" defaultValue="" className="t-input h-full">
          <option value="">{t(ts.anyType, lang)}</option>
          {PACKAGE_KINDS.map((k) => (
            <option key={k} value={k}>
              {kindLabel(k, lang)}
            </option>
          ))}
        </select>
      </label>
      <button type="submit" className="t-btn t-btn-primary">
        <Search className="size-4" aria-hidden="true" />
        {t(ts.searchPackages, lang)}
      </button>
    </form>
  );
}
