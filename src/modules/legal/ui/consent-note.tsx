import * as React from "react";
import Link from "next/link";
import { ExternalLink } from "lucide-react";
import type { Lang } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { POLICY_SLUGS, policyPath, policyShortTitle, type PolicySlug } from "../meta";

/*
 * Client-safe (no hooks, no server imports): rendered inside the client checkout form and in server components.
 * Links are root-relative; the visitor's language comes from the `sf_lang` cookie, so the policy opens in the
 * language of the checkout.
 */

const NEW_TAB: Record<Lang, string> = { en: "(opens in new tab)", ur: "(نئے ٹیب میں کھلتا ہے)" };

/** Keeps the contract order (terms, privacy, returns, shipping, disclaimer) and drops unknown values. */
function ordered(policies?: readonly PolicySlug[]): PolicySlug[] {
  return policies ? POLICY_SLUGS.filter((s) => policies.includes(s)) : [...POLICY_SLUGS];
}

/** "A, B, C and D" / "A، B، C اور D". */
function joinList(parts: React.ReactNode[], lang: Lang): React.ReactNode[] {
  const comma = lang === "ur" ? "، " : ", ";
  const and = lang === "ur" ? " اور " : " and ";
  return parts.flatMap((part, i) => (i === 0 ? [part] : [i === parts.length - 1 ? and : comma, part]));
}

function NewTabLink({ slug, lang }: { slug: PolicySlug; lang: Lang }) {
  return (
    <a href={policyPath(slug)} target="_blank" rel="noopener" className="font-medium text-t-fg underline underline-offset-2 hover:no-underline">
      {policyShortTitle(slug, lang)}
      <ExternalLink aria-hidden="true" className="ms-0.5 inline size-3 align-[-0.1em] rtl:-scale-x-100" />
      <span className="sr-only"> {NEW_TAB[lang]}</span>
    </a>
  );
}

/**
 * Checkout consent line (R16): "By placing this order you agree to our Terms & Conditions, Privacy Policy, Returns
 * Policy, Shipping Policy and Product Use Disclaimer", each linking its /policies page in a new tab so the cart is not
 * lost. Pass `policies` (from `enabledPolicies(tc)` on the server) to leave out policies the store has switched off;
 * by default all five are linked.
 */
export function LegalConsentNote({ lang, className, policies }: { lang: Lang; className?: string; policies?: readonly PolicySlug[] }) {
  const list = ordered(policies);
  if (!list.length) return null;
  const links = joinList(
    list.map((slug) => <NewTabLink key={slug} slug={slug} lang={lang} />),
    lang,
  );
  return (
    <p className={cn("text-sm leading-relaxed text-t-muted-fg rtl:leading-loose", className)} data-legal-consent="">
      {lang === "ur" ? (
        <>
          یہ آرڈر دے کر آپ ہماری {links} سے اتفاق کرتے ہیں۔
        </>
      ) : (
        <>By placing this order you agree to our {links}.</>
      )}
    </p>
  );
}

/**
 * The published policies as a plain list of links (footer and other link rows). Each link is at least 24px tall.
 * `policies` defaults to all five.
 */
export function PolicyLinks({
  lang,
  policies,
  className,
  linkClassName,
}: {
  lang: Lang;
  policies?: readonly PolicySlug[];
  className?: string;
  linkClassName?: string;
}) {
  const list = ordered(policies);
  if (!list.length) return null;
  return (
    <ul className={cn("flex flex-wrap items-center gap-x-5 gap-y-1", className)}>
      {list.map((slug) => (
        <li key={slug}>
          <Link href={policyPath(slug)} prefetch={false} className={cn("inline-flex min-h-6 items-center py-1 hover:underline", linkClassName)}>
            {policyShortTitle(slug, lang)}
          </Link>
        </li>
      ))}
    </ul>
  );
}
