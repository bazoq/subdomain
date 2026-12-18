"use client";

import * as React from "react";
import Link from "next/link";
import { localizedValidityProps } from "@/lib/form-validity";
import { t, ui, type Lang } from "@/lib/i18n";
import { loginCustomer, registerCustomer, requestPasswordReset, resetPassword } from "@/server/customer-auth/actions";
import { ACCOUNT_PATHS } from "@/server/customer-auth/constants";
import { aui } from "../strings";
import { Field, FormBanner, IDLE, SubmitButton, clearFieldError, toState, useFocusAfterFail, type FormState } from "./form-kit";

/**
 * Sign-in, registration, "forgot password" and "new password" forms. On success the browser does a full page load to
 * the next page, so every cached page (header hint included) is read again with the new cookies.
 */

type Submit = (data: Record<string, unknown>) => Promise<{ ok: boolean; message?: string; fieldErrors?: Record<string, string>; data?: unknown } | null>;

type FormOptions = {
  lang: Lang;
  submit: Submit;
  formRef: React.RefObject<HTMLFormElement | null>;
  bannerRef: React.RefObject<HTMLDivElement | null>;
  /** leave the page on success (full page load); without it the success message is shown in place */
  onSuccess?: (data: unknown) => void;
  /** in-place success: clear the inputs */
  resetOnSuccess?: boolean;
  /** in-place success: e.g. router.refresh() so server-rendered parts show the change */
  afterSuccess?: () => void;
};

/**
 * Submit / error state of an account form. The caller owns the refs (the React compiler forbids reading refs that
 * come back from a hook during render).
 */
export function useAccountForm({ lang, submit, formRef, bannerRef, onSuccess, resetOnSuccess, afterSuccess }: FormOptions) {
  const [state, setState] = React.useState<FormState>(IDLE);
  const [busy, setBusy] = React.useState(false);
  const focusFail = useFocusAfterFail(formRef, bannerRef);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const fd = new FormData(e.currentTarget);
    const data: Record<string, unknown> = {};
    for (const [k, v] of fd.entries()) if (typeof v === "string") data[k] = v;
    setBusy(true);
    const res = await submit(data).catch(() => null);
    const next = toState(res, t(ui.somethingWrong, lang));
    if (res?.ok && onSuccess) {
      onSuccess(res.data); // keeps the button busy while the next page loads
      return;
    }
    setBusy(false);
    setState(next);
    if (res?.ok) {
      if (resetOnSuccess) formRef.current?.reset();
      afterSuccess?.();
      // the answer is a status message: move focus to it so it is read out
      requestAnimationFrame(() => bannerRef.current?.focus());
      return;
    }
    focusFail();
  }
  const onChange = (e: React.FormEvent<HTMLFormElement>) => {
    const name = (e.target as HTMLInputElement).name;
    if (name) setState((st) => clearFieldError(st, name));
  };
  return { state, busy, onSubmit, onChange };
}

/** The two refs every account form needs. */
export function useFormRefs() {
  return { formRef: React.useRef<HTMLFormElement>(null), bannerRef: React.useRef<HTMLDivElement>(null) };
}

function go(data: unknown) {
  const next = (data as { next?: string } | undefined)?.next ?? ACCOUNT_PATHS.home;
  window.location.assign(next);
}

export function LoginForm({ lang, next }: { lang: Lang; next?: string }) {
  const { formRef, bannerRef } = useFormRefs();
  const f = useAccountForm({ lang, submit: loginCustomer, formRef, bannerRef, onSuccess: go });
  return (
    <form ref={formRef} onSubmit={f.onSubmit} onChange={f.onChange} noValidate className="space-y-4" {...localizedValidityProps(lang)}>
      <FormBanner state={f.state} bannerRef={bannerRef} />
      {next ? <input type="hidden" name="next" value={next} /> : null}
      <Field id="acc-identifier" name="identifier" label={t(aui.identifier, lang)} hint={t(aui.identifierHint, lang)} state={f.state} lang={lang} required autoComplete="username" inputMode="email" dir="ltr" />
      <Field id="acc-password" name="password" type="password" label={t(aui.password, lang)} state={f.state} lang={lang} required autoComplete="current-password" dir="ltr" />
      <div className="flex justify-end">
        <Link href={ACCOUNT_PATHS.forgot} className="inline-flex min-h-6 items-center text-sm underline-offset-4 hover:underline">
          {t(aui.forgotLink, lang)}
        </Link>
      </div>
      <SubmitButton busy={f.busy} label={t(aui.signIn, lang)} busyLabel={t(aui.signingIn, lang)} />
    </form>
  );
}

