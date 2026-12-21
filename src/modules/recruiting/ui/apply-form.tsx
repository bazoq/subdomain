"use client";

import * as React from "react";
import Link from "next/link";
import { CheckCircle2 } from "lucide-react";
import type { LangCtx } from "@/templates/client-ctx";
import { FileField } from "@/components/admin/uploader";
import { t, ui } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { applyToJob } from "../actions";
import { CV_ACCEPT, CV_FOLDER, EXPERIENCE_LEVELS } from "../constants";
import { experienceLabel } from "../helpers";
import type { ApplyInput } from "../schema";
import { rs } from "../strings";

type FormState = Required<Omit<ApplyInput, "website">>;

/**
 * Error text mixed with the theme foreground (deep red on light cards, light red on dark ones; plain red-600 is
 * 3.5–3.7:1 on dark themes). The same recipe as ContactForm and the checkout form.
 */
const ERR_TEXT = "text-[color-mix(in_srgb,#dc2626_65%,var(--t-fg))]";
/**
 * Field grid: one shrinkable track on phones (an `auto` track grew to the min-content of the Urdu experience
 * option and the CV button, 285px in a 246px card at 320, so the page scrolled sideways), two from `sm`.
 */
const FIELD_GRID = "grid grid-cols-[minmax(0,1fr)] gap-4 sm:grid-cols-2";

