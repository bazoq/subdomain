export const PLAN_PERIODS = ["DAY", "MONTH", "QUARTER", "YEAR"] as const;
export type PlanPeriod = (typeof PLAN_PERIODS)[number];
export const PLAN_PERIOD_LABELS: Record<PlanPeriod, string> = { DAY: "Per day", MONTH: "Per month", QUARTER: "Per quarter (3 months)", YEAR: "Per year" };

export const CLASS_LEVELS = ["Beginner", "Intermediate", "Advanced", "All levels"] as const;

export const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"] as const;

/** Urdu labels for the known class levels (free-text levels from the admin fall back to the raw value). */
export const CLASS_LEVEL_LABELS_UR: Record<string, string> = {
  beginner: "ابتدائی",
  intermediate: "درمیانہ",
  advanced: "ایڈوانس",
  "all levels": "تمام لیولز",
};

export function classLevelLabel(level: string, lang: "en" | "ur"): string {
  if (lang !== "ur") return level;
  return CLASS_LEVEL_LABELS_UR[level.trim().toLowerCase()] ?? level;
}
