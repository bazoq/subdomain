"use client";

import * as React from "react";
import { ContactForm } from "@/modules/leads/ui/contact-form";

export type TrialPlanOption = { id: string; label: string };

/** Which goal list fits the template: gym (default), yoga/wellness studio, women-only gym. */
export type TrialVariant = "gym" | "yoga" | "women";

type Goal = { value: string; en: string; ur: string };
const GOALS: Record<TrialVariant, Goal[]> = {
  gym: [
    { value: "weight_loss", en: "Weight loss", ur: "وزن کم کرنا" },
    { value: "muscle_gain", en: "Muscle gain / bodybuilding", ur: "باڈی بلڈنگ" },
    { value: "fitness", en: "General fitness", ur: "عمومی فٹنس" },
    { value: "strength", en: "Strength training", ur: "طاقت کی ٹریننگ" },
    { value: "cardio", en: "Cardio & endurance", ur: "کارڈیو" },
    { value: "ladies", en: "Ladies-only sessions", ur: "خواتین کے سیشن" },
  ],
  yoga: [
    { value: "flexibility", en: "Flexibility & mobility", ur: "لچک اور حرکت" },
    { value: "stress_relief", en: "Stress relief & better sleep", ur: "ذہنی سکون اور بہتر نیند" },
    { value: "back_care", en: "Back & posture care", ur: "کمر اور پوسچر کی دیکھ بھال" },
    { value: "core", en: "Core strength (pilates)", ur: "کور مضبوطی (پیلاٹیز)" },
    { value: "prenatal", en: "Prenatal / postnatal yoga", ur: "حمل سے پہلے / بعد یوگا" },
    { value: "wellness", en: "General wellness", ur: "عمومی صحت" },
  ],
  women: [
    { value: "weight_loss", en: "Weight loss", ur: "وزن کم کرنا" },
    { value: "toning", en: "Toning & shaping", ur: "جسم کو متناسب بنانا" },
    { value: "fitness", en: "General fitness", ur: "عمومی فٹنس" },
    { value: "strength", en: "Strength training", ur: "طاقت کی ٹریننگ" },
    { value: "postnatal", en: "Post-pregnancy fitness", ur: "زچگی کے بعد فٹنس" },
    { value: "dance", en: "Zumba & dance cardio", ur: "زومبا اور ڈانس کارڈیو" },
  ],
};

/** Free-trial / join request → Lead(formKey "gym_trial") with extra { goal, plan, planId, preferredTime }. */
export function TrialFormClient({ lang, plans, defaultPlanId, className, compact, variant = "gym" }: { lang: "en" | "ur"; plans: TrialPlanOption[]; defaultPlanId?: string; className?: string; compact?: boolean; variant?: TrialVariant }) {
  const ur = lang === "ur";
  const uid = React.useId();
  const [planId, setPlanId] = React.useState(defaultPlanId && plans.some((p) => p.id === defaultPlanId) ? defaultPlanId : "");
  const planLabel = plans.find((p) => p.id === planId)?.label ?? "";
  const lbl = "mb-1 block text-xs font-medium text-t-muted-fg";
  const goalId = `${uid}-goal`;
  const planSelectId = `${uid}-plan`;
  const timeId = `${uid}-time`;
  const timeLabel = ur ? "پسندیدہ وقت" : "Preferred time to visit";
  const timePlaceholder = ur ? "مثلاً شام 6 بجے" : "e.g. weekdays 6 PM";
  return (
    <ContactForm
      lang={lang}
      formKey="gym_trial"
      // The generic free-text "Subject" field is redundant here (goal + plan say why); without it the email field
      // takes the full row.
      hideSubject
      className={className}
      compact={compact}
      // visible labels on the name/phone/email fields too, like the goal/plan/time fields below (the form mixed
      // placeholder-only fields with labelled ones); the same label style as `lbl`
      showLabels
      submitLabel={ur ? "مفت ٹرائل بک کریں" : "Book my free trial"}
      extraFields={
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor={goalId} className={lbl}>
              {ur ? "آپ کا مقصد" : variant === "yoga" ? "Your goal" : "Your fitness goal"} *
            </label>
            <select id={goalId} name="x_goal" className="t-input" defaultValue="" required>
              <option value="" disabled>
                {ur ? "مقصد منتخب کریں" : "Select a goal"}
              </option>
              {GOALS[variant].map((g) => (
                <option key={g.value} value={g[lang]}>
                  {g[lang]}
                </option>
              ))}
            </select>
          </div>
          <div>
            {plans.length ? (
              <>
                <label htmlFor={planSelectId} className={lbl}>
                  {ur ? "پلان (اختیاری)" : "Interested plan (optional)"}
                </label>
                <select id={planSelectId} name="x_planId" className="t-input" value={planId} onChange={(e) => setPlanId(e.target.value)}>
                  <option value="">{ur ? "پلان منتخب کریں" : "Choose a plan"}</option>
                  {plans.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.label}
                    </option>
                  ))}
                </select>
              </>
            ) : (
              <>
                <label htmlFor={timeId} className={lbl}>
                  {timeLabel}
                </label>
                <input id={timeId} name="x_preferredTime" className="t-input" maxLength={80} placeholder={timePlaceholder} />
              </>
            )}
            <input type="hidden" name="x_plan" value={planLabel} />
          </div>
          {plans.length ? (
            <div className="sm:col-span-2">
              <label htmlFor={timeId} className={lbl}>
                {timeLabel}
              </label>
              <input id={timeId} name="x_preferredTime" className="t-input" maxLength={80} placeholder={timePlaceholder} />
            </div>
          ) : null}
        </div>
      }
    />
  );
}
