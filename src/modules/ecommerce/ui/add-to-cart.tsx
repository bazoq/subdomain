"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Check, FileHeart, MessageCircle, Minus, Plus, ShoppingBag, Zap } from "lucide-react";
import { t, ui, type Lang } from "@/lib/i18n";
import { cn, formatPKR, whatsappLink } from "@/lib/utils";
import { availableStock, effectivePrice, maxQtyFor } from "../pricing";
import type { ProductDTO, StoreCtx, VariantDTO } from "../types";
import { useCart } from "./cart-provider";
import { PriceTag } from "./price-tag";
import { StockBadge } from "./stock-badge";
import { PaymentDelivery } from "./payment-delivery";
import type { PaymentPreviewConfig } from "./payment-preview";
import { fmt, optionLabel, sui } from "./strings";
import { RX_NOTE } from "./medical-ui";
import { trackEvent } from "@/modules/marketing/events";
import { productTrackItem } from "@/modules/marketing/items";

function optionNames(variants: VariantDTO[]): string[] {
  const names: string[] = [];
  for (const v of variants) for (const k of Object.keys(v.options)) if (!names.includes(k)) names.push(k);
  return names;
}

function valuesFor(variants: VariantDTO[], name: string): string[] {
  const vals: string[] = [];
  for (const v of variants) {
    const val = v.options[name];
    if (val && !vals.includes(val)) vals.push(val);
  }
  return vals;
}

/**
 * A variant value as shown under its option: the option name is dropped when the value repeats it ("Size 3" under
 * "Size" → "3", so the legend no longer reads "سائز: Size 3"), then known values are localized ("Black" → "سیاہ").
 */
function valueLabel(option: string, value: string, lang: Lang): string {
  const prefix = `${option.trim().toLowerCase()} `;
  const v = value.trim();
  const bare = v.toLowerCase().startsWith(prefix) && v.length > prefix.length ? v.slice(prefix.length).trim() : v;
  return optionLabel(bare, lang);
}

/**
 * Variant pickers (built from the variants' `options` JSON), quantity stepper, Add to cart,
 * Buy now (→ /checkout) and an optional WhatsApp order button. With `payment` (the store's payment options) a
 * "Payment & delivery" box follows the buttons: pay now / on delivery for the selected variant and quantity.
 * A sold-out product keeps its disabled buttons ("Sold out") and offers a WhatsApp question instead.
 */
