import type { Job } from "@/generated/prisma/client";
import type { Lang } from "@/lib/i18n";
import { formatPKR } from "@/lib/utils";
import { asLocalized, localizedText } from "@/modules/shared/content-types";
import { NEW_JOB_DAYS } from "./constants";

/** UTC midnight of today — jobs whose deadline is before this are expired. */
export function startOfToday(): Date {
  return new Date(new Date().toISOString().slice(0, 10));
}

export function isJobExpired(deadline: Date | string | null | undefined): boolean {
  if (!deadline) return false;
  const d = typeof deadline === "string" ? new Date(deadline) : deadline;
  return d.getTime() < startOfToday().getTime();
}

export function isNewJob(createdAt: Date | string): boolean {
  const d = typeof createdAt === "string" ? new Date(createdAt) : createdAt;
  return Date.now() - d.getTime() < NEW_JOB_DAYS * 86_400_000;
}

/**
 * Human salary line: explicit text wins, then min–max, then open-ended. Null when nothing is set.
 * `lang` localizes the generated line ("From" / "Up to", rupee suffix); a tenant's `salaryText` (LocalizedString,
 * or a legacy plain string) is shown in the page language with an English fallback.
 */
export function jobSalary(job: Pick<Job, "salaryMin" | "salaryMax"> & { salaryText?: unknown }, lang: Lang = "en"): string | null {
  const text = localizedText(job.salaryText, lang);
  if (text) return text;
  const pkr = (n: number) => formatPKR(n, { lang });
  if (job.salaryMin != null && job.salaryMax != null) return `${pkr(job.salaryMin)} – ${pkr(job.salaryMax)}`;
  if (job.salaryMin != null) return lang === "ur" ? `کم از کم ${pkr(job.salaryMin)}` : `From ${pkr(job.salaryMin)}`;
  if (job.salaryMax != null) return lang === "ur" ? `زیادہ سے زیادہ ${pkr(job.salaryMax)}` : `Up to ${pkr(job.salaryMax)}`;
  return null;
}

/* ---------- experience ---------- */

const EXPERIENCE_UR: Record<string, string> = {
  fresh: "فریش (تجربہ ضروری نہیں)",
  fresher: "فریش (تجربہ ضروری نہیں)",
  "no experience": "تجربہ ضروری نہیں",
};

/**
 * Localized experience level for the EXPERIENCE_LEVELS keys and simple year counts ("Fresh", "1-2 years",
 * "10+ years", "1 year"). Anything else is returned as given.
 */
export function experienceLabel(value: string | null | undefined, lang: Lang = "en"): string {
  const v = (value ?? "").trim();
  if (!v || lang !== "ur") return v;
  const hit = EXPERIENCE_UR[v.toLowerCase()];
  if (hit) return hit;
  const m = /^(\d+)\s*(?:-|–|to)\s*(\d+)\s*years?$/i.exec(v);
  if (m) return `${m[1]} سے ${m[2]} سال`;
  const plus = /^(\d+)\s*\+\s*years?$/i.exec(v);
  if (plus) return `${plus[1]}+ سال`;
  const n = /^(\d+)\s*years?$/i.exec(v);
  if (n) return `${n[1]} سال`;
  return v;
}

/**
 * A job's required experience in the page language: the tenant's Urdu text when given, else the English text
 * (a plain level such as "3-5 years" is translated by experienceLabel). "" when not specified.
 */
export function jobExperience(job: { experience?: unknown }, lang: Lang = "en"): string {
  const v = asLocalized(job.experience);
  if (lang === "ur" && v.ur?.trim()) return v.ur.trim();
  return experienceLabel(v.en, lang);
}

/**
 * Display form of an experience (or any short fact) value: a number stays on one line with the word after it, and a
 * "+" with the number after it ("+ 12 سال", "2 years"), joined by no-break spaces. At 390 the Urdu job card value
 * "CA / ACCA + 12 سال" wrapped between "12" and "سال". For rendering only: JSON-LD and the admin form keep plain spaces.
 */
export function keepNumbersWithUnits(text: string): string {
  return text.replace(/(\p{Nd}\+?)[ \t]+(?=\S)/gu, "$1\u00A0").replace(/\+[ \t]+(?=\p{Nd})/gu, "+\u00A0");
}

/* ---------- job type / country labels ---------- */

