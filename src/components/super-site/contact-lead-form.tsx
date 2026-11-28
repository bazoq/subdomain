"use client";

import { pricing } from "@/config/brand";
import { getCategory } from "@/lib/categories";
import { useUrlSearch } from "@/lib/use-url-search";
import { LeadForm } from "@/components/super-site/lead-form";

/**
 * The contact page's lead form, pre-filled from `?category=<key>` and `?plan=<key>` (links from the pricing and
 * template pages). Read on the client so /contact stays a static page; the form re-mounts once with the
 * pre-filled values (uncontrolled inputs only read `defaultValue` on mount). Unknown keys are ignored.
 */
export function ContactLeadForm({ className }: { className?: string }) {
  const search = useUrlSearch();
  const params = new URLSearchParams(search ?? "");
  const rawCategory = params.get("category");
  const category = rawCategory && getCategory(rawCategory) ? rawCategory : undefined;
  const plan = pricing.plans.find((p) => p.key === params.get("plan"));
  const prefilled = Boolean(category || plan);

  return (
    <LeadForm
      key={prefilled ? "prefilled" : "plain"}
      className={className}
      defaultCategory={category}
      source={plan ? `contact:${plan.key}` : "contact"}
      defaultMessage={plan ? `I am interested in the ${plan.name} plan.` : undefined}
    />
  );
}