export function AddToCart({ product, ctx, payment, className }: { product: ProductDTO; ctx: StoreCtx; payment?: PaymentPreviewConfig; className?: string }) {
  const lang = ctx.lang;
  const router = useRouter();
  const cart = useCart();
  const variants = product.variants;
  const names = React.useMemo(() => optionNames(variants), [variants]);

  const [selected, setSelected] = React.useState<Record<string, string>>(() => {
    const first = variants.find((v) => availableStock(product, v) > 0) ?? variants[0];
    return first ? { ...first.options } : {};
  });
  const [qty, setQty] = React.useState(1);
  const [added, setAdded] = React.useState(false);
  const timer = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  React.useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  const variant = React.useMemo(() => (names.length ? (variants.find((v) => names.every((n) => v.options[n] === selected[n])) ?? null) : null), [names, variants, selected]);
  const needsVariant = variants.length > 0;
  const price = effectivePrice(product, variant);
  const stock = needsVariant ? (variant ? availableStock(product, variant) : 0) : availableStock(product);
  const maxQty = maxQtyFor(product, variant);
  const canBuy = stock > 0 && (!needsVariant || !!variant);
  const safeQty = Math.min(qty, Math.max(1, maxQty));

  function isValueAvailable(name: string, value: string): boolean {
    return variants.some((v) => v.options[name] === value && names.every((n) => n === name || !selected[n] || v.options[n] === selected[n]) && availableStock(product, v) > 0);
  }

  function buildItem() {
    return {
      productId: product.id,
      variantId: variant?.id,
      slug: product.slug,
      name: t(product.name, lang),
      variantName: variant?.name,
      imageUrl: variant?.imageUrl || product.images[0],
      unitPrice: price,
      requiresPrescription: product.requiresPrescription,
      maxQty,
    };
  }

  /** analytics: add_to_cart (GA4 / Meta / TikTok, consent-aware; src/modules/marketing) */
  function trackAdd() {
    trackEvent({ name: "add_to_cart", items: [productTrackItem(product, { variant, quantity: safeQty, price })] });
  }

  function add() {
    if (!canBuy) return;
    cart.add(buildItem(), safeQty);
    trackAdd();
    setAdded(true);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setAdded(false), 2500);
  }

  function buyNow() {
    if (!canBuy) return;
    cart.add(buildItem(), safeQty);
    trackAdd();
    router.push("/checkout");
  }

  const waNumber = ctx.contact.whatsapp || ctx.contact.phone;
  const waText = `Assalam o Alaikum ${ctx.tenantName}, I want to order:\n${safeQty} × ${t(product.name, "en")}${variant ? ` (${variant.name})` : ""} — ${formatPKR(price * safeQty)}\nhttps://${ctx.host}/shop/${product.slug}`;

  return (
    <div className={cn("space-y-5", className)}>
      <div className="flex flex-wrap items-center gap-3">
        <PriceTag price={price} comparePrice={price === product.price ? product.comparePrice : null} size="lg" lang={lang} />
        <StockBadge product={product} variant={needsVariant ? variant : undefined} ctx={ctx} lowThreshold={ctx.commerce.lowStockThreshold} />
      </div>

      {names.map((name) => (
        <fieldset key={name}>
          <legend className="mb-2 text-sm font-medium">
            {optionLabel(name, lang)}: <span className="text-t-muted-fg">{selected[name] ? <bdi>{valueLabel(name, selected[name], lang)}</bdi> : fmt(t(sui.selectOption, lang), { name: optionLabel(name, lang) })}</span>
          </legend>
          <div className="flex flex-wrap gap-2">
            {valuesFor(variants, name).map((value) => {
              const active = selected[name] === value;
              const avail = isValueAvailable(name, value);
              return (
                <button
                  key={value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSelected((s) => ({ ...s, [name]: value }))}
                  className={cn(
                    "min-w-11 rounded-[var(--t-radius)] border px-3 py-2 text-sm font-medium transition",
                    active ? "border-t-primary bg-t-primary text-t-primary-fg" : "border-t-border bg-t-card hover:border-t-primary",
                    !avail && "opacity-50 line-through",
                  )}
                >
                  <bdi>{valueLabel(name, value, lang)}</bdi>
                </button>
              );
            })}
          </div>
        </fieldset>
      ))}
      {needsVariant && !variant ? <p className="text-sm text-red-600">{t(sui.unavailableCombo, lang)}</p> : null}

      {product.requiresPrescription ? (
        // the store's secondary (the Rx badge colour), not a fixed sky box
        <div className={cn("flex items-start gap-2 rounded-[var(--t-radius)] p-3 text-sm", RX_NOTE)}>
          <FileHeart className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <span>{t(sui.prescriptionNote, lang)}</span>
        </div>
      ) : null}

      {/* wraps instead of overflowing: in a narrow PDP column (Urdu at 1024–1100px) "Buy now" moves to its own line */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="inline-flex h-12 shrink-0 items-center rounded-[var(--t-radius)] border border-t-border bg-t-card" role="group" aria-label={t(ui.quantity, lang)}>
          <button type="button" onClick={() => setQty((q) => Math.max(1, q - 1))} disabled={safeQty <= 1} className="flex h-full w-11 items-center justify-center disabled:opacity-40" aria-label={t(sui.decreaseQty, lang)}>
            <Minus className="size-4" />
          </button>
          <input
            type="number"
            inputMode="numeric"
            min={1}
            max={maxQty}
            value={safeQty}
            onChange={(e) => setQty(Math.max(1, Math.min(maxQty, Number(e.target.value) || 1)))}
            aria-label={t(ui.quantity, lang)}
            className="h-full w-12 border-x border-t-border bg-transparent text-center text-sm font-semibold outline-none"
          />
          <button type="button" onClick={() => setQty((q) => Math.min(maxQty, q + 1))} disabled={safeQty >= maxQty} className="flex h-full w-11 items-center justify-center disabled:opacity-40" aria-label={t(sui.increaseQty, lang)}>
            <Plus className="size-4" />
          </button>
        </div>
        <button type="button" onClick={add} disabled={!canBuy} className="t-btn t-btn-primary h-12 min-w-40 flex-1 whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-50">
          {added ? <Check className="size-5" /> : <ShoppingBag className="size-5" />}
          {added ? t(sui.added, lang) : canBuy ? t(ui.addToCart, lang) : t(sui.soldOut, lang)}
        </button>
        {/* outline in the text colour: the theme accent is often a pale or off-brand tone next to the primary button */}
        <button type="button" onClick={buyNow} disabled={!canBuy} className="t-btn t-btn-outline h-12 min-w-40 flex-1 whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-50">
          <Zap className="size-5" />
          {t(ui.buyNow, lang)}
        </button>
      </div>
      {added ? (
        <p className="text-sm">
          <Link href="/cart" className="inline-flex items-center gap-1 font-medium text-t-primary underline underline-offset-4">
            {t(sui.viewCart, lang)}
            <ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />
          </Link>
        </p>
      ) : null}

      {payment && (canBuy || product.madeToOrder) ? (
        <PaymentDelivery
          rules={{ codAllowed: product.codAllowed, madeToOrder: product.madeToOrder, leadTimeDays: product.leadTimeDays, advanceType: product.advanceType, advanceValue: product.advanceValue }}
          unitPrice={price}
          qty={safeQty}
          config={payment}
          lang={lang}
        />
      ) : null}

      {/* sold out: ask on WhatsApp when it is back (the order button below only shows for WhatsApp-order stores) */}
      {!canBuy && !needsVariant && waNumber && !ctx.commerce.whatsappOrders ? (
        <a href={whatsappLink(waNumber, `Assalam o Alaikum ${ctx.tenantName}, is this back in stock?\n${t(product.name, "en")}\nhttps://${ctx.host}/shop/${product.slug}`)} target="_blank" rel="noreferrer" className="t-btn t-btn-outline w-full">
          <MessageCircle className="size-5" />
          {t(sui.soldOutAsk, lang)}
        </a>
      ) : null}

      {/* label = WhatsApp teal mixed with the theme text colour: deep teal on light pages, light teal on dark ones
          (plain #128C7E on the 10% green tint was 3.6-4.3:1 on both) */}
      {ctx.commerce.whatsappOrders && waNumber ? (
        <a href={whatsappLink(waNumber, waText)} target="_blank" rel="noreferrer" className="t-btn w-full border border-[#25D366] bg-[#25D366]/10 text-[color-mix(in_srgb,#128C7E_60%,var(--t-fg))] hover:bg-[#25D366]/20">
          <MessageCircle className="size-5" />
          {t(sui.orderOnWhatsApp, lang)}
        </a>
      ) : null}
    </div>
  );
}
