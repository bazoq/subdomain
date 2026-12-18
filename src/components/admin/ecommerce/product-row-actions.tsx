"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useToast } from "@/components/ui/toast";
import { toggleProductFlag } from "@/modules/ecommerce/actions";
import { cn } from "@/lib/utils";

/**
 * Quick active / featured toggle for the products table: a compact role="switch" button whose accessible name is
 * `label` ("Active: Damascus Katana"); the visible text is hidden when `srOnlyLabel` is set.
 */
export function ProductFlagToggle({ id, flag, value, label, srOnlyLabel }: { id: string; flag: "isActive" | "isFeatured"; value: boolean; label?: string; srOnlyLabel?: boolean }) {
  const router = useRouter();
  const toast = useToast();
  const [busy, setBusy] = React.useState(false);
  const [on, setOn] = React.useState(value);
  const [prev, setPrev] = React.useState(value);
  if (prev !== value) {
    // server value changed (router.refresh): follow it
    setPrev(value);
    setOn(value);
  }
  const name = label ?? (flag === "isActive" ? "Active" : "Featured");
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={srOnlyLabel ? name : undefined}
      disabled={busy}
      onClick={async () => {
        const next = !on;
        setOn(next);
        setBusy(true);
        const res = await toggleProductFlag(id, flag, next);
        setBusy(false);
        if (res.ok) {
          toast.push("success", res.message ?? "Updated");
          router.refresh();
        } else {
          setOn(!next);
          toast.push("error", res.message);
        }
      }}
      className="inline-flex min-h-10 items-center gap-2 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 disabled:opacity-60"
    >
      <span className={cn("relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition", on ? "bg-brand-600" : "bg-slate-300")} aria-hidden="true">
        <span className={cn("absolute h-5 w-5 rounded-full bg-white shadow transition", on ? "start-[1.375rem]" : "start-0.5")} />
      </span>
      {!srOnlyLabel && label ? <span className="text-sm text-slate-700">{label}</span> : null}
    </button>
  );
}
