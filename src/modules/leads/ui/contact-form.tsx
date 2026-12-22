"use client";

/**
 * REFERENCE public form (theme-agnostic; uses t-* classes).
 * Accessibility contract: every control has a `<label htmlFor>` (visually hidden when the design is
 * placeholder-led), field errors are `role="alert"` and linked via aria-describedby/aria-invalid,
 * the result banner is `role="alert"` on failure and `role="status"` on success. After each result focus
 * moves to the first highlighted field, or else to the banner (which also scrolls it back into view).
 */
import * as React from "react";
import { useActionState } from "react";
import { submitLead } from "@/modules/leads/actions";
import { fail, idle } from "@/lib/action-result";
import { localizedValidityProps } from "@/lib/form-validity";
import { t, ui, type Lang } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { leadFieldErrors, leadMessages, type RequiredExtra } from "./contact-form-check";

const CORE_FIELDS = new Set(["name", "phone", "email", "subject", "message"]);
const NO_KEYS: ReadonlySet<string> = new Set();
/**
 * Error text mixed with the theme foreground: deep red on light cards, light red on dark cards
 * (plain red-600 is about 4:1 or worse on dark themes). Same recipe as the ecommerce checkout form.
 */
const ERR_TEXT = "text-[color-mix(in_srgb,#dc2626_65%,var(--t-fg))]";

/** The subject option a `?subject=` value or `defaultSubject` points at: exact text first (any case), then the first option containing it. */
function matchSubject(options: string[] | undefined, wanted: string | null | undefined): string | undefined {
  const q = wanted?.trim().toLocaleLowerCase();
  if (!options?.length || !q || q.length < 2) return undefined;
  return options.find((o) => o.toLocaleLowerCase() === q) ?? options.find((o) => o.toLocaleLowerCase().includes(q));
}

/** Fields of the form that can take focus (not hidden inputs, disabled controls or cells hidden with CSS). */
function focusable(el: Element): el is HTMLInputElement {
  const input = el as HTMLInputElement;
  return !!input.name && input.type !== "hidden" && !input.disabled && el.getClientRects().length > 0;
}

/** The caller's required extra fields (`x_…` marked `required`, shown) that are still empty, named by their labels. */
function emptyRequiredExtras(form: HTMLFormElement): RequiredExtra[] {
  const out: RequiredExtra[] = [];
  const seen = new Set<string>();
  for (const el of Array.from(form.elements)) {
    const f = el as HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;
    if (!f.name?.startsWith("x_") || !f.required || !focusable(el) || seen.has(f.name)) continue;
    seen.add(f.name);
    const choice = f instanceof HTMLInputElement && (f.type === "checkbox" || f.type === "radio");
    const empty = choice ? !Array.from(form.elements).some((o) => (o as HTMLInputElement).name === f.name && (o as HTMLInputElement).checked) : !f.value.trim();
    if (empty) out.push({ key: f.name.slice(2), label: f.labels?.[0]?.textContent ?? f.getAttribute("aria-label") ?? "", kind: f instanceof HTMLSelectElement || choice ? "select" : "input" });
  }
  return out;
}

