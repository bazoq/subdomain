"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, Check, Copy, KeyRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, Input, PasswordInput } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import { cn } from "@/lib/utils";
import { SETTINGS_MESSAGES, type TenantSettings } from "@/lib/tenant-settings";
import { normalizeMarketingId, splitAdsConversion, type MarketingIdField } from "../ids";
import { saveMarketingSettings } from "../actions";
import { MARKETING_TEXT } from "../admin-text";
import type { MarketingAdminState } from "../admin";
import type { MarketingTokenKind, TokenState } from "../secrets";

type Marketing = TenantSettings["marketing"];
type TokenAction = { action: "keep" } | { action: "remove" } | { action: "set"; value: string };
type Errors = Record<string, string>;

const FIELD_MESSAGE: Record<MarketingIdField, string> = {
  ga4Id: SETTINGS_MESSAGES.ga4Id,
  gtmId: SETTINGS_MESSAGES.gtmId,
  adsId: SETTINGS_MESSAGES.adsId,
  adsPurchaseLabel: SETTINGS_MESSAGES.adsLabel,
  metaPixelId: SETTINGS_MESSAGES.metaPixelId,
  tiktokPixelId: SETTINGS_MESSAGES.tiktokPixelId,
  googleVerification: SETTINGS_MESSAGES.verificationCode,
  facebookVerification: SETTINGS_MESSAGES.verificationCode,
  tiktokVerification: SETTINGS_MESSAGES.verificationCode,
  bingVerification: SETTINGS_MESSAGES.bingVerification,
};

function validate(m: Marketing, tokens: Record<MarketingTokenKind, TokenAction>, keyConfigured: boolean): Errors {
  const e: Errors = {};
  for (const field of Object.keys(FIELD_MESSAGE) as MarketingIdField[]) {
    const v = (m[field] ?? "").trim();
    if (!v) continue;
    const ok = field === "adsId" ? normalizeMarketingId("adsId", v) || splitAdsConversion(v) : normalizeMarketingId(field, v);
    if (!ok) e[field] = FIELD_MESSAGE[field];
  }
  if ((m.adsPurchaseLabel ?? "").trim() && !(m.adsId ?? "").trim()) e.adsId = SETTINGS_MESSAGES.adsLabelNeedsId;
  for (const kind of ["metaCapi", "tiktokEvents"] as const) {
    const a = tokens[kind];
    if (a.action !== "set") continue;
    if (!keyConfigured) e[kind] = MARKETING_TEXT.noKey;
    else if (!/^[A-Za-z0-9_\-.|=+/]{20,1024}$/.test(a.value.trim())) e[kind] = MARKETING_TEXT.tokenFormat;
    else if (!(kind === "metaCapi" ? m.metaPixelId : m.tiktokPixelId)?.trim()) e[kind] = kind === "metaCapi" ? MARKETING_TEXT.tokenNeedsMetaPixel : MARKETING_TEXT.tokenNeedsTikTokPixel;
  }
  return e;
}

function Section({ title, description, children }: { title: string; description?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="space-y-4 border-t border-slate-100 pt-5 first:border-t-0 first:pt-0">
      <div>
        <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
        {description ? <p className="mt-1 text-sm text-slate-500">{description}</p> : null}
      </div>
      {children}
    </section>
  );
}

function CopyField({ label, value }: { label: string; value: string }) {
  const [copied, setCopied] = React.useState(false);
  const id = React.useId();
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-xs font-medium text-slate-600">
        {label}
      </label>
      <div className="flex gap-2">
        <Input id={id} readOnly value={value} onFocus={(e) => e.currentTarget.select()} className="font-mono text-xs" />
        <Button
          type="button"
          variant="outline"
          className="shrink-0"
          aria-label={`Copy ${label} URL`}
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(value);
              setCopied(true);
              setTimeout(() => setCopied(false), 2000);
            } catch {
              /* clipboard blocked: the field is selectable */
            }
          }}
        >
          {copied ? <Check className="size-4" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}
          <span className="ml-1">{copied ? "Copied" : "Copy"}</span>
        </Button>
      </div>
    </div>
  );
}

