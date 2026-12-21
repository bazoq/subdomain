"use client";

import * as React from "react";
import { ContactForm } from "@/modules/leads/ui/contact-form";

const CASE_TYPES: Record<"en" | "ur", string[]> = {
  en: ["Civil", "Criminal", "Family / divorce / khula", "Property / land", "Corporate / business", "Tax", "Immigration / visa", "Labour / employment", "Banking / recovery", "Other"],
  ur: ["دیوانی", "فوجداری", "خاندانی / طلاق / خلع", "جائیداد / زمین", "کارپوریٹ / کاروبار", "ٹیکس", "امیگریشن / ویزا", "لیبر / ملازمت", "بینکنگ / ریکوری", "دیگر"],
};

/**
 * The generic "Case type" select, or null when the firm lists its own practice areas: that select already says what
 * the matter is about, and this fixed litigation list (Criminal, Immigration…) overlapped it and did not fit family or
 * corporate practices. The placeholder asks for a choice instead of repeating the label.
 */
export function consultationCaseTypes(lang: "en" | "ur", practiceAreas: readonly string[]): { label: string; placeholder: string; options: string[] } | null {
  if (practiceAreas.length) return null;
  const ur = lang === "ur";
  return { label: ur ? "کیس کی قسم" : "Case type", placeholder: ur ? "کیس کی قسم منتخب کریں" : "Select case type", options: CASE_TYPES[lang] };
}

/** Consultation request → Lead(formKey "consultation") with extra { practiceArea, preferredDate, caseType?, urgent }. */
export function ConsultationFormClient({ lang, practiceAreas, defaultPracticeArea, className, compact }: { lang: "en" | "ur"; practiceAreas: string[]; defaultPracticeArea?: string; className?: string; compact?: boolean }) {
  const ur = lang === "ur";
  const today = new Date().toISOString().slice(0, 10);
  const uid = React.useId();
  const fid = (k: string) => `${uid}-${k}`;
  // ContactForm renders its own labels visually hidden (placeholder-led design); match that here.
  const lbl = "sr-only";
  const caseTypes = consultationCaseTypes(lang, practiceAreas);
  return (
    <ContactForm
      lang={lang}
      formKey="consultation"
      className={className}
      compact={compact}
      // the practice-area select below says what the matter is about; a free-text Subject would repeat it
      hideSubject
      submitLabel={ur ? "مشاورت کی درخواست بھیجیں" : "Request consultation"}
      extraFields={
        <div className="grid gap-4 sm:grid-cols-2">
          {/* without a case-type select beside it, the practice area takes the whole row (date and urgent stay paired) */}
          <div className={caseTypes ? undefined : "sm:col-span-2"}>
            <label htmlFor={fid("area")} className={lbl}>
              {ur ? "قانونی شعبہ" : "Practice area"}
            </label>
            {practiceAreas.length ? (
              <select id={fid("area")} name="x_practiceArea" className="t-input" defaultValue={defaultPracticeArea && practiceAreas.includes(defaultPracticeArea) ? defaultPracticeArea : ""}>
                <option value="">{ur ? "شعبہ منتخب کریں" : "Select practice area"}</option>
                {practiceAreas.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            ) : (
              <input id={fid("area")} name="x_practiceArea" maxLength={120} className="t-input" placeholder={ur ? "قانونی شعبہ" : "Legal area (e.g. property dispute)"} />
            )}
          </div>
          {caseTypes ? (
            <div>
              <label htmlFor={fid("case")} className={lbl}>
                {caseTypes.label}
              </label>
              <select id={fid("case")} name="x_caseType" className="t-input" defaultValue="">
                <option value="">{caseTypes.placeholder}</option>
                {caseTypes.options.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          ) : null}
          <div>
            <label htmlFor={fid("date")} className="mb-1 block text-sm text-t-muted-fg">
              {ur ? "پسندیدہ تاریخ" : "Preferred date"}
            </label>
            <input id={fid("date")} type="date" name="x_preferredDate" min={today} className="t-input" />
          </div>
          <label className="flex items-center gap-2 self-end pb-3 text-sm">
            <input type="checkbox" name="x_urgent" value={ur ? "ہاں" : "Yes"} className="size-4 accent-[var(--t-primary)]" />
            {/* practice-neutral: a hearing for litigation firms, a filing or notice deadline for corporate / tax practices */}
            {ur ? "فوری معاملہ (سماعت یا آخری تاریخ قریب ہے)" : "Urgent: a hearing or deadline is near"}
          </label>
        </div>
      }
    />
  );
}
