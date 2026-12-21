import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CheckCircle2, Phone } from "lucide-react";
import { getSiteContext, requireTenant } from "@/server/site";
import { tenantPageMetadata } from "@/server/site-seo";
import { requireModulePage } from "@/modules/shared/module-gate";
import { db } from "@/server/db";
import { t, ui, type LocalizedString } from "@/lib/i18n";
import { formatDate, formatPKR, formatPkPhone, whatsappLink } from "@/lib/utils";
import { firstParam, verifyOrderToken } from "@/modules/ecommerce/order-token";
import { orderPayment, rs } from "@/modules/restaurant/strings";
import { toFoodOrderDto } from "@/modules/restaurant/serialize";
import { orderTypeLabel, toRestaurantCtx } from "@/modules/restaurant/types";
import { OrderLookup } from "@/modules/restaurant/ui/order-lookup";
import { OrderSizeLabel, OrderTracker } from "@/modules/restaurant/ui/order-tracker";

/** Reads `searchParams` (filters, pagination, pre-fill or an order token), so it renders per request; never ISR-cached. */
export const dynamic = "force-dynamic";

type Params = Promise<{ number: string }>;
type Search = Promise<Record<string, string | string[] | undefined>>;

/** Live Urdu names for an order line: the item and its add-ons (matched by the English name the snapshot stored). */
const LOCALIZED_MENU_ITEM = { name: true, modifierGroups: { select: { group: { select: { modifiers: { select: { name: true } } } } } } } as const;

/** Private page (token-gated): never indexed (also listed in TENANT_DISALLOW). The canonical never carries the token. */
export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const [ctx, tc, { number }] = await Promise.all([getSiteContext(), requireTenant(), params]);
  const n = Number(number);
  const valid = Number.isInteger(n) && n > 0;
  return tenantPageMetadata(tc, ctx.lang, {
    title: valid ? `${t(ui.orderNumber, ctx.lang)} #${n}` : t(ui.orderNumber, ctx.lang),
    path: valid ? `/menu/order/${n}` : "/menu",
    noIndex: true,
  });
}

/**
 * /menu/order/[number]?t=<HMAC token>
 * The token comes from the checkout redirect or from `lookupFoodOrder` (order number + full phone). Without a valid
 * token the page shows only the lookup form — order numbers are sequential, so nothing else may be revealed.
 */
