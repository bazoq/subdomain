"use client";

import * as React from "react";
import { useActionState } from "react";
import type { LangCtx } from "@/templates/client-ctx";
import { submitLead } from "@/modules/leads/actions";
import { idle } from "@/lib/action-result";
import { t, ui } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { rs } from "../strings";

/** Error text mixed with the theme foreground (plain red-600 is 3.5–3.7:1 on dark themes), as in ContactForm. */
const ERR_TEXT = "text-[color-mix(in_srgb,#dc2626_65%,var(--t-fg))]";

/**
 * Employers asking the agency to source staff → Lead(formKey "employer_request") with company/positions in `data`.
 * The examples are placeholders (a "(e.g. …)" in the label wrapped to 2 lines and pushed its input below the one
 * beside it); the /employers page passes the template's own (an IT, hospital or Gulf-manpower agency) or neutral ones.
 * Fields pair by the form's own width (container query, from 32rem), not the viewport: in the half-width card of
 * /employers at 1024 two columns left 196px inputs that cut every placeholder.
 */
export function EmployerRequestForm({
  ctx,
  className,
  positionsExample,
  locationExample,
}: {
  ctx: LangCtx;
  className?: string;
  /** placeholder of "Positions needed" (default: rs.positionsExample) */
  positionsExample?: string;
  /** placeholder of "Work location" (default: rs.locationExample) */
  locationExample?: string;
}) {
  const lang = ctx.lang;
  const [state, action, pending] = useActionState(submitLead, idle);
  const formRef = React.useRef<HTMLFormElement>(null);
  const bannerRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    const form = formRef.current;
    if (!form || state === idle) return;
    if (state.ok) form.reset();
    // The submit button is disabled while pending, so focus dropped to <body>: move it to the first flagged field,
    // else to the result banner (focus() scrolls it into view), unless the visitor has moved focus elsewhere.
    const active = document.activeElement;
    if (active && active !== document.body && !form.contains(active)) return;
    const field = state.ok ? null : form.querySelector<HTMLElement>('[aria-invalid="true"]');
    (field ?? bannerRef.current)?.focus();
  }, [state]);

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    // React 19 resets an uncontrolled <form action> after every action, so a server validation error would wipe
    // what the visitor typed. Submit through a transition instead and reset on success only (effect below).
    // Without JS the native form action still posts (progressive enhancement).
    e.preventDefault();
    const form = e.currentTarget;
    const extra: Record<string, string> = {};
    for (const el of Array.from(form.elements)) {
      const input = el as HTMLInputElement;
      if (input.name?.startsWith("x_")) extra[input.name.slice(2)] = input.value;
    }
    (form.elements.namedItem("extra") as HTMLInputElement).value = JSON.stringify(extra);
    (form.elements.namedItem("subject") as HTMLInputElement).value = `Employer request: ${extra.company || ""}`.trim();
    const fd = new FormData(form);
    React.startTransition(() => action(fd));
  }

  const uid = React.useId();
  const fid = (k: string) => `${uid}-${k}`;
  const fieldError = (k: string) => (!state.ok && state.fieldErrors?.[k]) || null;
  const err = (k: string) => {
    const msg = fieldError(k);
    return msg ? (
      <p id={`${fid(k)}-err`} className={cn("mt-1 text-xs", ERR_TEXT)} role="alert">
        {msg}
      </p>
    ) : null;
  };
  const aria = (k: string) => ({ "aria-invalid": fieldError(k) ? true : undefined, "aria-describedby": fieldError(k) ? `${fid(k)}-err` : undefined });
  const field = (k: string, label: string, input: React.ReactNode, key?: string) => (
    <div>
      <label htmlFor={fid(k)} className="mb-1 block text-sm font-medium">
        {label}
      </label>
      {input}
      {key ? err(key) : null}
    </div>
  );

  return (
    <form ref={formRef} action={action} onSubmit={onSubmit} className={cn("@container space-y-4", className)} noValidate>
      <input type="hidden" name="formKey" value="employer_request" />
      <input type="hidden" name="extra" value="" />
      <input type="hidden" name="subject" value="" />
      <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />
      {state.message ? (
        <div ref={bannerRef} tabIndex={-1} role={state.ok ? "status" : "alert"} className={cn("rounded-[var(--t-radius)] border px-4 py-3 text-sm text-t-fg outline-none", state.ok ? "border-emerald-500/40 bg-emerald-500/10" : "border-red-500/40 bg-red-500/10")}>
          {state.message}
        </div>
      ) : null}
      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 @lg:grid-cols-2">
        {field("company", `${t(rs.companyName, lang)} *`, <input id={fid("company")} name="x_company" required maxLength={120} autoComplete="organization" className="t-input" {...aria("company")} />, "company")}
        {field("name", `${t(rs.contactPerson, lang)} *`, <input id={fid("name")} name="name" required autoComplete="name" maxLength={80} className="t-input" {...aria("name")} />, "name")}
        {/* the number runs left-to-right (as in ContactForm), aligned to the form's start like the other fields */}
        {field("phone", `${t(rs.yourPhone, lang)} *`, <input id={fid("phone")} name="phone" type="tel" dir="ltr" required inputMode="tel" autoComplete="tel" maxLength={20} placeholder="03XX-XXXXXXX" className="t-input rtl:text-right" {...aria("phone")} />, "phone")}
        {field("email", t(rs.yourEmail, lang), <input id={fid("email")} name="email" type="email" autoComplete="email" maxLength={120} className="t-input" {...aria("email")} />, "email")}
        {field("positions", `${t(rs.positionsNeeded, lang)} *`, <input id={fid("positions")} name="x_positions" required maxLength={200} placeholder={positionsExample || t(rs.positionsExample, lang)} className="t-input" {...aria("positions")} />, "positions")}
        {field("count", t(rs.headcount, lang), <input id={fid("count")} name="x_count" type="number" min={1} max={10000} defaultValue={1} inputMode="numeric" className="t-input rtl:text-right" />)}
        {field("location", t(rs.workLocation, lang), <input id={fid("location")} name="x_location" maxLength={120} placeholder={locationExample || t(rs.locationExample, lang)} className="t-input" />)}
      </div>
      {field("message", t(rs.employerMessage, lang), <textarea id={fid("message")} name="message" rows={4} maxLength={3000} className="t-input" {...aria("message")} />, "message")}
      <button type="submit" disabled={pending} className="t-btn t-btn-primary w-full disabled:opacity-60 sm:w-auto">
        {pending ? t(ui.loading, lang) : t(rs.sendRequest, lang)}
      </button>
    </form>
  );
}
