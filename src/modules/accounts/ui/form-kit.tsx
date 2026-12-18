"use client";

import * as React from "react";
import { Eye, EyeOff } from "lucide-react";
import { t, type Lang } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { aui } from "../strings";

/**
 * Small accessible form kit of the account pages (same conventions as checkout / contact forms, round 5):
 * `noValidate` forms whose server errors are shown under each field (id "<field>-err"), linked with aria-invalid +
 * aria-describedby; after a failed submit focus goes to the first invalid field, else to the error banner. Colours mix
 * with the theme foreground so they read on light and dark store themes.
 */

export const ERR_TEXT = "text-[color-mix(in_srgb,#dc2626_65%,var(--t-fg))]";
export const OK_TEXT = "text-[color-mix(in_srgb,#047857_70%,var(--t-fg))]";

export type FormState = { errors: Record<string, string>; message: string | null; ok: boolean };
export const IDLE: FormState = { errors: {}, message: null, ok: false };

/** Focus the first invalid control (page order) or the banner after every failed submit. */
export function useFocusAfterFail(formRef: React.RefObject<HTMLFormElement | null>, bannerRef: React.RefObject<HTMLElement | null>) {
  const [fails, setFails] = React.useState(0);
  React.useEffect(() => {
    if (!fails) return;
    const field = formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]');
    (field ?? bannerRef.current)?.focus();
  }, [fails, formRef, bannerRef]);
  return React.useCallback(() => setFails((n) => n + 1), []);
}

export function FormBanner({ state, bannerRef }: { state: FormState; bannerRef?: React.Ref<HTMLDivElement> }) {
  if (!state.message) return null;
  return state.ok ? (
    <div ref={bannerRef} tabIndex={-1} role="status" className={cn("rounded-[var(--t-radius)] border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-sm font-medium", OK_TEXT)}>
      {state.message}
    </div>
  ) : (
    <div ref={bannerRef} tabIndex={-1} role="alert" className={cn("rounded-[var(--t-radius)] border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm font-medium", ERR_TEXT)}>
      {state.message}
    </div>
  );
}

type FieldProps = {
  id: string;
  name: string;
  label: string;
  state: FormState;
  hint?: string;
  required?: boolean;
  lang: Lang;
  className?: string;
} & Omit<React.InputHTMLAttributes<HTMLInputElement>, "id" | "name" | "className">;

/** Label + input + hint + error, wired for screen readers. `required` adds a visual "*" and the required attribute. */
export function Field({ id, name, label, state, hint, required, lang, className, type = "text", ...rest }: FieldProps) {
  const err = state.errors[name];
  const describedBy = [hint ? `${id}-hint` : null, err ? `${id}-err` : null].filter(Boolean).join(" ") || undefined;
  const [shown, setShown] = React.useState(false);
  const isPassword = type === "password";
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1 block text-sm font-medium">
        {label}
        {required ? (
          <span aria-hidden="true" className="ms-0.5">
            *
          </span>
        ) : null}
      </label>
      <div className={isPassword ? "relative" : undefined}>
        <input
          id={id}
          name={name}
          type={isPassword && shown ? "text" : type}
          required={required}
          aria-invalid={err ? true : undefined}
          aria-describedby={describedBy}
          className={cn("t-input", isPassword && "pe-12")}
          {...rest}
        />
        {isPassword ? (
          <button
            type="button"
            onClick={() => setShown((v) => !v)}
            aria-pressed={shown}
            aria-label={t(aui.showPassword, lang)}
            aria-controls={id}
            className="absolute inset-y-0 end-0 flex w-11 items-center justify-center text-t-muted-fg hover:text-t-fg"
          >
            {shown ? <EyeOff className="size-4" aria-hidden="true" /> : <Eye className="size-4" aria-hidden="true" />}
          </button>
        ) : null}
      </div>
      {hint ? (
        <p id={`${id}-hint`} className="mt-1 text-xs text-t-muted-fg">
          {hint}
        </p>
      ) : null}
      {err ? (
        <p id={`${id}-err`} className={cn("mt-1 text-xs", ERR_TEXT)}>
          {err}
        </p>
      ) : null}
    </div>
  );
}

/** Submit button that shows a busy label and keeps its size. */
export function SubmitButton({ busy, label, busyLabel, disabled, className }: { busy: boolean; label: string; busyLabel: string; disabled?: boolean; className?: string }) {
  return (
    <button type="submit" disabled={busy || disabled} aria-busy={busy || undefined} className={cn("t-btn t-btn-primary w-full disabled:cursor-not-allowed disabled:opacity-60", className)}>
      {busy ? busyLabel : label}
    </button>
  );
}

/** ActionResult → FormState */
export function toState(res: { ok: boolean; message?: string; fieldErrors?: Record<string, string> } | null, fallback: string): FormState {
  if (!res) return { errors: {}, message: fallback, ok: false };
  if (res.ok) return { errors: {}, message: res.message ?? null, ok: true };
  return { errors: res.fieldErrors ?? {}, message: res.message || fallback, ok: false };
}

/** Drop a field's error once the visitor edits it (and the banner with the last one). */
export function clearFieldError(state: FormState, name: string): FormState {
  if (!state.errors[name]) return state;
  const errors = { ...state.errors };
  delete errors[name];
  return { ...state, errors, message: Object.keys(errors).length ? state.message : null };
}
