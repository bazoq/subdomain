import * as React from "react";
import Link from "next/link";
import { htmlLang, dirFor, type Lang } from "@/lib/i18n";
import { cn, formatPKR, whatsappLink } from "@/lib/utils";
import type { ShippingZoneDTO } from "@/modules/ecommerce/types";
import { cityLabel, etaDaysLabel } from "@/modules/ecommerce/ui/strings";
import { isPolicySlug, policyPath, policyShortTitle, type PolicySlug } from "../meta";
import type { Inline, RBlock, ResolvedPolicy } from "../resolve";

/*
 * Body of a /policies/<slug> page: table of contents + the policy text (one h2 per section, h3 sub-headings) in a
 * readable measure, the delivery-zones table on the shipping page, links to the other policies, and print styles.
 * The page's h1 comes from the shared PageHero.
 */

const L = {
  toc: { en: "On this page", ur: "اس صفحے پر" },
  other: { en: "Other policies", ur: "دیگر پالیسیاں" },
  englishOnly: { en: "", ur: "یہ پالیسی اس وقت صرف انگریزی میں دستیاب ہے۔" },
  urduOnly: { en: "This policy is currently available in Urdu only.", ur: "" },
  newTab: { en: "(opens in new tab)", ur: "(نئے ٹیب میں کھلتا ہے)" },
  area: { en: "Area", ur: "علاقہ" },
  time: { en: "Delivery time", ur: "ڈیلیوری کا وقت" },
  charge: { en: "Delivery charge", ur: "ڈیلیوری چارج" },
  zonesCaption: { en: "Delivery areas, times and charges", ur: "ڈیلیوری کے علاقے، اوقات اور چارجز" },
  freeAbove: { en: "free on orders of {amount} or more", ur: "{amount} یا زائد کے آرڈر پر مفت" },
  free: { en: "Free", ur: "مفت" },
  more: { en: "and {n} more", ur: "اور مزید {n}" },
} as const;

const fill = (s: string, vars: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? ""));

interface RenderCtx {
  lang: Lang;
  enabled: readonly PolicySlug[];
  zones: ShippingZoneDTO[];
}