export function RegisterForm({ lang, next, policyLinks }: { lang: Lang; next?: string; policyLinks: { terms: boolean; privacy: boolean } }) {
  const { formRef, bannerRef } = useFormRefs();
  const f = useAccountForm({ lang, submit: (d) => registerCustomer({ ...d, terms: d.terms === "on" }), formRef, bannerRef, onSuccess: go });
  const termsErr = f.state.errors.terms;
  const newTab = <span className="sr-only"> {t(aui.opensNewTab, lang)}</span>;
  return (
    <form ref={formRef} onSubmit={f.onSubmit} onChange={f.onChange} noValidate className="space-y-4" {...localizedValidityProps(lang)}>
      <FormBanner state={f.state} bannerRef={bannerRef} />
      {next ? <input type="hidden" name="next" value={next} /> : null}
      <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />
      <Field id="acc-name" name="name" label={t(aui.name, lang)} state={f.state} lang={lang} required autoComplete="name" dir="auto" maxLength={80} />
      <Field id="acc-phone" name="phone" type="tel" label={t(aui.mobile, lang)} hint={t(aui.mobileHint, lang)} state={f.state} lang={lang} required autoComplete="tel" inputMode="tel" placeholder="03XX-XXXXXXX" dir="ltr" />
      <Field id="acc-email" name="email" type="email" label={t(aui.email, lang)} hint={t(aui.emailHint, lang)} state={f.state} lang={lang} autoComplete="email" dir="ltr" />
      <Field id="acc-password" name="password" type="password" label={t(aui.password, lang)} hint={t(aui.passwordHint, lang)} state={f.state} lang={lang} required autoComplete="new-password" minLength={10} dir="ltr" />
      <Field id="acc-confirm" name="confirm" type="password" label={t(aui.confirmPassword, lang)} state={f.state} lang={lang} required autoComplete="new-password" dir="ltr" />
      <div>
        <div className="flex items-start gap-3">
          <input
            id="acc-terms"
            name="terms"
            type="checkbox"
            required
            className="mt-0.5 size-5 shrink-0 accent-[var(--t-primary)]"
            aria-invalid={termsErr ? true : undefined}
            aria-describedby={termsErr ? "acc-terms-err" : undefined}
          />
          <label htmlFor="acc-terms" className="text-sm leading-relaxed rtl:leading-loose">
            {t(aui.termsBefore, lang)}{" "}
            {policyLinks.terms ? (
              <a href="/policies/terms" target="_blank" rel="noopener" className="underline underline-offset-2">
                {t(aui.termsLink, lang)}
                {newTab}
              </a>
            ) : (
              t(aui.termsLink, lang)
            )}{" "}
            {t(aui.termsAnd, lang)}{" "}
            {policyLinks.privacy ? (
              <a href="/policies/privacy" target="_blank" rel="noopener" className="underline underline-offset-2">
                {t(aui.privacyLink, lang)}
                {newTab}
              </a>
            ) : (
              t(aui.privacyLink, lang)
            )}{" "}
            {t(aui.termsAfter, lang)}
          </label>
        </div>
        {termsErr ? (
          <p id="acc-terms-err" className="mt-1 text-xs text-[color-mix(in_srgb,#dc2626_65%,var(--t-fg))]">
            {termsErr}
          </p>
        ) : null}
      </div>
      <SubmitButton busy={f.busy} label={t(aui.register, lang)} busyLabel={t(aui.creating, lang)} />
    </form>
  );
}

export function ForgotForm({ lang }: { lang: Lang }) {
  const { formRef, bannerRef } = useFormRefs();
  const f = useAccountForm({ lang, submit: requestPasswordReset, formRef, bannerRef, resetOnSuccess: true });
  return (
    <form ref={formRef} onSubmit={f.onSubmit} onChange={f.onChange} noValidate className="space-y-4" {...localizedValidityProps(lang)}>
      <FormBanner state={f.state} bannerRef={bannerRef} />
      <Field id="acc-identifier" name="identifier" label={t(aui.identifier, lang)} hint={t(aui.identifierHint, lang)} state={f.state} lang={lang} required autoComplete="username" dir="ltr" />
      <SubmitButton busy={f.busy} label={t(aui.sendLink, lang)} busyLabel={t(aui.sending, lang)} />
    </form>
  );
}

export function ResetForm({ lang }: { lang: Lang }) {
  const { formRef, bannerRef } = useFormRefs();
  const f = useAccountForm({ lang, submit: resetPassword, formRef, bannerRef, onSuccess: go });
  return (
    <form ref={formRef} onSubmit={f.onSubmit} onChange={f.onChange} noValidate className="space-y-4" {...localizedValidityProps(lang)}>
      <FormBanner state={f.state} bannerRef={bannerRef} />
      <Field id="acc-password" name="password" type="password" label={t(aui.newPassword, lang)} hint={t(aui.passwordHint, lang)} state={f.state} lang={lang} required autoComplete="new-password" minLength={10} dir="ltr" />
      <Field id="acc-confirm" name="confirm" type="password" label={t(aui.confirmPassword, lang)} state={f.state} lang={lang} required autoComplete="new-password" dir="ltr" />
      <SubmitButton busy={f.busy} label={t(aui.setPassword, lang)} busyLabel={t(aui.saving, lang)} />
    </form>
  );
}

