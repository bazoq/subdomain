import type { LocalizedString } from "@/lib/i18n";

/**
 * Header / hero CTA. Kept out of the "use client" header module: a plain object exported from a client
 * module reaches server components as a client reference, so the hero button rendered with no label.
 */
export const HEADER_CTA: { label: LocalizedString; href: string } = {
  label: { en: "Check visa requirements", ur: "ویزا تقاضے دیکھیں" },
  href: "/services",
};