export default async function OrderStatusPage({ params, searchParams }: { params: Params; searchParams: Search }) {
  const [ctx, { number }, sp] = await Promise.all([getSiteContext(), params, searchParams]);
  requireModulePage(ctx, "restaurant");
  const n = Number(number);
  if (!Number.isInteger(n) || n <= 0) notFound();
  const lang = ctx.lang;
  const rc = toRestaurantCtx(ctx);
  const token = firstParam(sp.t);
  const verified = verifyOrderToken("food", ctx.tenant.id, n, token);
  // The order snapshot stores English names (kitchen tickets); the live menu item supplies the Urdu names when it still exists.
  const row = verified ? await db.foodOrder.findFirst({ where: { tenantId: ctx.tenant.id, number: n }, include: { items: { include: { menuItem: { select: LOCALIZED_MENU_ITEM } } } } }) : null;

  if (!row) {
    return (
      <div className="t-container py-12 sm:py-20">
        <OrderLookup ctx={rc} initialNumber={n} />
      </div>
    );
  }

  const order = toFoodOrderDto(row);
  const localized = new Map(
    row.items.map((i) => {
      const mi = i.menuItem;
      if (!mi || lang !== "ur") return [i.id, { name: i.name, modifiers: new Map<string, string>() }] as const;
      const modifiers = new Map<string, string>();
      for (const g of mi.modifierGroups)
        for (const m of g.group.modifiers) if (t(m.name as LocalizedString, "en")) modifiers.set(t(m.name as LocalizedString, "en"), t(m.name as LocalizedString, lang));
      return [i.id, { name: t(mi.name as LocalizedString, lang) || i.name, modifiers }] as const;
    }),
  );
  const wa = ctx.settings.contact.whatsapp || ctx.settings.contact.phone;
  // The order stores the English area name (kitchen board, admin, WhatsApp); the live zone supplies the shown name + its delivery time.
  const zone = order.area
    ? (await db.deliveryZone.findMany({ where: { tenantId: ctx.tenant.id }, select: { name: true, etaMins: true } })).find(
        (z) => t(z.name as LocalizedString, "en") === order.area,
      )
    : undefined;
  const area = order.area ? (zone ? t(zone.name as LocalizedString, lang) || order.area : order.area) : null;
  // estimatedMins = prep time + zone delivery time (restaurant/actions.ts); show the split only when it still adds up.
  const zoneEta = zone?.etaMins ?? 0;
  const etaParts = order.type === "DELIVERY" && order.estimatedMins && zoneEta > 0 && order.estimatedMins > zoneEta ? { prep: order.estimatedMins - zoneEta, delivery: zoneEta } : null;
  const money = (n: number) => formatPKR(n, { lang });

  return (
    <div className="t-container py-8 sm:py-12">
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="flex items-center gap-2 text-sm font-semibold text-emerald-700">
              <CheckCircle2 className="size-5" />
              {t(rs.orderReceived, lang)}
            </p>
            <h1 className="font-heading mt-1 text-3xl font-bold tracking-tight">
              {t(ui.orderNumber, lang)} <bdi dir="ltr">#{order.number}</bdi>
            </h1>
            <p className="mt-1 text-sm text-t-muted-fg">
              {orderTypeLabel(order.type, lang)}
              {area ? (
                <>
                  {" · "}
                  <bdi>{area}</bdi>
                </>
              ) : null}
              {order.tableNumber ? ` · ${t(rs.tableNumber, lang)} ${order.tableNumber}` : ""}
              {" · "}
              <bdi>{formatDate(order.createdAt, true, lang)}</bdi>
            </p>
            {order.scheduledFor ? (
              <p className="mt-1 text-sm font-medium">
                {t(rs.scheduledFor, lang)}: <bdi>{formatDate(order.scheduledFor, true, lang)}</bdi>
              </p>
            ) : null}
          </div>
          {wa ? (
            <a
              href={whatsappLink(wa, lang === "ur" ? `السلام علیکم، مجھے آرڈر #${order.number} کے بارے میں معلومات چاہئیں۔` : `Hi, I'm asking about order #${order.number}`)}
              target="_blank"
              rel="noreferrer"
              className="t-btn t-btn-outline text-sm"
            >
              <Phone className="size-4" />
              {t(rs.callUs, lang)}
            </a>
          ) : null}
        </div>

        <OrderTracker
          ctx={rc}
          number={order.number}
          token={token}
          type={order.type}
          initialStatus={order.status}
          initialTimeline={order.timeline}
          estimatedMins={order.estimatedMins}
          createdAt={order.createdAt}
          scheduledFor={order.scheduledFor}
          etaParts={etaParts}
        />

        <div className="t-card p-5">
          <h2 className="font-heading mb-3 text-lg font-bold">{t(rs.yourOrder, lang)}</h2>
          <ul className="divide-y divide-t-border text-sm">
            {order.items.map((i) => {
              const loc = localized.get(i.id);
              return (
                <li key={i.id} className="flex justify-between gap-3 py-2">
                  <span>
                    <span className="font-medium">
                      <bdi>{i.quantity} ×</bdi>{" "}
                    </span>
                    <bdi>{loc?.name ?? i.name}</bdi>
                    {i.sizeName ? (
                      <span className="text-t-muted-fg">
                        {" "}
                        (
                        <bdi>
                          <OrderSizeLabel name={i.sizeName} lang={lang} />
                        </bdi>
                        )
                      </span>
                    ) : null}
                    {i.modifiers.length ? (
                      <span className="block text-xs text-t-muted-fg">{i.modifiers.map((m) => loc?.modifiers.get(m.name) || m.name).join(lang === "ur" ? "، " : ", ")}</span>
                    ) : null}
                    {i.note ? <span className="block text-xs italic text-t-muted-fg">“{i.note}”</span> : null}
                  </span>
                  <span className="shrink-0 tabular-nums">{money(i.total)}</span>
                </li>
              );
            })}
          </ul>
          <dl className="mt-3 space-y-1 border-t border-t-border pt-3 text-sm">
            <div className="flex justify-between">
              <dt className="text-t-muted-fg">{t(ui.subtotal, lang)}</dt>
              <dd className="tabular-nums">{money(order.subtotal)}</dd>
            </div>
            {order.deliveryFee ? (
              <div className="flex justify-between">
                <dt className="text-t-muted-fg">{t(ui.deliveryFee, lang)}</dt>
                <dd className="tabular-nums">{money(order.deliveryFee)}</dd>
              </div>
            ) : null}
            {order.discount ? (
              <div className="flex justify-between">
                <dt className="text-t-muted-fg">{t(ui.discount, lang)}</dt>
                <dd className="tabular-nums">−{money(order.discount)}</dd>
              </div>
            ) : null}
            <div className="flex justify-between text-base font-bold">
              <dt>{t(ui.total, lang)}</dt>
              <dd className="tabular-nums">{money(order.total)}</dd>
            </div>
          </dl>
          <p className="mt-3 text-xs text-t-muted-fg">
            {/* pickup / dine-in: "Pay at the counter" (there is no delivery to pay on) */}
            {t(orderPayment(order.type).label, lang)} · <bdi>{order.customerName}</bdi> · <bdi dir="ltr">{formatPkPhone(order.customerPhone)}</bdi>
            {order.address ? (
              <>
                {" · "}
                <bdi>{order.address}</bdi>
              </>
            ) : null}
          </p>
        </div>

        <a href="/menu" className="t-btn t-btn-outline text-sm">
          {t(rs.browseMenu, lang)}
        </a>
      </div>
    </div>
  );
}