export function ApplyForm({ jobId, ctx, className }: { jobId: string; ctx: LangCtx; className?: string }) {
  const lang = ctx.lang;
  const [value, setValue] = React.useState<FormState>({ jobId, name: "", phone: "", email: "", city: "", experience: "", coverLetter: "", cvMediaId: "" });
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [message, setMessage] = React.useState<string | null>(null);
  const [pending, setPending] = React.useState(false);
  const [done, setDone] = React.useState(false);
  /** bumped on every server answer: the effect below then moves focus to the outcome */
  const [answer, setAnswer] = React.useState(0);
  const websiteRef = React.useRef<HTMLInputElement>(null);
  const formRef = React.useRef<HTMLFormElement>(null);
  const bannerRef = React.useRef<HTMLDivElement>(null);
  const doneRef = React.useRef<HTMLDivElement>(null);
  /* FileField shows its own upload error (e.g. "File upload is not available…" when storage is off); "Please upload
     your CV." on top of it only repeats the problem, so the CV-required message is dropped while that error shows. */
  const cvBoxRef = React.useRef<HTMLDivElement>(null);
  const uploadFailed = () => Boolean(cvBoxRef.current?.querySelector('[role="alert"]'));
  const withoutCvRequired = React.useCallback((e: Record<string, string>) => {
    if (!e.cvMediaId) return e;
    const rest = { ...e };
    delete rest.cvMediaId;
    return rest;
  }, []);
  React.useEffect(() => {
    const box = cvBoxRef.current;
    if (!box || typeof MutationObserver === "undefined") return;
    const obs = new MutationObserver(() => {
      if (box.querySelector('[role="alert"]')) setErrors(withoutCvRequired);
    });
    obs.observe(box, { childList: true, subtree: true });
    return () => obs.disconnect();
  }, [withoutCvRequired]);
  const uid = React.useId();
  const fid = (k: string) => `${uid}-${k}`;

  // The submit button is disabled while pending, so focus dropped to <body>. After each answer it goes to the first
  // flagged field (the CV button too: FileField marks it `data-invalid`), else to the error banner, or to the thank-you
  // box; focus() also scrolls it into view. Not when the visitor has moved focus elsewhere in the meantime.
  React.useEffect(() => {
    if (!answer) return;
    const active = document.activeElement;
    const form = formRef.current;
    if (active && active !== document.body && !form?.contains(active)) return;
    if (done) {
      doneRef.current?.focus();
      return;
    }
    const field = form?.querySelector<HTMLElement>('[aria-invalid="true"], [data-invalid]');
    (field ?? bannerRef.current)?.focus();
  }, [answer, done]);

  const set = <K extends keyof FormState>(k: K, v: FormState[K]) => setValue((s) => ({ ...s, [k]: v }));
  const err = (k: string) =>
    errors[k] ? (
      <p id={`${fid(k)}-err`} className={cn("mt-1 text-xs", ERR_TEXT)} role="alert">
        {errors[k]}
      </p>
    ) : null;
  const aria = (k: string) => ({ "aria-invalid": errors[k] ? true : undefined, "aria-describedby": errors[k] ? `${fid(k)}-err` : undefined });

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    // No client-side CV short-cut: the server validates every field at once (before its rate limit), so a bad
    // mobile number is flagged together with a missing CV instead of only after the CV is attached.
    setPending(true);
    setErrors({});
    setMessage(null);
    const res = await applyToJob({ ...value, website: websiteRef.current?.value ?? "" });
    setPending(false);
    setAnswer((n) => n + 1);
    if (res.ok) {
      setDone(true);
      setMessage(res.message ?? t(rs.applied, lang));
    } else {
      const fe = res.fieldErrors ?? {};
      setErrors(!value.cvMediaId && uploadFailed() ? withoutCvRequired(fe) : fe);
      setMessage(res.message || t(ui.somethingWrong, lang));
    }
  }

  if (done) {
    return (
      <div ref={doneRef} tabIndex={-1} className={cn("rounded-[var(--t-radius)] border border-emerald-500/40 bg-emerald-500/10 p-6 text-center text-t-fg outline-none", className)} role="status">
        <CheckCircle2 className="mx-auto size-10 text-emerald-500" aria-hidden="true" />
        <p className="mt-3 font-heading text-lg font-semibold">{message}</p>
        <Link href="/jobs" className="t-btn t-btn-outline mt-5 text-sm">
          {t(rs.applyAnother, lang)}
        </Link>
      </div>
    );
  }

  return (
    <form ref={formRef} onSubmit={onSubmit} className={cn("space-y-4", className)} noValidate>
      <input ref={websiteRef} type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />
      {message ? (
        <div ref={bannerRef} tabIndex={-1} className="rounded-[var(--t-radius)] border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-t-fg outline-none" role="alert">
          {message}
        </div>
      ) : null}
      <div className={FIELD_GRID}>
        <div>
          <label htmlFor={fid("name")} className="mb-1 block text-sm font-medium">
            {t(rs.yourName, lang)} *
          </label>
          <input id={fid("name")} name="name" required autoComplete="name" maxLength={80} value={value.name} onChange={(e) => set("name", e.target.value)} className="t-input" {...aria("name")} />
          {err("name")}
        </div>
        <div>
          <label htmlFor={fid("phone")} className="mb-1 block text-sm font-medium">
            {t(rs.yourPhone, lang)} *
          </label>
          {/* the number runs left-to-right (as in ContactForm), aligned to the form's start like the other fields */}
          <input id={fid("phone")} name="phone" type="tel" dir="ltr" required inputMode="tel" autoComplete="tel" maxLength={20} placeholder="03XX-XXXXXXX" value={value.phone} onChange={(e) => set("phone", e.target.value)} className="t-input rtl:text-right" {...aria("phone")} />
          {err("phone")}
        </div>
        <div>
          <label htmlFor={fid("email")} className="mb-1 block text-sm font-medium">
            {t(rs.yourEmail, lang)}
          </label>
          <input id={fid("email")} name="email" type="email" autoComplete="email" maxLength={120} value={value.email} onChange={(e) => set("email", e.target.value)} className="t-input" {...aria("email")} />
          {err("email")}
        </div>
        <div>
          <label htmlFor={fid("city")} className="mb-1 block text-sm font-medium">
            {t(rs.yourCity, lang)}
          </label>
          <input id={fid("city")} name="city" autoComplete="address-level2" maxLength={80} placeholder={lang === "ur" ? "لاہور، کراچی، اسلام آباد…" : "Lahore, Karachi, Islamabad…"} value={value.city} onChange={(e) => set("city", e.target.value)} className="t-input" {...aria("city")} />
          {err("city")}
        </div>
        <div>
          <label htmlFor={fid("experience")} className="mb-1 block text-sm font-medium">
            {t(rs.experience, lang)}
          </label>
          <select id={fid("experience")} name="experience" value={value.experience} onChange={(e) => set("experience", e.target.value)} className="t-input" {...aria("experience")}>
            <option value="">{t(rs.selectExperience, lang)}</option>
            {EXPERIENCE_LEVELS.map((x) => (
              <option key={x} value={x}>
                {experienceLabel(x, lang)}
              </option>
            ))}
          </select>
          {err("experience")}
        </div>
        <div role="group" aria-labelledby={fid("cv-label")}>
          <span id={fid("cv-label")} className="mb-1 block text-sm font-medium">
            {t(rs.uploadCv, lang)} *
          </span>
          <div ref={cvBoxRef}>
            <FileField
              value={value.cvMediaId}
              onChange={(id) => {
                set("cvMediaId", id);
                setErrors(withoutCvRequired);
              }}
              folder={CV_FOLDER}
              accept={CV_ACCEPT}
              // the group label above already says "Upload CV (PDF or Word)": repeated in the button it was cut at 320
              label={t(rs.chooseFile, lang)}
              lang={lang}
              invalid={Boolean(errors.cvMediaId)}
              describedBy={errors.cvMediaId ? `${fid("cvMediaId")}-err` : undefined}
            />
          </div>
          {err("cvMediaId")}
        </div>
      </div>
      <div>
        <label htmlFor={fid("coverLetter")} className="mb-1 block text-sm font-medium">
          {t(rs.coverLetter, lang)}
        </label>
        <textarea id={fid("coverLetter")} name="coverLetter" rows={4} maxLength={3000} value={value.coverLetter} onChange={(e) => set("coverLetter", e.target.value)} className="t-input" {...aria("coverLetter")} />
        {err("coverLetter")}
      </div>
      <button type="submit" disabled={pending} className="t-btn t-btn-primary w-full disabled:opacity-60 sm:w-auto">
        {pending ? t(ui.loading, lang) : t(rs.submitApplication, lang)}
      </button>
    </form>
  );
}