function TokenField({
  kind,
  label,
  help,
  state,
  action,
  onAction,
  error,
  keyConfigured,
  canEdit,
}: {
  kind: MarketingTokenKind;
  label: string;
  help: React.ReactNode;
  state: TokenState;
  action: TokenAction;
  onAction: (a: TokenAction) => void;
  error?: string;
  keyConfigured: boolean;
  canEdit: boolean;
}) {
  const [editing, setEditing] = React.useState(state.status !== "set");
  const disabled = !keyConfigured || !canEdit;
  const updated = state.updatedAt ? new Date(state.updatedAt).toLocaleDateString("en-PK", { day: "numeric", month: "short", year: "numeric" }) : null;
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <KeyRound className="size-4 text-slate-400" aria-hidden="true" />
        <span className="font-medium text-slate-800">{label}</span>
        {action.action === "remove" ? (
          <span className="rounded bg-red-50 px-2 py-0.5 text-xs font-medium text-red-700">Will be removed when you save</span>
        ) : state.status === "set" ? (
          <span className="rounded bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700">
            Set {state.hint ? `· ${state.hint}` : ""} {updated ? `· ${updated}` : ""}
          </span>
        ) : state.status === "unreadable" ? (
          <span className="rounded bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-800">Needs re-entry (saved with another key)</span>
        ) : (
          <span className="rounded bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">Not set</span>
        )}
      </div>
      {!keyConfigured ? (
        <p className="flex items-start gap-2 rounded-lg bg-amber-50 p-3 text-xs text-amber-900">
          <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <span>{MARKETING_TEXT.noKey}</span>
        </p>
      ) : !canEdit ? (
        <p className="text-xs text-slate-500">Only the owner or an admin can change server tokens.</p>
      ) : null}
      {editing && action.action !== "remove" ? (
        <Field label={`${label} (paste to ${state.status === "set" ? "replace" : "set"})`} hideLabel help={help} error={error}>
          <PasswordInput
            autoComplete="off"
            spellCheck={false}
            disabled={disabled}
            placeholder={state.status === "set" ? "Paste a new token to replace the saved one" : "Paste the access token"}
            value={action.action === "set" ? action.value : ""}
            onChange={(ev) => onAction(ev.target.value ? { action: "set", value: ev.target.value } : { action: "keep" })}
            data-token={kind}
          />
        </Field>
      ) : (
        <p className="text-xs text-slate-500">{help}</p>
      )}
      {state.status !== "unset" && canEdit ? (
        <div className="flex flex-wrap gap-2">
          {action.action === "remove" ? (
            <Button type="button" size="sm" variant="ghost" onClick={() => onAction({ action: "keep" })}>
              Undo remove
            </Button>
          ) : (
            <>
              {state.status === "set" ? (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={!keyConfigured}
                  onClick={() => {
                    if (editing) onAction({ action: "keep" });
                    setEditing((v) => !v);
                  }}
                >
                  {editing ? "Cancel replace" : "Replace"}
                </Button>
              ) : null}
              <Button type="button" size="sm" variant="ghost" className="text-red-700 hover:bg-red-50" onClick={() => onAction({ action: "remove" })}>
                Remove
              </Button>
            </>
          )}
        </div>
      ) : null}
      {error && !(editing && action.action !== "remove") ? <p className="text-xs font-medium text-red-600">{error}</p> : null}
    </div>
  );
}

/**
 * Settings › Marketing: tracking IDs (GA4, GTM, Google Ads + purchase label, Meta Pixel, TikTok Pixel), the two server
 * tokens (set · replace · remove; never shown again), cookie-consent mode, site-verification codes and product feed URLs.
 * Saves with its own action (src/modules/marketing/actions.ts).
 */
