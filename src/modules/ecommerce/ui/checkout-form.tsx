"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Banknote, CheckCircle2, CreditCard, Hammer, Landmark, ShoppingBag, Smartphone, Tag, Wallet, X, Zap, type LucideIcon } from "lucide-react";
import { FileField } from "@/components/admin/uploader";
import { localizedValidityProps } from "@/lib/form-validity";
import { t, ui } from "@/lib/i18n";
import { cn, formatPKR } from "@/lib/utils";
import { LegalConsentNote } from "@/modules/legal/ui/consent-note";
import { PaymentInfoTracker } from "@/modules/marketing/ui/trackers";
import { getCheckoutPrefill } from "@/server/customer-auth/actions";
import { ACCOUNT_HINT_COOKIE, ACCOUNT_PATHS } from "@/server/customer-auth/constants";
import { aui } from "@/modules/accounts/strings";
import type { PolicySlug } from "@/modules/legal/meta";
import type { CheckoutPaymentConfig } from "@/server/payments/settings";
import { PAYMENT_METHOD_META, isManualMethod, type PaymentIcon } from "@/server/payments/types";
import { Money } from "./price-tag";
import { getCartRules, placeOrder, validateCoupon } from "../actions";
import { DEFAULT_PAYMENT_RULES, deliveryEstimate, paymentSplit, quoteOrder, type OrderQuote, type ProductPaymentRules } from "../quote";
import { PK_CITIES, cartKey, isPriceChanged, type ShippingZoneDTO, type StoreCtx } from "../types";
import { useCart } from "./cart-provider";
import { cityLabel, etaDaysLabel, fmt, sui, variantLabel } from "./strings";
import { pui } from "./payment-strings";

type AppliedCoupon = { code: string; type: string; value: number };
type CartRules = Record<string, ProductPaymentRules & { unitPrices: Record<string, number> }>;
const OTHER = "__other";
/**
 * Status text mixed with the theme foreground: deep red / green on light cards, light red / green on dark cards
 * (plain red-600 / emerald-700 was about 4:1 or worse on dark themes).
 */
const ERR_TEXT = "text-[color-mix(in_srgb,#dc2626_65%,var(--t-fg))]";
const OK_TEXT = "text-[color-mix(in_srgb,#047857_70%,var(--t-fg))]";
const WARN_TEXT = "text-[color-mix(in_srgb,#b45309_70%,var(--t-fg))]";

const ICONS: Record<PaymentIcon, LucideIcon> = { banknote: Banknote, landmark: Landmark, smartphone: Smartphone, zap: Zap, wallet: Wallet, "credit-card": CreditCard };

/** Random per-checkout key so a double tap / retried request never creates a second order. */
/** The JS-readable "signed in" hint (C3; grants nothing). null while rendering on the server. */
const noSubscribe = () => () => undefined;
function hasAccountHint(): boolean {
  return document.cookie.split(";").some((c) => c.trim() === `${ACCOUNT_HINT_COOKIE}=1`);
}

