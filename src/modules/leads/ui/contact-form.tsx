"use client";

/**
 * REFERENCE public form (theme-agnostic; uses t-* classes).
 * Accessibility contract: every control has a `<label htmlFor>` (visually hidden when the design is
 * placeholder-led), field errors are `role="alert"` and linked via aria-describedby/aria-invalid,
 * the result banner is `role="alert"` on failure and `role="status"` on success.
 */
import * as React from "react";
import { useActionState } from "react";
import { submitLead } from "@/modules/leads/actions";
import { idle } from "@/lib/action-result";
import { t, ui, type Lang } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const CORE_FIELDS = new Set(["name", "phone", "email", "subject", "message"]);
/**
 * Error text mixed with the theme foreground: deep red on light cards, light red on dark cards
 * (plain red-600 is about 4:1 or worse on dark themes). Same recipe as the ecommerce checkout form.
 */
const ERR_TEXT = "text-[color-mix(in_srgb,#dc2626_65%,var(--t-fg))]";

export function ContactForm({
  lang,
  formKey = "contact",
  subjectOptions,
  className,
  extraFields,
  submitLabel,
  compact,
  showLabels = false,
}: {
  lang: Lang;
  formKey?: string;
  subjectOptions?: string[];
  className?: string;
  /** extra rendered inputs; their values are collected into `extra` JSON by name prefix "x_" */
  extraFields?: React.ReactNode;
  submitLabel?: string;
  compact?: boolean;
  /** render visible labels above inputs instead of placeholder-only (labels are always present for AT) */
  showLabels?: boolean;
}) {
  const [state, action, pending] = useActionState(submitLead, idle);
  const formRef = React.useRef<HTMLFormElement>(null);
  const uid = React.useId();
  const fid = (k: string) => `${uid}-${k}`;
  const ur = lang === "ur";
  // Field keys the visitor has edited since the last result: their server error is hidden at once
  // (reset whenever a new result arrives, so a re-submitted invalid value shows its error again).
  const [edited, setEdited] = React.useState<{ for: typeof state; keys: ReadonlySet<string> }>({ for: state, keys: new Set() });
  const editedKeys = edited.for === state ? edited.keys : null;
  if (edited.for !== state) setEdited({ for: state, keys: new Set() });
  function onFieldInput(e: React.FormEvent<HTMLFormElement>) {
    const name = (e.target as HTMLInputElement).name;
    if (!name) return;
    const key = name.startsWith("x_") ? name.slice(2) : name;
    if (state.ok || !state.fieldErrors?.[key] || editedKeys?.has(key)) return;
    setEdited({ for: state, keys: new Set(editedKeys ?? []).add(key) });
  }

  // Clear the form only after a successful submission (every new result object, so a second success clears too).
  React.useEffect(() => {
    if (state.ok) formRef.current?.reset();
  }, [state]);

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    // React 19 resets an uncontrolled <form action> after every action, so a server validation error
    // (e.g. phone "12") would wipe what the visitor typed. Submit through a transition instead and reset
    // ourselves on success only. Without JS the native form action still posts (progressive enhancement).
    e.preventDefault();
    // collect x_* fields into hidden `extra` JSON (unchecked checkboxes are skipped)
    const form = e.currentTarget;
    const extra: Record<string, string> = {};
    for (const el of Array.from(form.elements)) {
      const input = el as HTMLInputElement;
      if (!input.name?.startsWith("x_")) continue;
      if (input.type === "checkbox" && !input.checked) continue;
      if (input.value) extra[input.name.slice(2)] = input.value;
    }
    (form.elements.namedItem("extra") as HTMLInputElement).value = JSON.stringify(extra);
    const fd = new FormData(form);
    React.startTransition(() => action(fd));
  }

  const fieldError = (k: string) => (!state.ok && !editedKeys?.has(k) && state.fieldErrors?.[k]) || null;
  const err = (k: string) => {
    const msg = fieldError(k);
    return msg ? (
      <p id={`${fid(k)}-err`} className={cn("mt-1 text-xs", ERR_TEXT)} role="alert">
        {msg}
      </p>
    ) : null;
  };
  const aria = (k: string) => ({ "aria-invalid": fieldError(k) ? true : undefined, "aria-describedby": fieldError(k) ? `${fid(k)}-err` : undefined });
  const labelCls = showLabels ? "mb-1 block text-xs font-medium text-t-muted-fg" : "sr-only";
  const subjectLabel = ur ? "موضوع" : "Subject";
  // errors for required extra fields (x_goal …) have no inline slot of their own; list them under extraFields
  // unless the banner already says the same thing
  const extraErrors = !state.ok && state.fieldErrors ? Object.entries(state.fieldErrors).filter(([k, m]) => !CORE_FIELDS.has(k) && !editedKeys?.has(k) && m !== state.message) : [];
  // once every highlighted field has been edited, the generic "please fix the highlighted fields" banner goes too
  const fieldErrorKeys = !state.ok && state.fieldErrors ? Object.keys(state.fieldErrors) : [];
  const showBanner = !!state.message && !(fieldErrorKeys.length > 0 && fieldErrorKeys.every((k) => editedKeys?.has(k)));

  return (
    <form ref={formRef} action={action} onSubmit={onSubmit} onChange={onFieldInput} className={cn("space-y-4", className)} noValidate>
      <input type="hidden" name="formKey" value={formKey} />
      <input type="hidden" name="extra" value="" />
      <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />
      {showBanner ? (
        <div
          role={state.ok ? "status" : "alert"}
          className={cn("rounded-[var(--t-radius)] border px-4 py-3 text-sm text-t-fg", state.ok ? "border-emerald-500/40 bg-emerald-500/10" : "border-red-500/40 bg-red-500/10")}
        >
          {state.message}
        </div>
      ) : null}
      <div className={cn("grid gap-4", !compact && "sm:grid-cols-2")}>
        <div>
          <label htmlFor={fid("name")} className={labelCls}>
            {t(ui.name, lang)} *
          </label>
          <input id={fid("name")} name="name" required dir="auto" autoComplete="name" maxLength={80} placeholder={`${t(ui.name, lang)} *`} className="t-input" {...aria("name")} />
          {err("name")}
        </div>
        <div>
          <label htmlFor={fid("phone")} className={labelCls}>
            {t(ui.phone, lang)} *
          </label>
          <input id={fid("phone")} name="phone" type="tel" required inputMode="tel" autoComplete="tel" maxLength={20} placeholder={`${t(ui.phone, lang)} *`} title={ur ? "مثال: 0300-1234567" : "e.g. 0300-1234567"} className="t-input" {...aria("phone")} />
          {err("phone")}
        </div>
      </div>
      <div className={cn("grid gap-4", !compact && "sm:grid-cols-2")}>
        <div>
          <label htmlFor={fid("email")} className={labelCls}>
            {t(ui.email, lang)}
          </label>
          <input id={fid("email")} name="email" type="email" autoComplete="email" maxLength={120} placeholder={t(ui.email, lang)} className="t-input" {...aria("email")} />
          {err("email")}
        </div>
        <div>
          <label htmlFor={fid("subject")} className={labelCls}>
            {subjectLabel}
          </label>
          {subjectOptions?.length ? (
            <select id={fid("subject")} name="subject" className="t-input" defaultValue="" {...aria("subject")}>
              <option value="" disabled>
                {ur ? "موضوع منتخب کریں" : "Select a subject"}
              </option>
              {subjectOptions.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          ) : (
            <input id={fid("subject")} name="subject" dir="auto" maxLength={150} placeholder={subjectLabel} className="t-input" {...aria("subject")} />
          )}
          {err("subject")}
        </div>
      </div>
      {extraFields}
      {extraErrors.map(([k, m]) => (
        <p key={k} className={cn("-mt-2 text-xs", ERR_TEXT)} role="alert">
          {m}
        </p>
      ))}
      <div>
        <label htmlFor={fid("message")} className={labelCls}>
          {t(ui.message, lang)}
        </label>
        <textarea id={fid("message")} name="message" dir="auto" rows={4} maxLength={3000} placeholder={t(ui.message, lang)} className="t-input" {...aria("message")} />
        {err("message")}
      </div>
      <button type="submit" disabled={pending} className="t-btn t-btn-primary w-full sm:w-auto disabled:opacity-60">
        {pending ? t(ui.loading, lang) : (submitLabel ?? t(ui.send, lang))}
      </button>
    </form>
  );
}
