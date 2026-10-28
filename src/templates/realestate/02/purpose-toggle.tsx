"use client";

/**
 * realestate-02 header Buy / Rent toggle. It is a real toggle: the option matching the listing page's
 * ?purpose= filter is highlighted and marked aria-current, so visitors see which list they are on.
 */
import * as React from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { cn } from "@/lib/utils";

type Props = { label: string; buy: string; rent: string };

// The pill clips its children (overflow-hidden), which also clipped the global 2px-offset focus outline down to a
// thin line between the two options: draw the keyboard focus ring inside each option instead (`!`: the global focus
// rule is unlayered, so a plain utility loses to it; bg-t-primary already switches the ring to the light ink).
const base = "px-3 py-1.5 transition focus-visible:-outline-offset-4!";
const idle = "hover:bg-t-muted hover:text-t-primary";
const on = "bg-t-primary text-t-primary-fg";

function Options({ buy, rent, active }: Omit<Props, "label"> & { active: string | null }) {
  return (
    <>
      <Link href="/properties?purpose=SALE" aria-current={active === "SALE" ? "page" : undefined} className={cn(base, active === "SALE" ? on : idle)}>
        {buy}
      </Link>
      <Link href="/properties?purpose=RENT" aria-current={active === "RENT" ? "page" : undefined} className={cn(base, "border-s border-t-border", active === "RENT" ? on : idle)}>
        {rent}
      </Link>
    </>
  );
}

function ActiveOptions(props: Omit<Props, "label">) {
  const pathname = usePathname();
  const purpose = useSearchParams()?.get("purpose")?.toUpperCase() ?? null;
  return <Options {...props} active={pathname === "/properties" ? purpose : null} />;
}

export function PurposeToggle({ label, buy, rent }: Props) {
  return (
    <div className="hidden overflow-hidden rounded-full border border-t-border text-xs font-semibold sm:flex" role="group" aria-label={label}>
      {/* useSearchParams needs a Suspense boundary; the fallback is the same toggle without a highlight */}
      <React.Suspense fallback={<Options buy={buy} rent={rent} active={null} />}>
        <ActiveOptions buy={buy} rent={rent} />
      </React.Suspense>
    </div>
  );
}