const JOB_TYPE_LABELS: Record<string, { en: string; ur: string }> = {
  "full-time": { en: "Full-time", ur: "کل وقتی" },
  "part-time": { en: "Part-time", ur: "جز وقتی" },
  contract: { en: "Contract", ur: "کنٹریکٹ" },
  remote: { en: "Remote", ur: "ریموٹ" },
  overseas: { en: "Overseas", ur: "بیرون ملک" },
  internship: { en: "Internship", ur: "انٹرن شپ" },
  temporary: { en: "Temporary", ur: "عارضی" },
};

/** Localized label for a job type ("Full-time" → "کل وقتی"). Unknown types are returned as stored. */
export function jobTypeLabel(type: string | null | undefined, lang: Lang = "en"): string {
  if (!type) return "";
  const key = type.trim().toLowerCase().replace(/[\s_]+/g, "-");
  const hit = JOB_TYPE_LABELS[key] ?? JOB_TYPE_LABELS[key.replace("fulltime", "full-time").replace("parttime", "part-time")];
  return hit ? hit[lang] : type;
}

/** Canonical countries with their Urdu names and the spellings tenants use for them. */
const COUNTRIES: { en: string; ur: string; aliases: string[] }[] = [
  { en: "Pakistan", ur: "پاکستان", aliases: ["pakistan"] },
  { en: "Saudi Arabia", ur: "سعودی عرب", aliases: ["saudi arabia", "ksa", "saudi", "kingdom of saudi arabia"] },
  { en: "UAE", ur: "متحدہ عرب امارات", aliases: ["uae", "u.a.e", "u.a.e.", "united arab emirates", "emirates"] },
  { en: "Qatar", ur: "قطر", aliases: ["qatar"] },
  { en: "Oman", ur: "عمان", aliases: ["oman"] },
  { en: "Kuwait", ur: "کویت", aliases: ["kuwait"] },
  { en: "Bahrain", ur: "بحرین", aliases: ["bahrain"] },
  { en: "Malaysia", ur: "ملائیشیا", aliases: ["malaysia"] },
  { en: "UK", ur: "برطانیہ", aliases: ["uk", "u.k", "u.k.", "united kingdom", "great britain", "england"] },
  { en: "USA", ur: "امریکا", aliases: ["usa", "u.s.a", "u.s.a.", "us", "united states", "united states of america"] },
  { en: "Germany", ur: "جرمنی", aliases: ["germany"] },
  { en: "Canada", ur: "کینیڈا", aliases: ["canada"] },
  { en: "Australia", ur: "آسٹریلیا", aliases: ["australia"] },
  { en: "Japan", ur: "جاپان", aliases: ["japan"] },
  { en: "China", ur: "چین", aliases: ["china"] },
  { en: "Turkey", ur: "ترکی", aliases: ["turkey", "türkiye", "turkiye"] },
];

function findCountry(country: string) {
  const c = country.trim().toLowerCase();
  return COUNTRIES.find((x) => x.aliases.includes(c));
}

/** Localized country name ("Saudi Arabia" → "سعودی عرب" in Urdu). English and unknown countries are returned as stored. */
export function jobCountryLabel(country: string | null | undefined, lang: Lang = "en"): string {
  if (!country) return "";
  if (lang !== "ur") return country;
  return findCountry(country)?.ur ?? country;
}

/** Every spelling that means the same country ("UAE" → UAE, united arab emirates, …); just the input when unknown. */
export function countryAliases(country: string): string[] {
  const v = country.trim();
  const hit = findCountry(v);
  return hit ? [...new Set([v, hit.en, ...hit.aliases])] : [v];
}

/** "Riyadh, Saudi Arabia" — omits the country for local jobs. */
export function jobPlace(job: Pick<Job, "location" | "country">): string {
  if (!job.country || job.country === "Pakistan") return job.location;
  return job.location.toLowerCase().includes(job.country.toLowerCase()) ? job.location : `${job.location}, ${job.country}`;
}

/** Build a /jobs URL from filter values, omitting empties. */
export function jobsHref(params: Record<string, string | number | undefined | null>): string {
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v === undefined || v === null || v === "" || (k === "page" && Number(v) <= 1)) continue;
    qs.set(k, String(v));
  }
  const s = qs.toString();
  return s ? `/jobs?${s}` : "/jobs";
}
