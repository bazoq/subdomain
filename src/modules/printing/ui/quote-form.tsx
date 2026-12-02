import type { SiteContext } from "@/templates/types";
import { t, type LocalizedString } from "@/lib/i18n";
import { getServices } from "@/modules/shared/queries";
import { QuoteFormClient } from "@/modules/printing/ui/quote-form-client";
import { servicePerSqFt } from "@/modules/printing/tiers";

/**
 * Server wrapper: loads the service list for the select and renders the client quote form.
 * `defaultServiceId` may be a service id or a slug (`/quote?service=business-cards`); it is resolved to the id here.
 */
export async function QuoteForm({ ctx, defaultServiceId, defaultQty, className }: { ctx: SiteContext; defaultServiceId?: string; defaultQty?: number; className?: string }) {
  const services = await getServices(ctx.tenant.id, { take: 100 });
  const preselected = defaultServiceId ? services.find((s) => s.id === defaultServiceId || s.slug === defaultServiceId)?.id : undefined;
  // `area`: per-sq-ft services get signage sizes and materials instead of the stationery ones
  return <QuoteFormClient lang={ctx.lang} services={services.map((s) => ({ id: s.id, label: t(s.name as LocalizedString, ctx.lang), area: servicePerSqFt(s.priceNote) }))} defaultServiceId={preselected} defaultQty={defaultQty} className={className} />;
}
