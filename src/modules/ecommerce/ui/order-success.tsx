import type * as React from "react";
import Link from "next/link";
import { CheckCircle2, MessageCircle } from "lucide-react";
import { t, ui } from "@/lib/i18n";
import { cn, whatsappLink } from "@/lib/utils";
import { orderLabel } from "../pricing";
import type { OrderDTO, StoreCtx } from "../types";
import { OrderSummary } from "./order-summary";
import { sui } from "./strings";
import { PurchaseTracker } from "@/modules/marketing/ui/trackers";
import { purchaseOrderFromDto } from "@/modules/marketing/items";

/**
 * "Thank you" banner + full summary shown right after checkout. `payment` is the order page's PaymentPanel (status,
 * amounts, account details for a bank / wallet transfer); `methodLabel` the payment method in the page language.
 */
export function OrderSuccess({ order, ctx, payment, methodLabel, className }: { order: OrderDTO; ctx: StoreCtx; payment?: React.ReactNode; methodLabel?: string; className?: string }) {
  const lang = ctx.lang;
  const label = orderLabel(ctx.commerce.orderPrefix, order.number);
  const wa = ctx.contact.whatsapp || ctx.contact.phone;
  // analytics (marketing/E): purchase once per order per browser session, within 2 h of placing it (PurchaseTracker);
  // content ids = variant id ?? product id (the feed ids), English item names like the feeds
  const purchase = purchaseOrderFromDto({
    ...order,
    items: order.items.map((i) => ({ productId: i.productId, variantId: i.variantId, name: i.nameEn || i.name, variantName: i.variantName, unitPrice: i.unitPrice, quantity: i.quantity })),
  });
  return (
    <div className={cn("space-y-6", className)}>
      <PurchaseTracker order={purchase} />
      {/* translucent emerald over the theme card + theme text, so the banner reads on light and dark themes alike */}
      <div className="t-card border-emerald-500/40 bg-emerald-500/10 p-6 text-center text-t-fg">
        <CheckCircle2 className="mx-auto size-12 text-emerald-600" />
        {/* balance: no lone "ہے۔" on the last Urdu line; taller Nastaliq leading + gap so it never touches the subtitle */}
        <h2 className="font-heading mt-3 text-balance text-2xl font-bold rtl:leading-[1.7]">{t(sui.orderReceived, lang)}</h2>
        <p className="mt-2 text-sm text-t-muted-fg rtl:mt-3 rtl:leading-loose">{t(sui.orderReceivedSub, lang)}</p>
        <p className="mt-4 text-sm">{t(sui.yourOrderNumber, lang)}</p>
        <p className="font-heading whitespace-nowrap text-3xl font-bold tracking-wide rtl:tracking-normal">
          <bdi dir="ltr">{label}</bdi>
        </p>
        {/* gap-y-3: stacked at 390 (Urdu), the taller Nastaliq buttons almost touched with gap-2 (medical-02); side by side
            they keep the 8px gap */}
        <div className="mt-5 flex flex-wrap justify-center gap-x-2 gap-y-3">
          {/* add-to-cart's WhatsApp treatment: teal mixed with the theme text, AA on light and dark (white on #25D366 was ~2:1) */}
          {wa ? (
            <a href={whatsappLink(wa, `Assalam o Alaikum, I just placed order ${label} on ${ctx.tenantName}.`)} target="_blank" rel="noreferrer" className="t-btn border border-[#25D366] bg-[#25D366]/10 text-[color-mix(in_srgb,#128C7E_60%,var(--t-fg))] hover:bg-[#25D366]/20">
              <MessageCircle className="size-4" /> {t(ui.whatsapp, lang)}
            </a>
          ) : null}
          <Link href="/shop" className="t-btn t-btn-outline">
            {t(ui.continueShopping, lang)}
          </Link>
        </div>
      </div>
      <OrderSummary order={order} ctx={ctx} prefix={ctx.commerce.orderPrefix} showNumber={false} payment={payment} methodLabel={methodLabel} />
    </div>
  );
}