function newIdempotencyKey(): string {
  try {
    return crypto.randomUUID().replace(/-/g, "");
  } catch {
    return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 12)}${Math.random().toString(36).slice(2, 12)}`.slice(0, 32).padEnd(16, "0");
  }
}

/**
 * Checkout: delivery details, city (shipping-zone cities + the common Pakistani cities, or "Other city" → the store's
 * catch-all zone), coupon, gift message, age confirmation, prescription upload and the payment method.
 *
 * The amounts are a live estimate from the same quote engine the server uses (`quoteOrder`), fed with the products'
 * current prices and payment rules (`getCartRules`), so "Pay now / On delivery" match what the order will ask for.
 * The submission carries the shown total and up-front amount; when the server's numbers differ (prices changed in the
 * meantime) nothing is placed and the form shows the new amounts instead.
 */
export function CheckoutForm({
  ctx,
  zones,
  showGiftMessage = false,
  payments,
  policies,
  className,
}: {
  ctx: StoreCtx;
  zones: ShippingZoneDTO[];
  showGiftMessage?: boolean;
  /** enabled payment methods and COD rules (server: getCheckoutPaymentConfig); without it the form offers COD only */
  payments?: CheckoutPaymentConfig;
  /** published policies for the consent line (server: enabledPolicies) */
  policies?: readonly PolicySlug[];
  className?: string;
}) {
  const lang = ctx.lang;
  const router = useRouter();
  const cart = useCart();
  const commerce = ctx.commerce;
  const pay: CheckoutPaymentConfig = payments ?? { codEnabled: commerce.codEnabled, codMaxTotal: null, shippingInAdvance: false, codNote: null, prepayMethods: [], online: [] };
  const paused = !pay.codEnabled && pay.prepayMethods.length === 0;

  // city choices: the cities the store's zones name, then the common Pakistani cities ("Other city" types any city;
  // it is priced by the catch-all zone, a zone without cities, or the default fee)
  const zoneCities = React.useMemo(() => {
    const seen = new Set<string>();
    const out: string[] = [];
    for (const z of zones) for (const c of z.cities) {
      const k = c.trim().toLowerCase();
      if (k && !seen.has(k)) {
        seen.add(k);
        out.push(c.trim());
      }
    }
    return out;
  }, [zones]);
  const cityOptions = React.useMemo(() => {
    const seen = new Set(zoneCities.map((c) => c.toLowerCase()));
    const rest = PK_CITIES.filter((c) => !seen.has(c.toLowerCase()));
    return [...zoneCities, ...rest];
  }, [zoneCities]);

  const [form, setForm] = React.useState({ name: "", phone: "", email: "", address: "", citySel: "", cityOther: "", notes: "", giftMessage: "" });
  const [ageConfirmed, setAgeConfirmed] = React.useState(false);
  const [rx, setRx] = React.useState<{ id: string; fileName: string }>({ id: "", fileName: "" });
  const [couponInput, setCouponInput] = React.useState("");
  const [coupon, setCoupon] = React.useState<AppliedCoupon | null>(null);
  const [couponMsg, setCouponMsg] = React.useState<{ ok: boolean; text: string } | null>(null);
  const [couponBusy, setCouponBusy] = React.useState(false);
  const [method, setMethod] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [message, setMessage] = React.useState<string | null>(null);
  const [notice, setNotice] = React.useState<string | null>(null);
  // one key per mounted checkout; survives re-renders and failed attempts so a retry can never double-order
  const [idempotencyKey] = React.useState(newIdempotencyKey);
  // signed-in customer (C3): name for the "Signed in as" line; null = guest (or not known yet)
  const hinted = React.useSyncExternalStore(noSubscribe, hasAccountHint, () => null);
  const [account, setAccount] = React.useState<{ name: string } | null>(null);
  const [accountChecked, setAccountChecked] = React.useState(false);
  const formRef = React.useRef<HTMLFormElement>(null);
  const bannerRef = React.useRef<HTMLDivElement>(null);
  const noticeRef = React.useRef<HTMLDivElement>(null);
  // bumped after every failed submit: once the errors are rendered, focus goes to the first flagged field (in page
  // order; the prescription button is marked `data-invalid` by FileField), else to the error banner. focus() also
  // scrolls it into view, below the sticky header (scroll-padding-top).
  const [failedSubmits, setFailedSubmits] = React.useState(0);
  React.useEffect(() => {
    if (!failedSubmits) return;
    const field = formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"], [data-invalid]');
    (field ?? bannerRef.current ?? noticeRef.current)?.focus();
  }, [failedSubmits]);

  /* ---- current prices + payment rules of the cart's products ---- */
  const productIds = React.useMemo(() => Array.from(new Set(cart.items.map((i) => i.productId))).sort().join(","), [cart.items]);
  const [rules, setRules] = React.useState<{ ids: string; data: CartRules | null } | null>(null);
  const [rulesTick, setRulesTick] = React.useState(0);
  React.useEffect(() => {
    if (!cart.hydrated || !productIds) return;
    let alive = true;
    getCartRules(productIds.split(","))
      .then((res) => {
        if (!alive) return;
        const data = res.ok && res.data ? res.data : null;
        setRules({ ids: productIds, data });
        if (!data) return;
        // the cart keeps a price snapshot from when the item was added: bring it up to date before the visitor commits
        let changed = false;
        for (const i of cart.items) {
          const price = data[i.productId]?.unitPrices[i.variantId ?? ""];
          if (price != null && price !== i.unitPrice) {
            changed = true;
            cart.add({ ...i, unitPrice: price }, 0);
          }
        }
        if (changed) setNotice(t(pui.pricesUpdated, lang));
      })
      .catch(() => alive && setRules({ ids: productIds, data: null }));
    return () => {
      alive = false;
    };
    // cart.items is read for the one-off repricing only; a new fetch is needed when the set of products changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cart.hydrated, productIds, rulesTick, lang]);

  /* ---- signed-in customer (C3): fill the still-empty fields from the account ----
   * This page is ISR-cached and reads no cookies on the server. The account is looked up from here, and only when the
   * hint cookie says this browser signed in, so guests cost no extra request. Typed values are never overwritten. */
  React.useEffect(() => {
    if (!hinted) return;
    let alive = true;
    getCheckoutPrefill()
      .then((p) => {
        if (!alive) return;
        setAccountChecked(true);
        if (!p.signedIn) {
          // the session ended (expired, signed out elsewhere): drop the stale hint
          document.cookie = `${ACCOUNT_HINT_COOKIE}=; Max-Age=0; path=/; SameSite=Lax`;
          return;
        }
        setAccount({ name: p.name });
        const city = p.city.trim();
        const known = cityOptions.find((c) => c.toLowerCase() === city.toLowerCase());
        setForm((f) => ({
          ...f,
          name: f.name || p.name,
          phone: f.phone || p.phone,
          email: f.email || p.email,
          address: f.address || p.address,
          ...(f.citySel || !city ? {} : known ? { citySel: known } : { citySel: OTHER, cityOther: city }),
        }));
      })
      .catch(() => alive && setAccountChecked(true));
    return () => {
      alive = false;
    };
    // cityOptions only matters for the one-off prefill
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hinted]);
  // guests (no hint, or a hint whose session is gone) get the sign-in link
  const showSignIn = hinted === false || (accountChecked && !account);
  // unknown rules (request failed / rate-limited) fall back to the defaults: the server re-checks everything anyway
  const rulesLoading = !!productIds && rules?.ids !== productIds;
  const ruleOf = (productId: string): ProductPaymentRules => rules?.data?.[productId] ?? DEFAULT_PAYMENT_RULES;
  // lines whose product the price refresh left out (deactivated, or its category paused): placeOrder would refuse them,
  // so they are flagged here and must be removed before the order can be placed
  const goneKeys = React.useMemo(() => {
    const data = rules && rules.ids === productIds ? rules.data : null;
    return new Set(data ? cart.items.filter((i) => !data[i.productId]).map(cartKey) : []);
  }, [rules, productIds, cart.items]);

  /**
   * Drop a field's server error as soon as the visitor edits that field (the city select / "other city" input share "city").
   * Once the last highlighted field is fixed, the "Please fix the highlighted fields." banner goes too.
   */
  const clearError = (key: string) => {
    if (!errors[key]) return;
    const next = { ...errors };
    delete next[key];
    setErrors(next);
    if (Object.keys(next).length === 0) setMessage(null);
  };
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setForm((f) => ({ ...f, [k]: e.target.value }));
    clearError(k === "citySel" || k === "cityOther" ? "city" : k);
  };

  const city = form.citySel === OTHER ? form.cityOther : form.citySel;
  const hasCity = city.trim().length > 0;
  const subtotal = cart.subtotal;
  const belowMin = commerce.minOrder > 0 && subtotal < commerce.minOrder;
  const needsRx = cart.requiresPrescription;

  // the server always prices shipping for the chosen city, so until there is one the estimate leaves the fee out
  // (the Shipping row says "Select city"; a free-shipping threshold still reads "Free")
  const quote: OrderQuote | null = React.useMemo(() => {
    if (!cart.items.length) return null;
    try {
      return quoteOrder({
        lines: cart.items.map((i) => ({ unitPrice: i.unitPrice, qty: i.qty, rules: rules?.data?.[i.productId] ?? DEFAULT_PAYMENT_RULES })),
        coupon,
        zones: hasCity ? zones : [],
        city,
        commerce: hasCity ? commerce : { ...commerce, defaultShippingFee: 0 },
        payments: pay,
      });
    } catch {
      return null;
    }
    // pay is rebuilt every render from props that do not change while the page is open
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cart.items, rules, coupon, hasCity, zones, city, commerce, payments]);

  const allowed = quote?.allowedMethods ?? [];
  const selected = allowed.includes(method as (typeof allowed)[number]) ? method : (allowed[0] ?? "");
  const split = quote && selected ? paymentSplit(quote, selected) : null;
  const total = quote?.total ?? subtotal;
  const blocked = !!quote?.blocked && !paused;
  const est = quote ? deliveryEstimate(quote.leadTimeDays, hasCity ? quote.etaDays : null) : null;

  function methodMeta(key: string) {
    if (key === "COD" || isManualMethod(key)) {
      const m = PAYMENT_METHOD_META[key];
      return { label: t(m.label, lang), description: t(m.description, lang), Icon: ICONS[m.icon] };
    }
    const o = pay.online.find((x) => x.key === key);
    return { label: o ? t(o.label, lang) : key, description: o ? t(o.description, lang) : "", Icon: ICONS[o?.icon ?? "credit-card"] };
  }

  /** Why cash on delivery is not offered for this cart (null when it is, or when the store does not offer COD at all). */
  function codReason(q: OrderQuote): string | null {
    if (!q.codBlockedReason || q.codBlockedReason === "disabled") return null;
    if (q.codBlockedReason === "max_total") return fmt(t(pui.codUnavailableMax, lang), { amount: formatPKR(pay.codMaxTotal ?? 0, { lang }) });
    const blockedItems = q.codBlockedLines.map((i) => cart.items[i]).filter(Boolean);
    if (blockedItems.length && blockedItems.every((i) => ruleOf(i.productId).madeToOrder)) return t(pui.codUnavailableMto, lang);
    const sep = lang === "ur" ? "، " : ", ";
    return fmt(t(pui.codUnavailableItems, lang), { names: Array.from(new Set(blockedItems.map((i) => i.name))).join(sep) });
  }

  async function applyCoupon() {
    const code = couponInput.trim();
    if (!code) return;
    setCouponBusy(true);
    const res = await validateCoupon(code, subtotal).catch(() => null);
    setCouponBusy(false);
    if (res?.ok && res.data) {
      setCoupon({ code: res.data.code, type: res.data.type, value: res.data.value });
      setCouponMsg({ ok: true, text: res.message ?? t(sui.couponApplied, lang) });
    } else {
      setCoupon(null);
      setCouponMsg({ ok: false, text: res && !res.ok ? res.message : t(ui.somethingWrong, lang) });
    }
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (submitting) return;
    setErrors({});
    setMessage(null);
    setNotice(null);
    const honeypot = (e.currentTarget.elements.namedItem("website") as HTMLInputElement | null)?.value ?? "";
    setSubmitting(true);
    const res = await placeOrder({
      items: cart.items.map((i) => ({ productId: i.productId, variantId: i.variantId ?? null, qty: i.qty })),
      name: form.name,
      phone: form.phone,
      email: form.email,
      address: form.address,
      city,
      notes: form.notes,
      couponCode: coupon?.code ?? "",
      giftMessage: showGiftMessage ? form.giftMessage : "",
      ageConfirmed,
      prescriptionMediaId: rx.id,
      paymentMethod: selected,
      // placing the order under the consent line (LegalConsentNote) is the agreement; the server stores when + version
      consent: true,
      expectedTotal: quote && hasCity ? quote.total : undefined,
      expectedPayNow: split && hasCity ? split.payNow : undefined,
      idempotencyKey,
      website: honeypot,
    }).catch(() => null);
    if (res && res.ok && res.data) {
      if (isPriceChanged(res.data)) {
        // nothing was placed: show the server's prices and amounts, the visitor confirms again
        const fresh = res.data;
        for (const l of fresh.lines) {
          const item = cart.items.find((i) => i.productId === l.productId && (i.variantId ?? null) === (l.variantId ?? null));
          if (item && item.unitPrice !== l.unitPrice) cart.add({ ...item, unitPrice: l.unitPrice }, 0);
        }
        setRulesTick((n) => n + 1);
        setSubmitting(false);
        setNotice(fmt(t(pui.pricesChangedTotal, lang), { amount: formatPKR(fresh.total, { lang }) }));
        setFailedSubmits((n) => n + 1);
        return;
      }
      const placed = res.data;
      cart.clear();
      if (placed.redirectUrl) {
        // online payment: the gateway's page, then back to the order page
        window.location.assign(placed.redirectUrl);
        return;
      }
      // number 0 = the submission was treated as a bot; nothing to show, go back to the shop
      if (placed.number > 0 && placed.token) router.push(`/order/${placed.number}?t=${encodeURIComponent(placed.token)}&new=1`);
      else router.push("/shop");
      return; // keep the button disabled while the redirect happens
    }
    setSubmitting(false);
    if (!res) {
      // network / server hiccup: same idempotency key on retry returns the original order if it did go through
      setMessage(t(ui.somethingWrong, lang));
      setFailedSubmits((n) => n + 1);
      return;
    }
    if (!res.ok) {
      setErrors(res.fieldErrors ?? {});
      setMessage(res.message);
      if (res.fieldErrors?.couponCode) setCoupon(null);
      if (res.fieldErrors?.paymentMethod) setRulesTick((n) => n + 1);
      setFailedSubmits((n) => n + 1);
    }
  }

  if (!cart.hydrated) {
    return (
      <div className={cn("py-16 text-center text-t-muted-fg", className)} aria-busy="true">
        {t(ui.loading, lang)}
      </div>
    );
  }
  if (cart.items.length === 0) {
    return (
      <div className={cn("t-card mx-auto max-w-md px-6 py-14 text-center", className)}>
        <ShoppingBag className="mx-auto mb-3 size-10 text-t-muted-fg" />
        <h2 className="font-heading text-xl font-semibold">{t(ui.emptyCart, lang)}</h2>
        <Link href="/shop" className="t-btn t-btn-primary mt-6">
          {t(ui.continueShopping, lang)}
        </Link>
      </div>
    );
  }

  // Each server field error is shown under its field (id "co-<key>-err") and linked to the control: aria-invalid +
  // aria-describedby, so a screen reader reads the message when the field is focused.
  const errId = (k: string) => `co-${k}-err`;
  const err = (k: string, text?: string) => (errors[k] ? <p id={errId(k)} className={cn("mt-1 text-xs", ERR_TEXT)}>{text ?? errors[k]}</p> : null);
  const invalid = (k: string, on = true) => (on && errors[k] ? { "aria-invalid": true as const, "aria-describedby": errId(k) } : {});
  // the city is typed ("Other city"): the schema's "Please select your city" would point at the wrong control
  const typedCity = form.citySel === OTHER;
  const cityErr = () => err("city", typedCity && form.cityOther.trim().length < 2 ? t(sui.enterCityError, lang) : undefined);
  const label = "mb-1 block text-sm font-medium";
  const reason = quote ? codReason(quote) : null;
  const showSplit = !!split && split.payNow > 0;

  return (
    <form ref={formRef} onSubmit={onSubmit} className={cn("grid gap-8 lg:grid-cols-5", className)} noValidate {...localizedValidityProps(lang)}>
      <div className="space-y-6 lg:col-span-3">
        {message ? (
          <div ref={bannerRef} tabIndex={-1} role="alert" className={cn("rounded-[var(--t-radius)] border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm font-medium", ERR_TEXT)}>
            {message}
          </div>
        ) : null}
        {notice ? (
          <div ref={noticeRef} tabIndex={-1} role="status" className={cn("rounded-[var(--t-radius)] border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm font-medium", WARN_TEXT)}>
            {notice}
          </div>
        ) : null}
        {paused ? (
          <div role="alert" className="rounded-[var(--t-radius)] border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
            {t(sui.orderingPaused, lang)}
          </div>
        ) : null}

        <section className="t-card p-5 sm:p-6">
          <h2 className="font-heading text-lg font-semibold">{t(sui.deliveryDetails, lang)}</h2>
          {account ? (
            <p role="status" className="mt-2 rounded-[var(--t-radius)] bg-t-muted px-3 py-2 text-sm">
              {fmt(t(aui.signedInAs, lang), { name: account.name })}
            </p>
          ) : showSignIn ? (
            <p className="mt-2 text-sm text-t-muted-fg">
              <Link href={`${ACCOUNT_PATHS.login}?next=${encodeURIComponent("/checkout")}`} className="inline-flex min-h-6 items-center underline underline-offset-4 hover:text-t-fg">
                {t(aui.checkoutSignIn, lang)}
              </Link>
            </p>
          ) : null}
          <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="co-name" className={label}>
                {t(ui.name, lang)} *
              </label>
              <input id="co-name" required autoComplete="name" value={form.name} onChange={set("name")} className="t-input" {...invalid("name")} />
              {err("name")}
            </div>
            <div>
              <label htmlFor="co-phone" className={label}>
                {t(ui.phone, lang)} *
              </label>
              <input id="co-phone" required type="tel" inputMode="tel" autoComplete="tel" placeholder="03XX-XXXXXXX" value={form.phone} onChange={set("phone")} className="t-input" {...invalid("phone")} />
              {err("phone")}
            </div>
          </div>
          <div className="mt-4">
            <label htmlFor="co-email" className={label}>
              {t(ui.email, lang)}
            </label>
            <input id="co-email" type="email" autoComplete="email" value={form.email} onChange={set("email")} className="t-input" {...invalid("email")} />
            {err("email")}
          </div>
          <div className="mt-4">
            <label htmlFor="co-address" className={label}>
              {t(ui.address, lang)} *
            </label>
            {/* dir="auto" on the free-text fields: a Latin address / note on an Urdu page keeps its own direction and punctuation */}
            <textarea id="co-address" dir="auto" required rows={3} autoComplete="street-address" placeholder={t(sui.addressPlaceholder, lang)} value={form.address} onChange={set("address")} className="t-input" {...invalid("address")} />
            {err("address")}
          </div>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="co-city" className={label}>
                {t(ui.city, lang)} *
              </label>
              <select id="co-city" required autoComplete="address-level2" value={form.citySel} onChange={set("citySel")} className="t-input" {...invalid("city", !typedCity)}>
                <option value="" disabled>
                  {t(sui.selectCity, lang)}
                </option>
                {cityOptions.map((c) => (
                  <option key={c} value={c}>
                    {cityLabel(c, lang)}
                  </option>
                ))}
                <option value={OTHER}>{t(sui.otherCity, lang)}</option>
              </select>
              {typedCity ? null : cityErr()}
            </div>
            {typedCity ? (
              <div>
                <label htmlFor="co-city-other" className={label}>
                  {t(sui.enterCity, lang)} *
                </label>
                <input id="co-city-other" required autoComplete="address-level2" value={form.cityOther} onChange={set("cityOther")} className="t-input" {...invalid("city")} />
                {cityErr()}
              </div>
            ) : null}
          </div>
          <div className="mt-4">
            <label htmlFor="co-notes" className={label}>
              {t(ui.notes, lang)}
            </label>
            <textarea id="co-notes" dir="auto" rows={2} value={form.notes} onChange={set("notes")} className="t-input" {...invalid("notes")} />
            {err("notes")}
          </div>
          {showGiftMessage ? (
            <div className="mt-4">
              <label htmlFor="co-gift" className={label}>
                {t(sui.giftMessage, lang)}
              </label>
              <textarea id="co-gift" dir="auto" rows={2} maxLength={300} value={form.giftMessage} onChange={set("giftMessage")} className="t-input" aria-describedby={errors.giftMessage ? `co-gift-help ${errId("giftMessage")}` : "co-gift-help"} aria-invalid={errors.giftMessage ? true : undefined} />
              <p id="co-gift-help" className="mt-1 text-xs text-t-muted-fg">{t(sui.giftMessageHelp, lang)}</p>
              {err("giftMessage")}
            </div>
          ) : null}
        </section>

        {paused ? null : (
          <section className="t-card p-5 sm:p-6">
            <fieldset aria-describedby={errors.paymentMethod ? `co-pay-help ${errId("paymentMethod")}` : "co-pay-help"} aria-busy={rulesLoading || undefined}>
              <legend className="font-heading text-lg font-semibold">{t(pui.paymentMethod, lang)}</legend>
              {/* analytics (marketing/E): add_payment_info once the delivery step is done (city chosen), then once per other method picked */}
              <PaymentInfoTracker method={!rulesLoading && hasCity ? selected || null : null} coupon={coupon?.code ?? null} />
              <p id="co-pay-help" className="mt-1 text-sm text-t-muted-fg">
                {rulesLoading ? t(pui.loadingMethods, lang) : t(pui.choosePayment, lang)}
              </p>
              {/* the cards wait for the products' payment rules: an advance item must never flash "Cash on delivery" first */}
              {allowed.length && !rulesLoading ? (
                <div className="mt-4 grid gap-3">
                  {allowed.map((key) => {
                    const meta = methodMeta(key);
                    const checked = key === selected;
                    const id = `co-pm-${key.replace(/[^A-Za-z0-9_-]/g, "-")}`;
                    return (
                      <label
                        key={key}
                        htmlFor={id}
                        className={cn(
                          "flex cursor-pointer items-start gap-3 rounded-[var(--t-radius)] border p-3 transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-t-primary",
                          checked ? "border-t-primary bg-t-muted" : "border-t-border hover:bg-t-muted",
                        )}
                      >
                        <input
                          id={id}
                          type="radio"
                          name="paymentMethod"
                          value={key}
                          checked={checked}
                          onChange={() => {
                            setMethod(key);
                            clearError("paymentMethod");
                          }}
                          className="mt-1 size-4 shrink-0"
                          aria-describedby={`${id}-desc`}
                          {...invalid("paymentMethod")}
                        />
                        <meta.Icon className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
                        <span className="min-w-0">
                          <span className="block font-medium">{meta.label}</span>
                          <span id={`${id}-desc`} className="block text-xs text-t-muted-fg">
                            {meta.description}
                            {key === "COD" && pay.codNote ? <span className="mt-0.5 block">{t(pay.codNote, lang)}</span> : null}
                          </span>
                        </span>
                      </label>
                    );
                  })}
                </div>
              ) : null}
              {err("paymentMethod")}

              <div className="mt-4 space-y-2 text-sm" aria-live="polite">
                {showSplit && split && !rulesLoading ? (
                  <p className="rounded-[var(--t-radius)] bg-t-muted px-3 py-2 font-semibold">
                    {split.onDelivery > 0 ? (
                      <>
                        {fmt(t(pui.payNowAdvance, lang), { amount: formatPKR(split.payNow, { lang }) })} · {fmt(t(pui.onDelivery, lang), { amount: formatPKR(split.onDelivery, { lang }) })}
                      </>
                    ) : (
                      fmt(t(pui.payNowFull, lang), { amount: formatPKR(split.payNow, { lang }) })
                    )}
                  </p>
                ) : null}
                {reason ? <p className={WARN_TEXT}>{reason}</p> : null}
                {quote && !blocked && quote.codAllowed && quote.advanceDue > 0 ? (
                  <p className="text-t-muted-fg">{pay.shippingInAdvance && quote.advanceDue === quote.shipping ? t(pui.shippingAdvanceNote, lang) : t(pui.advanceNote, lang)}</p>
                ) : null}
                {quote && !blocked && !quote.codAllowed && reason ? <p className="text-t-muted-fg">{t(pui.fullPrepayNote, lang)}</p> : null}
                {blocked ? (
                  <p role="alert" className={cn("rounded-[var(--t-radius)] border border-amber-500/40 bg-amber-500/10 px-3 py-2 font-medium", WARN_TEXT)}>
                    {t(pui.noMethod, lang)}
                  </p>
                ) : null}
              </div>
            </fieldset>
          </section>
        )}

        {needsRx ? (
          <section className="t-card p-5 sm:p-6">
            <h2 className="font-heading text-lg font-semibold">{t(sui.prescriptionUpload, lang)} *</h2>
            <p className="mt-1 text-sm text-t-muted-fg">{t(sui.prescriptionHelp, lang)}</p>
            <div className="mt-3">
              <FileField
                value={rx.id}
                onChange={(id, fileName) => {
                  setRx({ id, fileName });
                  clearError("prescriptionMediaId");
                }}
                folder="prescriptions"
                accept=".pdf,.jpg,.jpeg,.png"
                label={t(sui.rxFile, lang)}
                lang={lang}
                invalid={Boolean(errors.prescriptionMediaId)}
                describedBy={errors.prescriptionMediaId ? errId("prescriptionMediaId") : undefined}
              />
              {rx.id ? (
                <p className={cn("mt-2 inline-flex items-center gap-1 text-xs", OK_TEXT)}>
                  <CheckCircle2 className="size-4" /> {rx.fileName}
                </p>
              ) : null}
              {err("prescriptionMediaId")}
            </div>
          </section>
        ) : null}

        {commerce.ageConfirmation ? (
          <section className="t-card p-5 sm:p-6">
            <label className="flex items-start gap-3 text-sm">
              <input
                id="co-age"
                type="checkbox"
                checked={ageConfirmed}
                onChange={(e) => {
                  setAgeConfirmed(e.target.checked);
                  clearError("ageConfirmed");
                }}
                className="mt-0.5 size-4"
                required
                {...invalid("ageConfirmed")}
              />
              <span>{t(sui.ageConfirm, lang)} *</span>
            </label>
            {err("ageConfirmed")}
          </section>
        ) : null}
      </div>

      <aside className="lg:col-span-2">
        <div className="t-card p-5 lg:sticky lg:top-24">
          <h2 className="font-heading text-lg font-semibold">{t(sui.orderSummary, lang)}</h2>
          <ul className="mt-4 divide-y divide-t-border text-sm">
            {cart.items.map((i) => (
              <li key={cartKey(i)} className="flex justify-between gap-3 py-2">
                <span className={cn("min-w-0", goneKeys.has(cartKey(i)) && "opacity-70")}>
                  <span className="line-clamp-1 font-medium">{i.name}</span>
                  {goneKeys.has(cartKey(i)) ? (
                    <span className={cn("mt-0.5 flex flex-wrap items-center gap-x-2 text-xs font-semibold", WARN_TEXT)}>
                      {t(sui.noLongerAvailable, lang)}
                      <button type="button" onClick={() => cart.remove(cartKey(i))} className="font-medium underline underline-offset-2 hover:no-underline">
                        {t(sui.remove, lang)}
                      </button>
                    </span>
                  ) : null}
                  <span className="text-xs text-t-muted-fg">
                    {i.variantName ? `${variantLabel(i.variantName, lang)} · ` : ""}
                    {i.qty} × <Money value={i.unitPrice} lang={lang} />
                  </span>
                  {ruleOf(i.productId).madeToOrder ? (
                    <span className="mt-0.5 flex items-center gap-1 text-xs font-medium">
                      <Hammer className="size-3" aria-hidden="true" /> {t(pui.madeToOrder, lang)}
                    </span>
                  ) : null}
                </span>
                <span className="shrink-0 font-semibold">
                  <Money value={i.unitPrice * i.qty} lang={lang} />
                </span>
              </li>
            ))}
          </ul>
          <Link href="/cart" className="mt-2 inline-block text-xs text-t-muted-fg underline underline-offset-2 hover:text-t-fg">
            {t(sui.viewCart, lang)}
          </Link>

          {quote?.madeToOrder ? (
            <div className="mt-4 flex items-start gap-2 rounded-[var(--t-radius)] bg-t-muted px-3 py-2 text-xs">
              <Hammer className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <span>
                <span className="block font-semibold">{t(pui.madeToOrder, lang)}</span>
                <span className="block">{quote.leadTimeDays ? fmt(t(pui.preparedIn, lang), { n: quote.leadTimeDays }) : t(pui.preparedOnOrder, lang)}</span>
                {est && quote.leadTimeDays ? (
                  <span className="block text-t-muted-fg">{est.min === est.max ? fmt(t(pui.estimatedDeliveryOne, lang), { a: est.min }) : fmt(t(pui.estimatedDelivery, lang), { a: est.min, b: est.max })}</span>
                ) : null}
              </span>
            </div>
          ) : null}

          <div className="mt-4">
            <label htmlFor="co-coupon" className={label}>
              {t(ui.couponCode, lang)}
            </label>
            {coupon ? (
              <div className="flex items-center justify-between rounded-[var(--t-radius)] border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-sm text-t-fg">
                <span className="inline-flex items-center gap-1 font-semibold">
                  <Tag className="size-4 text-emerald-600" /> <bdi dir="ltr">{coupon.code}</bdi>
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setCoupon(null);
                    setCouponMsg(null);
                    setCouponInput("");
                  }}
                  className="inline-flex items-center gap-1 text-xs hover:underline"
                >
                  <X className="size-3" /> {t(sui.removeCoupon, lang)}
                </button>
              </div>
            ) : (
              <div className="flex gap-2">
                <input
                  id="co-coupon"
                  value={couponInput}
                  onChange={(e) => {
                    setCouponInput(e.target.value.toUpperCase());
                    clearError("couponCode");
                  }}
                  // the field sits inside the order form: Enter applies the code instead of placing the order
                  onKeyDown={(e) => {
                    if (e.key !== "Enter" || e.nativeEvent.isComposing) return;
                    e.preventDefault();
                    if (!couponBusy) void applyCoupon();
                  }}
                  enterKeyHint="done"
                  {...invalid("couponCode")}
                  className="t-input uppercase placeholder:normal-case"
                  placeholder={t(sui.couponPlaceholder, lang)}
                />
                <button type="button" onClick={applyCoupon} disabled={couponBusy || !couponInput.trim()} className="t-btn t-btn-outline shrink-0 px-4 py-2 text-sm disabled:opacity-50">
                  {t(ui.applyCoupon, lang)}
                </button>
              </div>
            )}
            {couponMsg ? <p className={cn("mt-1 text-xs", couponMsg.ok ? OK_TEXT : ERR_TEXT)}>{couponMsg.text}</p> : null}
            {err("couponCode")}
          </div>

          <dl className="mt-5 space-y-2 border-t border-t-border pt-4 text-sm rtl:leading-loose">
            <div className="flex justify-between">
              <dt className="text-t-muted-fg">{t(ui.subtotal, lang)}</dt>
              <dd>
                <Money value={subtotal} lang={lang} />
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-t-muted-fg">
                {t(ui.shipping, lang)}
                {hasCity && quote?.zone ? <span className="block text-xs">{cityLabel(quote.zone.name, lang)}</span> : null}
              </dt>
              <dd className={cn(quote?.shippingFree ? cn("font-semibold", OK_TEXT) : !hasCity && "text-xs text-t-muted-fg")}>
                {quote?.shippingFree ? t(sui.free, lang) : hasCity ? <Money value={quote?.shipping ?? 0} lang={lang} /> : t(sui.shippingSelectCity, lang)}
              </dd>
            </div>
            {hasCity && quote?.etaDays ? (
              <div className="flex justify-between text-xs text-t-muted-fg">
                <dt>{t(sui.estimatedDelivery, lang)}</dt>
                <dd>{etaDaysLabel(quote.etaDays, lang)}</dd>
              </div>
            ) : null}
            {quote && quote.discount > 0 ? (
              <div className={cn("flex justify-between", OK_TEXT)}>
                <dt>{t(ui.discount, lang)}</dt>
                <dd>
                  <Money value={-quote.discount} lang={lang} />
                </dd>
              </div>
            ) : null}
            <div className="flex justify-between border-t border-t-border pt-3 text-base font-bold">
              <dt>{t(ui.total, lang)}</dt>
              <dd>
                <Money value={total} lang={lang} />
              </dd>
            </div>
            {showSplit && split ? (
              <>
                <div className="flex justify-between font-semibold">
                  <dt>{t(pui.payNowLabel, lang)}</dt>
                  <dd>
                    <Money value={split.payNow} lang={lang} />
                  </dd>
                </div>
                {split.onDelivery > 0 ? (
                  <div className="flex justify-between">
                    <dt className="text-t-muted-fg">{t(pui.onDeliveryLabel, lang)}</dt>
                    <dd>
                      <Money value={split.onDelivery} lang={lang} />
                    </dd>
                  </div>
                ) : null}
              </>
            ) : null}
          </dl>
          {commerce.freeShippingAbove && !quote?.shippingFree ? <p className={cn("mt-2 text-xs", OK_TEXT)}>{fmt(t(sui.freeShippingHint, lang), { amount: formatPKR(commerce.freeShippingAbove, { lang }) })}</p> : null}
          {belowMin ? <p className={cn("mt-2 text-xs", WARN_TEXT)}>{fmt(t(sui.minOrderNotice, lang), { amount: formatPKR(commerce.minOrder, { lang }) })}</p> : null}

          <LegalConsentNote lang={lang} policies={policies} className="mt-4 text-xs" />
          {err("consent")}

          {goneKeys.size ? <p className={cn("mt-2 text-xs", WARN_TEXT)}>{t(sui.removeUnavailable, lang)}</p> : null}

          <button type="submit" disabled={submitting || belowMin || paused || blocked || rulesLoading || !selected || goneKeys.size > 0} className="t-btn t-btn-primary mt-5 w-full disabled:cursor-not-allowed disabled:opacity-50">
            {/* the amount keeps its own case: under an uppercase button theme (--t-btn-case) "Rs" read "RS" */}
            {submitting ? (
              t(sui.placingOrder, lang)
            ) : (
              // one inline run (not two flex items of .t-btn), so it wraps like text on a narrow button
              <span>
                {t(ui.placeOrder, lang)} · <Money value={total} lang={lang} className="normal-case" />
              </span>
            )}
          </button>
        </div>
      </aside>
    </form>
  );
}