export function MarketingSettings({ initial, state: initialState, onSaved }: { initial: Marketing; state: MarketingAdminState; onSaved?: (m: Marketing) => void }) {
  const [m, setM] = React.useState<Marketing>(initial);
  const [tokenStates, setTokenStates] = React.useState(initialState.tokens);
  const [tokens, setTokens] = React.useState<Record<MarketingTokenKind, TokenAction>>({ metaCapi: { action: "keep" }, tiktokEvents: { action: "keep" } });
  const [errors, setErrors] = React.useState<Errors>({});
  const [saving, setSaving] = React.useState(false);
  const [dirty, setDirty] = React.useState(false);
  const [status, setStatus] = React.useState("");
  const [formKey, setFormKey] = React.useState(0);
  const toast = useToast();
  const router = useRouter();
  const formRef = React.useRef<HTMLFormElement>(null);

  React.useEffect(() => {
    if (!dirty) return;
    const handler = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [dirty]);

  const set = (patch: Partial<Marketing>) => {
    setM((prev) => ({ ...prev, ...patch }));
    setDirty(true);
    setErrors((e) => Object.fromEntries(Object.entries(e).filter(([k]) => !(k in patch))));
  };
  const setToken = (kind: MarketingTokenKind, a: TokenAction) => {
    setTokens((t) => ({ ...t, [kind]: a }));
    setDirty(true);
    setErrors((e) => Object.fromEntries(Object.entries(e).filter(([k]) => k !== kind)));
  };

  const idInput = (field: MarketingIdField, label: string, opts: { placeholder?: string; help?: React.ReactNode; upper?: boolean; inputMode?: React.HTMLAttributes<HTMLInputElement>["inputMode"] } = {}) => (
    <Field label={label} error={errors[field]} help={opts.help}>
      <Input
        value={m[field] ?? ""}
        placeholder={opts.placeholder}
        spellCheck={false}
        autoCapitalize={opts.upper ? "characters" : "none"}
        autoComplete="off"
        inputMode={opts.inputMode}
        onChange={(ev) => set({ [field]: ev.target.value } as Partial<Marketing>)}
        onBlur={() => {
          const v = (m[field] ?? "").trim();
          if (!v) return;
          if (field === "adsId") {
            const split = splitAdsConversion(v);
            if (split) return set({ adsId: split.adsId, adsPurchaseLabel: m.adsPurchaseLabel?.trim() ? m.adsPurchaseLabel : split.label });
          }
          const n = normalizeMarketingId(field, v);
          if (n && n !== v) set({ [field]: n } as Partial<Marketing>);
        }}
      />
    </Field>
  );

  async function save() {
    const clientErrors = validate(m, tokens, initialState.keyConfigured);
    if (Object.keys(clientErrors).length) {
      setErrors(clientErrors);
      const n = Object.keys(clientErrors).length;
      setStatus(`${n} field${n === 1 ? "" : "s"} need attention.`);
      toast.push("error", SETTINGS_MESSAGES.fixFields);
      requestAnimationFrame(() => formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());
      return;
    }
    setSaving(true);
    let res: Awaited<ReturnType<typeof saveMarketingSettings>>;
    try {
      res = await saveMarketingSettings({ marketing: m, tokens });
    } catch {
      res = { ok: false, message: MARKETING_TEXT.saveFailed };
    }
    setSaving(false);
    if (res.ok) {
      toast.push("success", res.message ?? "Saved");
      setStatus("Marketing saved.");
      setErrors({});
      setDirty(false);
      if (res.data) {
        setM(res.data.marketing);
        setTokenStates(res.data.tokens);
        onSaved?.(res.data.marketing);
      }
      setTokens({ metaCapi: { action: "keep" }, tiktokEvents: { action: "keep" } });
      setFormKey((k) => k + 1); // collapse token editors, clear pasted tokens from the DOM
      router.refresh();
    } else {
      setErrors(res.fieldErrors ?? {});
      setStatus(res.message);
      toast.push("error", res.message);
      requestAnimationFrame(() => formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());
    }
  }

  const errorCount = Object.keys(errors).length;
  const gtmAndGa = Boolean(m.gtmId?.trim() && (m.ga4Id?.trim() || m.adsId?.trim()));

  return (
    <form
      ref={formRef}
      noValidate
      onSubmit={(ev) => {
        ev.preventDefault();
        void save();
      }}
      className="space-y-5"
    >
      <div key={formKey} className="space-y-6 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <p className="text-sm text-slate-600">
          Tags load only on your public website (never in this admin), after the page is interactive, and — unless you choose “implied consent” below —
          only as far as each visitor allows in the cookie banner.
        </p>

        <Section title="Google" description="Analytics, Google Ads conversions and (optionally) Google Tag Manager.">
          <div className="grid gap-4 sm:grid-cols-2">
            {idInput("ga4Id", "GA4 Measurement ID", { placeholder: "G-XXXXXXXXXX", upper: true, help: "Google Analytics › Admin › Data streams › your web stream." })}
            {idInput("gtmId", "Google Tag Manager ID", { placeholder: "GTM-XXXXXXX", upper: true, help: "Optional. Tags inside the container must respect Consent Mode." })}
            {idInput("adsId", "Google Ads ID", { placeholder: "AW-123456789", upper: true, help: "Google Ads › Goals › Conversions › your purchase action › Tag setup." })}
            {idInput("adsPurchaseLabel", "Purchase conversion label", { placeholder: "AbCdEfGhIjK", help: "The part after the “/” in send_to “AW-…/label”. Pasting “AW-…/label” into the ID field fills both." })}
          </div>
          {gtmAndGa ? (
            <p className="flex items-start gap-2 rounded-lg bg-amber-50 p-3 text-xs text-amber-900">
              <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              Both Tag Manager and GA4/Ads IDs are set. If your container also has a GA4 or Ads tag, clear the ID here to avoid counting visits and sales twice.
            </p>
          ) : null}
        </Section>

        <Section title="Meta (Facebook & Instagram)" description="Meta Pixel in the browser; the Conversions API token also reports purchases from the server (more accurate, survives ad blockers).">
          <div className="grid gap-4 sm:grid-cols-2">{idInput("metaPixelId", "Meta Pixel ID", { placeholder: "123456789012345", inputMode: "numeric", help: "Events Manager › Data sources › your pixel." })}</div>
          <TokenField
            kind="metaCapi"
            label="Conversions API access token"
            help="Events Manager › your pixel › Settings › Conversions API › Generate access token. Stored encrypted; it is never shown again."
            state={tokenStates.metaCapi}
            action={tokens.metaCapi}
            onAction={(a) => setToken("metaCapi", a)}
            error={errors.metaCapi}
            keyConfigured={initialState.keyConfigured}
            canEdit={initialState.canEditTokens}
          />
        </Section>

        <Section title="TikTok" description="TikTok Pixel in the browser; the Events API token also reports purchases from the server.">
          <div className="grid gap-4 sm:grid-cols-2">{idInput("tiktokPixelId", "TikTok Pixel ID", { placeholder: "C4XXXXXXXXXXXXXXXXXX", upper: true, help: "TikTok Ads Manager › Tools › Events › Web events." })}</div>
          <TokenField
            kind="tiktokEvents"
            label="Events API access token"
            help="Events Manager › your pixel › Settings › Events API › Generate access token. Stored encrypted; it is never shown again."
            state={tokenStates.tiktokEvents}
            action={tokens.tiktokEvents}
            onAction={(a) => setToken("tiktokEvents", a)}
            error={errors.tiktokEvents}
            keyConfigured={initialState.keyConfigured}
            canEdit={initialState.canEditTokens}
          />
        </Section>

        <Section title="Cookie consent" description="How visitors agree to analytics and advertising cookies.">
          <fieldset className="space-y-2">
            <legend className="sr-only">Cookie consent mode</legend>
            {(
              [
                ["ask", "Ask visitors (recommended)", "A bilingual banner offers Accept all / Reject / Preferences. Google gets only cookieless pings and Meta/TikTok load nothing until a visitor accepts."],
                ["implied", "Implied consent (no banner)", "All tags run for every visitor. Only use this if your legal advice says consent is not required for your audience."],
              ] as const
            ).map(([value, title, desc]) => (
              <label key={value} className={cn("flex cursor-pointer gap-3 rounded-lg border p-3", m.consentMode === value ? "border-brand-500 bg-brand-50/50" : "border-slate-200")}>
                <input type="radio" name="consentMode" value={value} checked={m.consentMode === value} onChange={() => set({ consentMode: value })} className="mt-1 size-4" />
                <span>
                  <span className="block text-sm font-medium text-slate-900">{title}</span>
                  <span className="block text-xs text-slate-500">{desc}</span>
                </span>
              </label>
            ))}
          </fieldset>
        </Section>

        <Section title="Site verification" description="Codes from each platform's “verify with a meta tag” option. Paste the code or the whole <meta> tag.">
          <div className="grid gap-4 sm:grid-cols-2">
            {idInput("googleVerification", "Google (Search Console / Merchant Center)", { placeholder: "google-site-verification code" })}
            {idInput("facebookVerification", "Meta domain verification", { placeholder: "facebook-domain-verification code" })}
            {idInput("tiktokVerification", "TikTok (developers site verification)", { placeholder: "tiktok-developers-site-verification code" })}
            {idInput("bingVerification", "Bing Webmaster Tools (msvalidate.01)", { placeholder: "32-character code", upper: true })}
          </div>
        </Section>

        {initialState.feeds ? (
          <Section title="Product feeds" description="Submit these links as scheduled feeds (daily). Only active products in active categories are listed; prices in PKR.">
            <div className="grid gap-3">
              <CopyField label="Google Merchant Center" value={initialState.feeds.google} />
              <CopyField label="Meta Commerce Manager" value={initialState.feeds.meta} />
              <CopyField label="TikTok Catalog" value={initialState.feeds.tiktok} />
            </div>
          </Section>
        ) : null}
      </div>

      <div className="sticky bottom-0 z-10 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white/95 p-3 shadow-lg backdrop-blur" style={{ paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))" }}>
        <span className="min-w-0 text-xs" role="status" aria-live="polite">
          <span className="sr-only">{status}</span>
          {errorCount ? (
            <span className="inline-flex items-center gap-1 text-red-600">
              <AlertCircle className="size-3.5" aria-hidden="true" /> {errorCount} field{errorCount === 1 ? "" : "s"} need attention
            </span>
          ) : dirty ? (
            <span className="text-amber-600">Unsaved changes</span>
          ) : (
            <span className="text-slate-400">Marketing saves separately.</span>
          )}
        </span>
        <Button type="submit" loading={saving} disabled={!dirty && errorCount === 0}>
          Save marketing
        </Button>
      </div>
    </form>
  );
}
