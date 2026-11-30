import type { SiteContext } from "@/templates/types";
import { t } from "@/lib/i18n";
import { karachiNow } from "@/lib/utils";
import { HoursTableView } from "@/modules/shared/ui/hours-table-client";
import { luminance, themeColor } from "@/modules/shared/ui/section-blocks";

export { formatTime12h, TimeRange } from "@/modules/shared/ui/time-range";

/**
 * Opening hours from Settings > Opening hours; highlights today and shows open/closed.
 * `showStatus` (default true) renders an "Open now / Closed" pill in the header row. Pass
 * `showStatus={false}` when the same block already shows a restaurant `OpenBadge`, or the status appears twice.
 *
 * Tenant pages are ISR-cached, so the time-dependent parts ("today", open/closed, next opening) are rendered by
 * the client `HoursTableView` from the visitor's clock; the server only supplies the data and the time it
 * rendered with (used for hydration, so the markup matches).
 */
export function HoursTable({
  ctx,
  className,
  showStatus = true,
  light,
  compact,
  title,
  headingLevel = "h3",
}: {
  ctx: SiteContext;
  className?: string;
  showStatus?: boolean;
  light?: boolean;
  compact?: boolean;
  title?: string;
  /** Tag for `title` (default h3). Pass "h2" when the hours block is a page section of its own. */
  headingLevel?: "h2" | "h3";
}) {
  const hours = [...ctx.settings.hours].sort((a, b) => a.day - b.day);
  if (!hours.length) return null;
  const note = ctx.sections.hours?.enabled ? (ctx.sections.hours.data as { note?: { en: string; ur?: string } }).note : undefined;
  const noteText = note ? t(note, ctx.lang) : "";
  // Dark-theme templates (dark page background) render the table on their own dark surfaces without `light`; the
  // status pill needs its dark-surface tones there too (the light-surface ones were ~3:1). Same split as primaryInk().
  const darkTheme = luminance(themeColor(ctx, "bg")) <= 0.18;
  return (
    <HoursTableView
      hours={hours}
      lang={ctx.lang}
      serverTime={karachiNow()}
      showStatus={showStatus}
      light={light}
      darkTheme={darkTheme}
      compact={compact}
      title={title}
      headingLevel={headingLevel}
      note={noteText || undefined}
      className={className}
    />
  );
}
