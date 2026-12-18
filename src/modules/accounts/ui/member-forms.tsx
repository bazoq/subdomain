"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LogOut, RotateCcw } from "lucide-react";
import { localizedValidityProps } from "@/lib/form-validity";
import { t, ui, type Lang } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { changePassword, claimOrder, logoutCustomer, reorderItems, updateProfile } from "@/server/customer-auth/actions";
import { useCart } from "@/modules/ecommerce/ui/cart-provider";
import { aui } from "../strings";
import { useAccountForm, useFormRefs } from "./auth-forms";
import { ERR_TEXT, Field, FormBanner, OK_TEXT, SubmitButton } from "./form-kit";

/** Forms of the signed-in account pages: profile, password, "Add a past order", reorder, sign out, keep-alive. */

export function ProfileForm({ lang, initial }: { lang: Lang; initial: { name: string; email: string; address: string; city: string } }) {
  const router = useRouter();
  const { formRef, bannerRef } = useFormRefs();
  const f = useAccountForm({ lang, submit: updateProfile, formRef, bannerRef, afterSuccess: () => router.refresh() });
  return (
    <form ref={formRef} onSubmit={f.onSubmit} onChange={f.onChange} noValidate className="space-y-4" {...localizedValidityProps(lang)}>
      <FormBanner state={f.state} bannerRef={bannerRef} />
      <Field id="pf-name" name="name" label={t(aui.name, lang)} state={f.state} lang={lang} required autoComplete="name" dir="auto" maxLength={80} defaultValue={initial.name} />
      <Field id="pf-email" name="email" type="email" label={t(aui.email, lang)} hint={t(aui.emailHint, lang)} state={f.state} lang={lang} autoComplete="email" dir="ltr" defaultValue={initial.email} />
      <div>
        <label htmlFor="pf-address" className="mb-1 block text-sm font-medium">
          {t(aui.address, lang)}
        </label>
        <textarea
          id="pf-address"
          name="address"
          rows={3}
          dir="auto"
          maxLength={300}
          autoComplete="street-address"
          defaultValue={initial.address}
          className="t-input"
          aria-invalid={f.state.errors.address ? true : undefined}
          aria-describedby={f.state.errors.address ? "pf-address-err" : undefined}
        />
        {f.state.errors.address ? (
          <p id="pf-address-err" className={cn("mt-1 text-xs", ERR_TEXT)}>
            {f.state.errors.address}
          </p>
        ) : null}
      </div>
      <Field id="pf-city" name="city" label={t(aui.city, lang)} state={f.state} lang={lang} autoComplete="address-level2" dir="auto" maxLength={60} defaultValue={initial.city} />
      <SubmitButton busy={f.busy} label={t(aui.save, lang)} busyLabel={t(aui.saving, lang)} className="sm:w-auto" />
    </form>
  );
}

export function PasswordForm({ lang }: { lang: Lang }) {
  const { formRef, bannerRef } = useFormRefs();
  const f = useAccountForm({ lang, submit: changePassword, formRef, bannerRef, resetOnSuccess: true });
  return (
    <form ref={formRef} onSubmit={f.onSubmit} onChange={f.onChange} noValidate className="space-y-4" {...localizedValidityProps(lang)}>
      <FormBanner state={f.state} bannerRef={bannerRef} />
      <Field id="pw-current" name="current" type="password" label={t(aui.currentPassword, lang)} state={f.state} lang={lang} required autoComplete="current-password" dir="ltr" />
      <Field id="pw-new" name="password" type="password" label={t(aui.newPassword, lang)} hint={t(aui.passwordHint, lang)} state={f.state} lang={lang} required autoComplete="new-password" minLength={10} dir="ltr" />
      <Field id="pw-confirm" name="confirm" type="password" label={t(aui.confirmPassword, lang)} state={f.state} lang={lang} required autoComplete="new-password" dir="ltr" />
      <SubmitButton busy={f.busy} label={t(aui.changePassword, lang)} busyLabel={t(aui.saving, lang)} className="sm:w-auto" />
    </form>
  );
}