export function ContactForm({
  lang,
  formKey = "contact",
  subjectOptions,
  defaultSubject,
  hideSubject,
  className,
  extraFields,
  submitLabel,
  compact,
  fluid,
  showLabels = false,
}: {
  lang: Lang;
  formKey?: string;
  subjectOptions?: string[];
  /**
   * Preselected subject (an option's text, or a word of it). Without it a `?subject=` query on the page URL is
   * used (read on the client, so ISR pages stay static): `/contact?subject=corporate` picks "Custom / corporate gifts".
   */
  defaultSubject?: string;
  /** no Subject field (the caller's own fields already say what the request is about, e.g. a practice-area select) */
  hideSubject?: boolean;
  className?: string;
  /** extra rendered inputs; their values are collected into `extra` JSON by name prefix "x_" */
  extraFields?: React.ReactNode;
  submitLabel?: string;
  compact?: boolean;
  /**
   * Pair the fields by the form's own width (container query, from 24rem) instead of the viewport (`sm`): for
   * cards that are narrower than the screen, e.g. the half-width form of a stacked ContactBlock at tablet width.
   */
  fluid?: boolean;
  /** render visible labels above inputs instead of placeholder-only (labels are always present for AT) */
  showLabels?: boolean;
}) {
  const [serverState, action, pending] = useActionState(submitLead, idle);
  // A client pre-check's answer (missing name, bad phone …: the server's own messages, shown at once instead of after a
  // round trip): it is the current result until the server answers the next real submit.
  const [checked, setChecked] = React.useState<{ after: typeof serverState; result: typeof serverState } | null>(null);
  const state = checked && checked.after === serverState ? checked.result : serverState;
  const formRef = React.useRef<HTMLFormElement>(null);
  const bannerRef = React.useRef<HTMLDivElement>(null);
  const uid = React.useId();
  const fid = (k: string) => `${uid}-${k}`;
  const ur = lang === "ur";
  // Field keys the visitor has edited: `keys` since the current result (their server error is hidden at once) and
  // `sinceSubmit` since the last submit. A new result starts from `sinceSubmit`, so a field fixed while the request
  // was in flight does not show its stale error when the answer arrives, while a re-submitted invalid value that
  // was not touched shows its error again.
  const [edits, setEdits] = React.useState<{ for: typeof state; keys: ReadonlySet<string>; sinceSubmit: ReadonlySet<string> }>({ for: state, keys: NO_KEYS, sinceSubmit: NO_KEYS });
  if (edits.for !== state) setEdits({ for: state, keys: edits.sinceSubmit, sinceSubmit: edits.sinceSubmit });
  const editedKeys = edits.for === state ? edits.keys : edits.sinceSubmit;
  function onFieldInput(e: React.FormEvent<HTMLFormElement>) {
    const name = (e.target as HTMLInputElement).name;
    if (!name) return;
    const key = name.startsWith("x_") ? name.slice(2) : name;
    if (edits.keys.has(key) && edits.sinceSubmit.has(key)) return; // already recorded: no re-render per keystroke
    setEdits((p) => (p.keys.has(key) && p.sinceSubmit.has(key) ? p : { ...p, keys: new Set(p.keys).add(key), sinceSubmit: new Set(p.sinceSubmit).add(key) }));
  }

  React.useEffect(() => {
    const form = formRef.current;
    if (!form || state === idle) return;
    // Clear the form only after a successful submission (every new result object, so a second success clears too).
    if (state.ok) form.reset();
    // The submit button is disabled while pending, so focus dropped to <body>; bring it to the outcome unless the
    // visitor has moved on elsewhere meanwhile: the first highlighted field after a validation error, otherwise the
    // banner. focus() also scrolls the target into view (on phones the banner sits far above the submit button).
    const active = document.activeElement;
    if (active && active !== document.body && !form.contains(active)) return;
    const errors = state.ok ? undefined : state.fieldErrors;
    const field = errors
      ? Array.from(form.elements).find((el) => focusable(el) && (el.getAttribute("aria-invalid") === "true" || (el.name.startsWith("x_") && !!errors[el.name.slice(2)])))
      : undefined;
    ((field as HTMLElement | undefined) ?? bannerRef.current)?.focus();
  }, [state]);

  // `?subject=` preselect (client-side only, so the page stays ISR-cached); never overrides a value already chosen.
  React.useEffect(() => {
    if (hideSubject || defaultSubject) return;
    const el = formRef.current?.elements.namedItem("subject");
    const wanted = new URLSearchParams(window.location.search).get("subject")?.trim();
    if (!wanted) return;
    if (el instanceof HTMLSelectElement && !el.value) {
      const hit = matchSubject(subjectOptions, wanted);
      if (hit) el.value = hit;
    } else if (el instanceof HTMLInputElement && !el.value) el.value = wanted.slice(0, 150);
  }, [hideSubject, defaultSubject, subjectOptions]);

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
    setEdits((p) => (p.sinceSubmit.size ? { ...p, sinceSubmit: NO_KEYS } : p));
    // the server's required / phone / email rules, checked here first: the errors (and the focus on the first one)
    // come at once, without the 1–2 s round trip that left the visitor waiting on a slow line; the server still checks
    const value = (k: string) => String(fd.get(k) ?? "");
    const errors = leadFieldErrors({ name: value("name"), phone: value("phone"), email: value("email") }, emptyRequiredExtras(form), lang);
    if (Object.keys(errors).length) {
      setChecked({ after: serverState, result: fail(t(leadMessages.fixFields, lang), errors) });
      return;
    }
    React.startTransition(() => action(fd));
  }

  const fieldError = (k: string) => (!state.ok && !editedKeys.has(k) && state.fieldErrors?.[k]) || null;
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
  const extraErrors = !state.ok && state.fieldErrors ? Object.entries(state.fieldErrors).filter(([k, m]) => !CORE_FIELDS.has(k) && !editedKeys.has(k) && m !== state.message) : [];
  // once every highlighted field has been edited, the generic "please fix the highlighted fields" banner goes too
  const fieldErrorKeys = !state.ok && state.fieldErrors ? Object.keys(state.fieldErrors) : [];
  const showBanner = !!state.message && !(fieldErrorKeys.length > 0 && fieldErrorKeys.every((k) => editedKeys.has(k)));
  const pairCls = compact ? null : fluid ? "@sm:grid-cols-2" : "sm:grid-cols-2";

  // noValidate: the server's localized errors (linked to their fields, focus on the first one) replace the browser
  // bubbles; localizedValidityProps still turns any bubble a check might raise (reportValidity) into Urdu.
  return (
    <form ref={formRef} action={action} onSubmit={onSubmit} onChange={onFieldInput} className={cn("space-y-4", fluid && "@container", className)} noValidate {...localizedValidityProps(lang)}>
      <input type="hidden" name="formKey" value={formKey} />
      <input type="hidden" name="extra" value="" />
      <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />
      {showBanner ? (
        <div
          ref={bannerRef}
          tabIndex={-1}
          role={state.ok ? "status" : "alert"}
          className={cn("rounded-[var(--t-radius)] border px-4 py-3 text-sm text-t-fg", state.ok ? "border-emerald-500/40 bg-emerald-500/10" : "border-red-500/40 bg-red-500/10")}
        >
          {state.message}
        </div>
      ) : null}
      <div className={cn("grid gap-4", pairCls)}>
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
      <div className={cn("grid gap-4", !hideSubject && pairCls)}>
        <div>
          <label htmlFor={fid("email")} className={labelCls}>
            {t(ui.email, lang)}
          </label>
          <input id={fid("email")} name="email" type="email" autoComplete="email" maxLength={120} placeholder={t(ui.email, lang)} className="t-input" {...aria("email")} />
          {err("email")}
        </div>
        {hideSubject ? null : (
          <div>
            <label htmlFor={fid("subject")} className={labelCls}>
              {subjectLabel}
            </label>
            {subjectOptions?.length ? (
              <select id={fid("subject")} name="subject" className="t-input" defaultValue={matchSubject(subjectOptions, defaultSubject) ?? ""} {...aria("subject")}>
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
              <input id={fid("subject")} name="subject" dir="auto" maxLength={150} placeholder={subjectLabel} defaultValue={defaultSubject?.slice(0, 150)} className="t-input" {...aria("subject")} />
            )}
            {err("subject")}
          </div>
        )}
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
