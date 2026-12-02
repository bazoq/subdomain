"use client";

import { useId } from "react";
import type { Lang } from "@/lib/i18n";
import { useUrlSearch } from "@/lib/use-url-search";

/**
 * `?country=` on a visa service page (travel-08's hero card: "Select a country → Check visa requirements"). The page
 * is ISR-cached, so the query is read here on the client: nothing renders on the server or during hydration.
 */
function useCountry(): string {
  const search = useUrlSearch();
  return (search ? new URLSearchParams(search).get("country") : null)?.trim().slice(0, 80) ?? "";
}

/** "Requirements for: Saudi Arabia" under the documents heading. */
export function VisaCountryNote({ lang }: { lang: Lang }) {
  const country = useCountry();
  if (!country) return null;
  return (
    <p className="mt-1 text-sm text-t-muted-fg rtl:leading-loose">
      {lang === "ur" ? "ضروریات برائے: " : "Requirements for: "}
      <strong className="font-semibold text-t-fg">
        <bdi>{country}</bdi>
      </strong>
    </p>
  );
}

/** Country field of the visa enquiry form (`extra.country` on the lead), pre-filled from `?country=`. */
export function VisaCountryField({ lang }: { lang: Lang }) {
  const country = useCountry();
  const id = useId();
  const label = lang === "ur" ? "ملک" : "Country";
  return (
    <div>
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      {/* keyed by the query, so the value read after hydration becomes the default */}
      <input
        key={country}
        id={id}
        name="x_country"
        dir="auto"
        maxLength={80}
        autoComplete="country-name"
        defaultValue={country}
        placeholder={lang === "ur" ? "ملک (مثلاً سعودی عرب)" : "Country (e.g. Saudi Arabia)"}
        className="t-input"
      />
    </div>
  );
}
