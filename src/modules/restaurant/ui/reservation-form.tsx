"use client";

import * as React from "react";
import { ls, t, ui } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { localizedValidityProps } from "@/lib/form-validity";
import { createReservation } from "../actions";
import { rs } from "../strings";
import type { RestaurantCtx } from "../types";

/** ui.notes reads "Order Notes (optional)", which is wrong on a table booking */
const notesLabel = ls("Notes (optional)", "نوٹس (اختیاری)");

export function ReservationForm({ ctx, className }: { ctx: RestaurantCtx; className?: string }) {
  const lang = ctx.lang;
  const [pending, setPending] = React.useState(false);
  const [msg, setMsg] = React.useState<{ ok: boolean; text: string } | null>(null);
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const formRef = React.useRef<HTMLFormElement>(null);
  const uid = React.useId();
  const fid = (k: string) => `${uid}-${k}`;
  const today = new Date(new Date().toLocaleString("en-US", { timeZone: "Asia/Karachi" }));
  const minDate = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (pending) return;
    const fd = new FormData(e.currentTarget);
    setPending(true);
    setMsg(null);
    setErrors({});
    const res = await createReservation({
      name: fd.get("name"),
      phone: fd.get("phone"),
      guests: fd.get("guests"),
      date: fd.get("date"),
      time: fd.get("time"),
      notes: fd.get("notes"),
      website: fd.get("website"),
    });
    setPending(false);
    if (res.ok) {
      setMsg({ ok: true, text: res.message ?? t(ui.thankYou, lang) });
      formRef.current?.reset();
    } else {
      setMsg({ ok: false, text: res.message });
      setErrors(res.fieldErrors ?? {});
    }
  }

  const err = (k: string) =>
    errors[k] ? (
      <p id={`${fid(k)}-err`} className="mt-1 text-xs text-red-600" role="alert">
        {errors[k]}
      </p>
    ) : null;
  /** id + error wiring; each label points at the id with htmlFor */
  const field = (k: string) => ({ id: fid(k), name: k, "aria-invalid": errors[k] ? true : undefined, "aria-describedby": errors[k] ? `${fid(k)}-err` : undefined });
  const label = (k: string, text: string) => (
    <label htmlFor={fid(k)} className="mb-1 block text-sm font-medium">
      {text}
    </label>
  );

  return (
    <form ref={formRef} onSubmit={submit} className={cn("space-y-4", className)} dir={ctx.dir} {...localizedValidityProps(lang)}>
      <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />
      {msg ? <div role={msg.ok ? "status" : "alert"} className={cn("rounded-[var(--t-radius)] border px-4 py-3 text-sm text-t-fg", msg.ok ? "border-emerald-500/40 bg-emerald-500/10" : "border-red-500/40 bg-red-500/10")}>{msg.text}</div> : null}
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          {label("name", t(ui.name, lang))}
          <input {...field("name")} required className="t-input" autoComplete="name" />
          {err("name")}
        </div>
        <div>
          {label("phone", t(ui.phone, lang))}
          <input {...field("phone")} required inputMode="tel" className="t-input" placeholder="03XX-XXXXXXX" autoComplete="tel" />
          {err("phone")}
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          {label("guests", t(rs.guests, lang))}
          <input {...field("guests")} type="number" min={1} max={50} defaultValue={2} required className="t-input" />
          {err("guests")}
        </div>
        <div>
          {label("date", t(rs.date, lang))}
          <input {...field("date")} type="date" min={minDate} required className="t-input" />
          {err("date")}
        </div>
        <div>
          {label("time", t(rs.time, lang))}
          <input {...field("time")} type="time" required className="t-input" defaultValue="19:00" />
          {err("time")}
        </div>
      </div>
      <div>
        {label("notes", t(notesLabel, lang))}
        <textarea {...field("notes")} rows={3} className="t-input" placeholder={lang === "ur" ? "مثلاً: سالگرہ، کھڑکی کے پاس ٹیبل" : "e.g. birthday, window seat, high chair"} />
      </div>
      <button type="submit" disabled={pending} className="t-btn t-btn-primary w-full sm:w-auto disabled:opacity-60">
        {pending ? t(ui.loading, lang) : t(rs.reserveTable, lang)}
      </button>
    </form>
  );
}
