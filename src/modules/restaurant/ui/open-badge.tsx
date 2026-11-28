import type { SiteContext } from "@/templates/types";
import { karachiNow } from "@/lib/utils";
import { OpenBadgeView } from "./open-badge-client";

/**
 * "Open now / Closed" pill with an "orders paused" notice. Renders nothing when hours are not configured and orders are accepted.
 * `compact` shortens the closed notice; `light` makes the notice readable on dark bands.
 * The closed notice keeps the `text-t-muted-fg` class (when not `light`) so template selectors like `[&>span.text-t-muted-fg]:hidden` still match.
 *
 * Tenant pages are ISR-cached, so open/closed and today's hours are rendered by the client `OpenBadgeView` from the
 * visitor's clock; the server supplies the data and the time it rendered with (used for hydration only).
 */
export function OpenBadge({
  ctx,
  className,
  showHours = true,
  compact,
  light,
}: {
  ctx: SiteContext;
  className?: string;
  showHours?: boolean;
  compact?: boolean;
  light?: boolean;
}) {
  return (
    <OpenBadgeView
      hours={ctx.settings.hours}
      paused={!ctx.settings.restaurant.acceptingOrders}
      lang={ctx.lang}
      serverTime={karachiNow()}
      className={className}
      showHours={showHours}
      compact={compact}
      light={light}
    />
  );
}