export function ClaimOrderForm({ lang }: { lang: Lang }) {
  const router = useRouter();
  const { formRef, bannerRef } = useFormRefs();
  const f = useAccountForm({ lang, submit: claimOrder, formRef, bannerRef, resetOnSuccess: true, afterSuccess: () => router.refresh() });
  return (
    <form ref={formRef} onSubmit={f.onSubmit} onChange={f.onChange} noValidate className="space-y-4" {...localizedValidityProps(lang)}>
      <FormBanner state={f.state} bannerRef={bannerRef} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="cl-number" name="number" label={t(aui.orderNumber, lang)} state={f.state} lang={lang} required placeholder="ORD-1024" autoComplete="off" dir="ltr" />
        <Field id="cl-phone" name="phone" type="tel" label={t(aui.orderPhone, lang)} state={f.state} lang={lang} required inputMode="tel" autoComplete="tel" placeholder="03XX-XXXXXXX" dir="ltr" />
      </div>
      <SubmitButton busy={f.busy} label={t(aui.addOrder, lang)} busyLabel={t(aui.adding, lang)} className="sm:w-auto" />
    </form>
  );
}

/** Puts an order's items back in the cart at today's prices, then offers the cart. */
export function ReorderButton({ number, lang, className }: { number: number; lang: Lang; className?: string }) {
  const cart = useCart();
  const router = useRouter();
  const [busy, setBusy] = React.useState(false);
  const [msg, setMsg] = React.useState<{ ok: boolean; text: string; partial?: boolean } | null>(null);
  async function onClick() {
    if (busy) return;
    setBusy(true);
    setMsg(null);
    const res = await reorderItems(number).catch(() => null);
    setBusy(false);
    if (res?.ok && res.data) {
      for (const { qty, ...line } of res.data.lines) cart.add(line, qty);
      setMsg({ ok: true, text: res.message ?? "", partial: res.data.skipped > 0 });
      // items were skipped (paused, out of stock, removed): stay so the message is read, with a link to the cart
      if (!res.data.skipped) router.push("/cart");
      return;
    }
    setMsg({ ok: false, text: res && !res.ok ? res.message : t(ui.somethingWrong, lang) });
  }
  return (
    <div className={className}>
      <button type="button" onClick={onClick} disabled={busy || !cart.hydrated} aria-busy={busy || undefined} className="t-btn t-btn-outline w-full gap-2 sm:w-auto">
        <RotateCcw className="size-4" aria-hidden="true" />
        {busy ? t(aui.reordering, lang) : t(aui.reorder, lang)}
      </button>
      <p role="status" className={cn("mt-2 text-sm empty:hidden", msg?.ok ? OK_TEXT : ERR_TEXT)}>
        {msg?.text ?? ""}
      </p>
      {msg?.partial ? (
        <Link href="/cart" className="t-btn t-btn-primary mt-2 min-h-11 w-full px-4 text-sm sm:w-auto">
          {t(aui.goToCart, lang)}
        </Link>
      ) : null}
    </div>
  );
}

export function SignOutButton({ lang, className }: { lang: Lang; className?: string }) {
  const [busy, setBusy] = React.useState(false);
  return (
    <button
      type="button"
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        const res = await logoutCustomer().catch(() => null);
        window.location.assign(res?.ok && res.data ? res.data.next : "/");
      }}
      className={cn("t-btn t-btn-ghost min-h-11 gap-2", className)}
    >
      <LogOut className="size-4 rtl:rotate-180" aria-hidden="true" />
      {t(aui.signOut, lang)}
    </button>
  );
}

const KEEPALIVE_KEY = "sf_account_keepalive";

/** Once per browser session on the account pages: renew the 30-day session (cookies can't be set while a page renders). */
export function SessionKeepAlive() {
  React.useEffect(() => {
    try {
      if (window.sessionStorage.getItem(KEEPALIVE_KEY)) return;
      window.sessionStorage.setItem(KEEPALIVE_KEY, "1");
    } catch {
      /* storage blocked: renew on every account page view instead */
    }
    void fetch("/api/account/session", { method: "POST", credentials: "same-origin", cache: "no-store" }).catch(() => undefined);
  }, []);
  return null;
}
