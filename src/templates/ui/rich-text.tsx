import * as React from "react";
import type { Lang, LocalizedString } from "@/lib/i18n";
import { t } from "@/lib/i18n";
import { cn, safeLinkHref } from "@/lib/utils";

/*
 * Client-safe: Client Components import RichText / opensNewTab from here, never from the `@/templates/ui`
 * barrel (that one looks icons up by name, which ships the whole lucide set to the browser).
 */

/** True for links that should open in a new tab (http(s) only — tel:/mailto: must stay in-tab). */
export function opensNewTab(href: string) {
  return /^https?:\/\//i.test(href);
}

/* ---------- lightweight rich text (plain / simple markdown) ---------- */
/**
 * Renders a small markdown subset as React elements: paragraphs (blank line), line breaks,
 * `## h2` / `### h3`, `- ` / `* ` bullet lists, `1. ` numbered lists, `**bold**`, `*italic*`
 * and `[label](href)`. Links use the scheme allowlist; unsafe hrefs render as plain text.
 */
export function RichText({ value, lang, className }: { value: LocalizedString | string | null | undefined; lang: Lang; className?: string }) {
  const text = t(value, lang).replace(/\r\n?/g, "\n");
  if (!text.trim()) return null;
  const blocks = text.split(/\n{2,}/).filter((b) => b.trim());
  return (
    <div className={cn("t-prose", className)}>
      {blocks.map((b, i) => {
        const lines = b.split("\n").filter((l) => l.trim());
        if (lines.length && lines.every((l) => /^\s*[-*•] /.test(l))) {
          return (
            <ul key={i}>
              {lines.map((l, j) => (
                <li key={j}>{inline(l.replace(/^\s*[-*•] /, ""))}</li>
              ))}
            </ul>
          );
        }
        if (lines.length && lines.every((l) => /^\s*\d+[.)] /.test(l))) {
          return (
            <ol key={i}>
              {lines.map((l, j) => (
                <li key={j}>{inline(l.replace(/^\s*\d+[.)] /, ""))}</li>
              ))}
            </ol>
          );
        }
        if (/^### /.test(b)) return <h3 key={i}>{inline(b.slice(4))}</h3>;
        if (/^## /.test(b)) return <h2 key={i}>{inline(b.slice(3))}</h2>;
        if (/^> /.test(b)) return <blockquote key={i}>{inline(b.replace(/^> ?/gm, ""))}</blockquote>;
        return (
          <p key={i}>
            {lines.map((l, j) => (
              <React.Fragment key={j}>
                {inline(l)}
                {j < lines.length - 1 ? <br /> : null}
              </React.Fragment>
            ))}
          </p>
        );
      })}
    </div>
  );
}

const INLINE_RE = /(\*\*[^*\n]+\*\*)|(\*[^*\n]+\*)|(\[[^\]\n]+\]\([^)\s]+\))/g;

function inline(s: string): React.ReactNode {
  const parts: React.ReactNode[] = [];
  let last = 0;
  let m: RegExpExecArray | null;
  let k = 0;
  INLINE_RE.lastIndex = 0;
  while ((m = INLINE_RE.exec(s))) {
    if (m.index > last) parts.push(s.slice(last, m.index));
    if (m[1]) parts.push(<strong key={k++}>{m[1].slice(2, -2)}</strong>);
    else if (m[2]) parts.push(<em key={k++}>{m[2].slice(1, -1)}</em>);
    else if (m[3]) {
      const mm = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(m[3]);
      const label = mm?.[1] ?? m[3];
      const safe = mm ? safeLinkHref(mm[2]) : null;
      if (!safe) parts.push(<React.Fragment key={k++}>{label}</React.Fragment>);
      else {
        const blank = safe.external && opensNewTab(safe.href);
        parts.push(
          <a key={k++} href={safe.href} target={blank ? "_blank" : undefined} rel={blank ? "noopener noreferrer" : undefined}>
            {label}
          </a>,
        );
      }
    }
    last = m.index + m[0].length;
  }
  if (last < s.length) parts.push(s.slice(last));
  return parts;
}
