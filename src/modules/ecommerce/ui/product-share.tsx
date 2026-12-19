"use client";

import * as React from "react";
import { Check, Link2, Share2 } from "lucide-react";
import { t, type Lang } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { sui } from "./strings";

const noSubscribe = () => () => {};
/** The device share sheet (phones, Windows, macOS Safari); absent on most desktop browsers. */
const canShareNow = () => typeof navigator !== "undefined" && typeof navigator.share === "function";
const serverCanShare = () => false;

const chip =
  "inline-flex min-h-9 items-center gap-1.5 rounded-full border border-t-border bg-t-bg px-3 text-sm font-medium transition hover:border-t-primary hover:text-t-primary";

/** Copies `text`: the Clipboard API, else the old selection copy (older in-app browsers). */
async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try {
      ok = document.execCommand("copy");
    } catch {
      ok = false;
    }
    ta.remove();
    return ok;
  }
}

/**
 * "Share" row on the product page: WhatsApp (how most customers in Pakistan pass a product on), copy link, and the
 * device share sheet where the browser has one. `url` is the product's canonical URL in the page language.
 */
export function ProductShare({ url, title, lang, className }: { url: string; title: string; lang: Lang; className?: string }) {
  const canShare = React.useSyncExternalStore(noSubscribe, canShareNow, serverCanShare);
  const [copied, setCopied] = React.useState<"ok" | "fail" | null>(null);
  const timer = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  React.useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );
  const wa = `https://wa.me/?text=${encodeURIComponent(`${title}\n${url}`)}`;

  async function onCopy() {
    const ok = await copyText(url);
    setCopied(ok ? "ok" : "fail");
    if (timer.current) clearTimeout(timer.current);
    if (ok) timer.current = setTimeout(() => setCopied(null), 3000);
  }

  return (
    <div className={cn("flex flex-wrap items-center gap-2", className)}>
      <span className="text-sm text-t-muted-fg">{t(sui.share, lang)}</span>
      <a href={wa} target="_blank" rel="noopener noreferrer" aria-label={t(sui.shareWhatsApp, lang)} className={chip}>
        <svg viewBox="0 0 32 32" className="size-4 text-[#1da851]" fill="currentColor" aria-hidden="true" focusable="false">
          <path d="M16 3C9.4 3 4 8.4 4 15c0 2.4.7 4.6 2 6.5L4 29l7.7-2c1.8 1 3.9 1.5 6 1.5 6.6 0 12-5.4 12-12S22.6 3 16 3zm0 22c-1.9 0-3.7-.5-5.2-1.5l-.4-.2-4.6 1.2 1.2-4.4-.3-.4C5.6 18.2 5 16.6 5 15 5 9 10 4 16 4s11 5 11 11-5 10-11 10zm5.6-7.4c-.3-.2-1.8-.9-2.1-1-.3-.1-.5-.2-.7.2s-.8 1-1 1.2c-.2.2-.4.2-.7.1-.3-.2-1.3-.5-2.5-1.5-.9-.8-1.5-1.8-1.7-2.1-.2-.3 0-.5.1-.6l.5-.6c.2-.2.2-.3.3-.5.1-.2.1-.4 0-.5-.1-.2-.7-1.7-1-2.3-.3-.6-.5-.5-.7-.5h-.6c-.2 0-.5.1-.8.4-.3.3-1 1-1 2.5s1.1 2.9 1.2 3.1c.2.2 2.1 3.2 5.1 4.5.7.3 1.3.5 1.7.6.7.2 1.4.2 1.9.1.6-.1 1.8-.7 2-1.4.2-.7.2-1.3.2-1.4-.1-.2-.3-.3-.6-.4z" />
        </svg>
        {/* the visible name is part of the accessible name ("Share on WhatsApp" / "واٹس ایپ پر شیئر کریں") */}
        {t(sui.whatsapp, lang)}
      </a>
      <button type="button" onClick={() => void onCopy()} className={chip}>
        {copied === "ok" ? <Check className="size-4 text-emerald-600" /> : <Link2 className="size-4" />}
        {copied === "ok" ? t(sui.linkCopied, lang) : t(sui.copyLink, lang)}
      </button>
      {canShare ? (
        <button
          type="button"
          onClick={() => {
            // the visitor closing the sheet rejects the promise: nothing to report
            navigator.share({ title, url }).catch(() => undefined);
          }}
          className={chip}
        >
          <Share2 className="size-4" />
          {t(sui.shareMore, lang)}
        </button>
      ) : null}
      {/* announces the copy; when copying is blocked, shows the link so it can be selected by hand */}
      <p role="status" className={cn("basis-full text-xs", copied === "fail" ? "text-t-muted-fg" : "sr-only")}>
        {copied === "ok" ? t(sui.linkCopied, lang) : copied === "fail" ? (
          <>
            {t(sui.copyFailed, lang)} <bdi className="select-all break-all">{url}</bdi>
          </>
        ) : null}
      </p>
    </div>
  );
}