/** A link to a policy the store has switched off renders as plain text (never a link to a 404). */
function policyLinkAllowed(href: string, enabled: readonly PolicySlug[]): boolean {
  const m = /^\/policies\/([a-z-]+)(?:[#?].*)?$/.exec(href);
  if (!m) return true;
  return isPolicySlug(m[1]) && enabled.includes(m[1]);
}

function renderInline(nodes: Inline[], rc: RenderCtx, inLink = false): React.ReactNode[] {
  return nodes.map((n, i) => {
    switch (n.k) {
      case "text":
        return <React.Fragment key={i}>{n.v}</React.Fragment>;
      case "br":
        return <br key={i} />;
      case "strong":
        return <strong key={i}>{renderInline(n.c, rc, inLink)}</strong>;
      case "link": {
        const children = renderInline(n.c, rc, true);
        if (inLink) return <React.Fragment key={i}>{children}</React.Fragment>;
        if (!n.external) {
          if (!policyLinkAllowed(n.href, rc.enabled)) return <React.Fragment key={i}>{children}</React.Fragment>;
          return (
            <Link key={i} href={n.href} prefetch={false}>
              {children}
            </Link>
          );
        }
        const web = /^https?:/i.test(n.href);
        return (
          <a key={i} href={n.href} {...(web ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
            {children}
            {web ? <span className="sr-only"> {L.newTab[rc.lang]}</span> : null}
          </a>
        );
      }
      case "token": {
        if (inLink) return <bdi key={i}>{n.v}</bdi>;
        if (n.key === "email") {
          return (
            <a key={i} href={`mailto:${n.v}`}>
              <bdi dir="ltr">{n.v}</bdi>
            </a>
          );
        }
        if (n.key === "phone") {
          return (
            <a key={i} href={`tel:${n.v.replace(/[^\d+]/g, "")}`}>
              <bdi dir="ltr">{n.v}</bdi>
            </a>
          );
        }
        if (n.key === "whatsapp") {
          return (
            <a key={i} href={whatsappLink(n.v)} target="_blank" rel="noopener noreferrer">
              <bdi dir="ltr">{n.v}</bdi>
              <span className="sr-only"> {L.newTab[rc.lang]}</span>
            </a>
          );
        }
        if (n.key === "domain") return <bdi key={i} dir="ltr">{n.v}</bdi>;
        return <bdi key={i}>{n.v}</bdi>;
      }
    }
  });
}

function ZonesTable({ zones, lang }: { zones: ShippingZoneDTO[]; lang: Lang }) {
  if (!zones.length) return null;
  return (
    <table className="my-5 w-full border-collapse text-start text-sm">
      <caption className="sr-only">{L.zonesCaption[lang]}</caption>
      <thead>
        <tr className="border-b-2 border-t-border">
          <th scope="col" className="py-2 pe-3 text-start font-semibold">{L.area[lang]}</th>
          <th scope="col" className="py-2 pe-3 text-start font-semibold">{L.time[lang]}</th>
          <th scope="col" className="py-2 text-start font-semibold">{L.charge[lang]}</th>
        </tr>
      </thead>
      <tbody>
        {zones.map((z) => {
          const cities = z.cities.slice(0, 12).map((c) => cityLabel(c, lang));
          const extra = z.cities.length - cities.length;
          return (
            <tr key={z.id} className="border-b border-t-border align-top">
              <th scope="row" className="py-2.5 pe-3 text-start font-medium">
                <bdi>{cityLabel(z.name, lang)}</bdi>
                {cities.length > 1 || (cities.length === 1 && cities[0] !== cityLabel(z.name, lang)) ? (
                  <span className="mt-0.5 block text-xs font-normal text-t-muted-fg">
                    {cities.join(lang === "ur" ? "، " : ", ")}
                    {extra > 0 ? ` ${fill(L.more[lang], { n: extra })}` : ""}
                  </span>
                ) : null}
              </th>
              <td className="py-2.5 pe-3">{z.etaDays ? etaDaysLabel(z.etaDays, lang) : "—"}</td>
              <td className="py-2.5">
                {z.fee > 0 ? formatPKR(z.fee, { lang }) : L.free[lang]}
                {z.fee > 0 && z.freeAbove ? (
                  <span className="mt-0.5 block text-xs text-t-muted-fg">{fill(L.freeAbove[lang], { amount: formatPKR(z.freeAbove, { lang }) })}</span>
                ) : null}
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

function Blocks({ blocks, rc }: { blocks: RBlock[]; rc: RenderCtx }) {
  return (
    <>
      {blocks.map((b, i) => {
        if (b.k === "zones") return <ZonesTable key={i} zones={rc.zones} lang={rc.lang} />;
        if (b.k === "p") return <p key={i}>{renderInline(b.c, rc)}</p>;
        if (b.k === "h3") return <h3 key={i}>{renderInline(b.c, rc)}</h3>;
        const List = b.k;
        return (
          <List key={i}>
            {b.items.map((item, j) => (
              <li key={j}>{renderInline(item, rc)}</li>
            ))}
          </List>
        );
      })}
    </>
  );
}

/* Print: only the policy text (no site header / footer / floating buttons / table of contents), black on white. */
const PRINT_CSS = `@media print{
header:not([data-policy-doc] header),footer:not([data-policy-doc] footer),[data-policy-noprint],.t-fab{display:none!important}
[data-policy-doc]{display:block!important;max-width:none!important;padding:0!important}
[data-policy-doc] h2,[data-policy-doc] h3{break-after:avoid}
[data-policy-doc] li,[data-policy-doc] tr{break-inside:avoid}
[data-policy-doc] a{color:inherit!important}
}`;

export function PolicyDocument({
  policy,
  enabled,
  zones = [],
}: {
  policy: ResolvedPolicy;
  /** published policies (links to the others; links to unpublished ones render as text) */
  enabled: readonly PolicySlug[];
  zones?: ShippingZoneDTO[];
}) {
  const { lang, contentLang } = policy;
  const rc: RenderCtx = { lang: contentLang, enabled, zones };
  const foreign = contentLang !== lang;
  const note = foreign ? (lang === "ur" ? L.englishOnly.ur : L.urduOnly.en) : "";
  const others = enabled.filter((s) => s !== policy.slug);
  const ur = contentLang === "ur";

  return (
    <section className="py-10 sm:py-14 print:py-0" data-policy-doc="">
      <style>{PRINT_CSS}</style>
      <div className="t-container grid gap-10 lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-14">
        {policy.sections.length > 1 ? (
          <nav aria-labelledby="policy-toc-title" data-policy-noprint="" className="lg:sticky lg:top-24 lg:self-start">
            <h2 id="policy-toc-title" className="font-heading text-sm font-bold uppercase tracking-wider text-t-muted-fg rtl:text-base rtl:normal-case rtl:tracking-normal">
              {L.toc[lang]}
            </h2>
            <ol
              lang={foreign ? htmlLang(contentLang) : undefined}
              dir={foreign ? dirFor(contentLang) : undefined}
              className={cn("mt-3 list-decimal space-y-1 border-s border-t-border ps-8 text-sm marker:text-t-muted-fg", ur && "leading-loose")}
            >
              {policy.sections.map((s) => (
                <li key={s.id}>
                  <a href={`#${s.id}`} className="inline-flex min-h-6 items-center py-0.5 text-t-muted-fg hover:text-t-fg hover:underline">
                    {s.titleText}
                  </a>
                </li>
              ))}
            </ol>
          </nav>
        ) : (
          <div aria-hidden="true" className="hidden lg:block" />
        )}

        <div className="min-w-0">
          {note ? (
            <p className="mb-6 max-w-prose rounded-md border border-t-border bg-t-muted px-4 py-3 text-sm" data-policy-noprint="">
              {note}
            </p>
          ) : null}
          <div
            lang={foreign ? htmlLang(contentLang) : undefined}
            dir={foreign ? dirFor(contentLang) : undefined}
            className={cn(
              "t-prose max-w-prose text-base text-t-fg sm:text-[1.0625rem]",
              ur ? "leading-[2.1] [&_h2]:leading-[1.9] [&_h3]:leading-[1.9]" : "leading-relaxed",
              "[&_h2]:mt-0 [&_h2]:text-xl sm:[&_h2]:text-2xl [&_h3]:text-lg [&_li]:my-1.5 [&_section+section]:mt-10",
            )}
          >
            {policy.intro.length ? (
              <div className="mb-10">
                <Blocks blocks={policy.intro} rc={rc} />
              </div>
            ) : null}
            {policy.sections.map((s, i) => (
              <section key={s.id} id={s.id} aria-labelledby={`${s.id}-title`} className="scroll-mt-28">
                <h2 id={`${s.id}-title`}>
                  <span className="text-t-muted-fg">{i + 1}.</span> {renderInline(s.title, rc)}
                </h2>
                <Blocks blocks={s.blocks} rc={rc} />
              </section>
            ))}
          </div>

          {others.length ? (
            <nav aria-labelledby="policy-others-title" data-policy-noprint="" className="mt-14 max-w-prose border-t border-t-border pt-6">
              <h2 id="policy-others-title" className="font-heading text-base font-bold">
                {L.other[lang]}
              </h2>
              <ul className="mt-2 flex flex-wrap gap-x-6 gap-y-1 text-sm">
                {others.map((s) => (
                  <li key={s}>
                    <Link href={policyPath(s)} prefetch={false} className="inline-flex min-h-8 items-center text-t-primary-ink underline underline-offset-2 hover:no-underline">
                      {policyShortTitle(s, lang)}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ) : null}
        </div>
      </div>
    </section>
  );
}
