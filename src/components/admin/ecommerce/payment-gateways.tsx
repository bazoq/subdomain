"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Check, Copy, ExternalLink, PlugZap } from "lucide-react";
import { Field, Input, Select, Switch } from "@/components/ui/input";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { FormCard } from "@/components/admin/shared/form-shell";
import { saveGatewayConfig, testGatewayConnection } from "@/server/payments/providers/actions";
import { GATEWAY_CATALOG, gatewayFieldError, type GatewayCatalogEntry } from "@/server/payments/providers/catalog";
import type { GatewayView } from "@/server/payments/providers/views";

/**
 * Admin › Payments › Online payment gateways (C2). One card per gateway with its own Save: enable, sandbox, credential
 * fields (format-checked here and on the server), secrets as "stored · replace · remove" (never shown again), the
 * callback URL to paste into the provider portal, "Test connection" and short setup steps.
 */

type SecretState = { action: "keep" | "set" | "remove"; value: string };

function CopyField({ label, value }: { label: string; value: string }) {
  const [done, setDone] = React.useState(false);
  return (
    <Field label={label} htmlFor={`cp-${label}`}>
      <div className="flex gap-2">
        <Input id={`cp-${label}`} dir="ltr" readOnly value={value} onFocus={(e) => e.currentTarget.select()} className="font-mono text-xs" />
        <Button
          type="button"
          variant="outline"
          size="sm"
          aria-label={`Copy ${label}`}
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(value);
              setDone(true);
              setTimeout(() => setDone(false), 2000);
            } catch {
              setDone(false);
            }
          }}
        >
          {done ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
          {done ? "Copied" : "Copy"}
        </Button>
      </div>
    </Field>
  );
}

function GatewayCard({ entry, initial, canEdit, encryptionReady }: { entry: GatewayCatalogEntry; initial: GatewayView; canEdit: boolean; encryptionReady: boolean }) {
  const router = useRouter();
  const toast = useToast();
  const [view, setView] = React.useState(initial);
  const [enabled, setEnabled] = React.useState(initial.enabled);
  const [sandbox, setSandbox] = React.useState(initial.sandbox);
  const [fields, setFields] = React.useState<Record<string, string>>(initial.fields);
  const [secrets, setSecrets] = React.useState<Record<string, SecretState>>({});
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [saving, setSaving] = React.useState(false);
  const [testing, setTesting] = React.useState(false);
  const [dirty, setDirty] = React.useState(false);
  const needsBox = entry.fields.some((f) => f.secret);
  const locked = !canEdit || (needsBox && !encryptionReady);
  const id = (k: string) => `gw-${entry.key}-${k}`;

  const touch = (key?: string) => {
    setDirty(true);
    if (key && errors[key]) setErrors((e) => Object.fromEntries(Object.entries(e).filter(([k]) => k !== key)));
  };
  const secretState = (k: string): SecretState => secrets[k] ?? { action: "keep", value: "" };
  const setSecret = (k: string, s: SecretState) => {
    setSecrets((x) => ({ ...x, [k]: s }));
    touch(`secrets.${k}`);
  };

  async function save() {
    if (locked || saving) return;
    // same rules as the server, so the owner sees mistakes before the round trip
    const local: Record<string, string> = {};
    for (const f of entry.fields) {
      if (f.secret) {
        const s = secretState(f.key);
        if (s.action === "set") {
          const err = gatewayFieldError({ ...f, required: true }, s.value);
          if (err) local[`secrets.${f.key}`] = err;
        }
      } else {
        const v = fields[f.key] ?? "";
        const err = v.trim() || enabled ? gatewayFieldError(f, v) : null;
        if (err) local[`fields.${f.key}`] = err;
      }
    }
    if (Object.keys(local).length) {
      setErrors(local);
      requestAnimationFrame(() => document.getElementById(`gw-${entry.key}`)?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());
      return;
    }
    setSaving(true);
    const res = await saveGatewayConfig({
      provider: entry.key,
      enabled,
      sandbox,
      fields,
      secrets: Object.fromEntries(Object.entries(secrets).map(([k, s]) => [k, s.action === "set" ? { action: "set", value: s.value } : { action: s.action }])),
    }).catch(() => null);
    setSaving(false);
    if (res?.ok && res.data) {
      setView(res.data.view);
      setEnabled(res.data.view.enabled);
      setSandbox(res.data.view.sandbox);
      setFields(res.data.view.fields);
      setSecrets({});
      setErrors({});
      setDirty(false);
      toast.push("success", res.message ?? "Saved");
      router.refresh();
      return;
    }
    setErrors(res && !res.ok ? (res.fieldErrors ?? {}) : {});
    toast.push("error", res && !res.ok ? res.message : "Could not save. Please try again.");
    requestAnimationFrame(() => document.getElementById(`gw-${entry.key}`)?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());
  }

  async function test() {
    if (testing) return;
    setTesting(true);
    const res = await testGatewayConnection(entry.key).catch(() => null);
    setTesting(false);
    if (res?.ok) toast.push("success", res.message ?? "Connection works");
    else toast.push("error", res && !res.ok ? res.message : "The test could not run.");
  }

  const status = view.enabled ? (view.complete ? (view.sandbox ? "On · sandbox (test payments)" : "On · LIVE") : "On but incomplete — not offered at checkout") : "Off";

  return (
    <section id={`gw-${entry.key}`} aria-labelledby={`gw-${entry.key}-h`} className="rounded-xl border border-slate-200 p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 id={`gw-${entry.key}-h`} className="text-base font-semibold text-slate-900">
          {entry.name}
        </h3>
        <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${view.enabled && view.complete ? (view.sandbox ? "bg-amber-100 text-amber-900" : "bg-emerald-100 text-emerald-900") : "bg-slate-100 text-slate-700"}`}>{status}</span>
      </div>
      <p className="mt-1 text-sm text-slate-600">{entry.description.en}</p>

      {needsBox && !encryptionReady ? (
        <Alert tone="warning" title="Credentials cannot be stored on this server" className="mt-3">
          The server has no SETTINGS_ENCRYPTION_KEY, so gateway keys cannot be saved safely. Ask the platform owner to set it (docs/DEPLOY.md); this section unlocks automatically.
        </Alert>
      ) : null}
      {view.unreadable ? (
        <Alert tone="danger" title="Stored credentials can no longer be read" className="mt-3">
          The encryption key changed since they were saved. Enter the secret values again and save.
        </Alert>
      ) : null}

      <div className="mt-4 space-y-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <Switch checked={enabled} onChange={(v) => (setEnabled(v), touch())} label={`Accept ${entry.name} at checkout`} disabled={locked} />
          <Switch checked={sandbox} onChange={(v) => (setSandbox(v), touch())} label="Sandbox (test mode)" description="Turn off only with LIVE credentials." disabled={locked} />
        </div>

        {entry.fields.length ? (
          <div className="grid gap-4 sm:grid-cols-2">
            {entry.fields.map((f) => {
              if (!f.secret) {
                const key = `fields.${f.key}`;
                return (
                  <Field key={f.key} label={f.label} required={f.required} error={errors[key]} help={f.help}>
                    {f.options ? (
                      <Select id={id(f.key)} value={fields[f.key] ?? ""} disabled={locked} onChange={(e) => (setFields((x) => ({ ...x, [f.key]: e.target.value })), touch(key))}>
                        {f.options.map((o) => (
                          <option key={o.value} value={o.value}>
                            {o.label}
                          </option>
                        ))}
                      </Select>
                    ) : (
                      <Input id={id(f.key)} dir="ltr" autoComplete="off" spellCheck={false} placeholder={f.placeholder} value={fields[f.key] ?? ""} disabled={locked} onChange={(e) => (setFields((x) => ({ ...x, [f.key]: e.target.value })), touch(key))} />
                    )}
                  </Field>
                );
              }
              const key = `secrets.${f.key}`;
              const s = secretState(f.key);
              const stored = view.secrets[f.key];
              if (stored?.set && s.action !== "set") {
                return (
                  <Field key={f.key} label={f.label} required={f.required} error={errors[key]} htmlFor={id(f.key)}>
                    <div className="flex flex-wrap items-center gap-2">
                      <span id={id(f.key)} className={`text-sm ${s.action === "remove" ? "text-red-700 line-through" : "text-slate-700"}`}>
                        {s.action === "remove" ? "Will be removed on save" : `Stored${stored.hint ? ` (${stored.hint})` : ""}`}
                      </span>
                      {!locked ? (
                        <>
                          <Button type="button" variant="outline" size="sm" onClick={() => setSecret(f.key, { action: "set", value: "" })}>
                            Replace
                          </Button>
                          {s.action === "remove" ? (
                            <Button type="button" variant="ghost" size="sm" onClick={() => setSecret(f.key, { action: "keep", value: "" })}>
                              Keep
                            </Button>
                          ) : (
                            <Button type="button" variant="ghost" size="sm" className="text-red-600" onClick={() => setSecret(f.key, { action: "remove", value: "" })}>
                              Remove
                            </Button>
                          )}
                        </>
                      ) : null}
                    </div>
                  </Field>
                );
              }
              return (
                <Field key={f.key} label={f.label} required={f.required} error={errors[key]} htmlFor={id(f.key)} help={stored?.set ? "Type the new value, or cancel to keep the stored one." : "Stored encrypted; it is never shown again."}>
                  <div className="flex gap-2">
                    <Input
                      id={id(f.key)}
                      type="password"
                      dir="ltr"
                      autoComplete="new-password"
                      spellCheck={false}
                      value={s.action === "set" ? s.value : ""}
                      disabled={locked}
                      aria-invalid={errors[key] ? true : undefined}
                      // Field wires a single control only; this one sits in a row with Cancel
                      aria-describedby={errors[key] ? `${id(f.key)}-error` : `${id(f.key)}-help`}
                      aria-required={f.required || undefined}
                      onChange={(e) => setSecret(f.key, { action: "set", value: e.target.value })}
                    />
                    {stored?.set ? (
                      <Button type="button" variant="ghost" size="sm" onClick={() => setSecret(f.key, { action: "keep", value: "" })}>
                        Cancel
                      </Button>
                    ) : null}
                  </div>
                </Field>
              );
            })}
          </div>
        ) : null}

        {entry.callbackName ? (
          <div className="grid gap-4 sm:grid-cols-2">
            <CopyField label={`${entry.callbackName} (paste into ${entry.name})`} value={view.callbackUrl} />
            {entry.key === "jazzcash" ? <CopyField label="Return URL (paste into JazzCash)" value={view.returnUrl} /> : null}
          </div>
        ) : null}

        <details className="rounded-lg bg-slate-50 p-3 text-sm text-slate-700">
          <summary className="cursor-pointer font-medium">How to set up {entry.name}</summary>
          <ol className="mt-2 list-decimal space-y-1 ps-5">
            {entry.setup.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ol>
          {entry.docsUrl ? (
            <p className="mt-2">
              <a href={entry.docsUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 underline underline-offset-2">
                {entry.name} developer documentation <ExternalLink className="size-3.5" aria-hidden="true" />
                <span className="sr-only">(opens in a new tab)</span>
              </a>
            </p>
          ) : null}
        </details>

        <div className="flex flex-wrap gap-2">
          {canEdit ? (
            <Button type="button" onClick={save} loading={saving} disabled={locked || !dirty}>
              Save {entry.name}
            </Button>
          ) : null}
          {entry.supportsTest && canEdit ? (
            <Button type="button" variant="outline" onClick={test} loading={testing} disabled={!view.complete || dirty}>
              <PlugZap aria-hidden="true" /> Test connection
            </Button>
          ) : null}
        </div>
        {dirty && entry.supportsTest && canEdit ? <p className="text-xs text-slate-500">Save first, then test the saved credentials.</p> : null}
      </div>
    </section>
  );
}

export function PaymentGateways({ views, canEdit, encryptionReady }: { views: GatewayView[]; canEdit: boolean; encryptionReady: boolean }) {
  const entries = GATEWAY_CATALOG.filter((g) => views.some((v) => v.provider === g.key));
  return (
    <FormCard
      title="Online payment gateways"
      description="Customers pay by card or wallet on the gateway's secure page; the order is marked paid automatically after the gateway confirms it. Gateways without an integration (Bank Alfalah, HBL, PayFast, Easypaisa merchant …) can be added as a payment link above."
    >
      <div className="space-y-4">
        {!canEdit ? <Alert tone="info">Only the owner or an admin can change gateway settings.</Alert> : null}
        {entries.map((g) => (
          <GatewayCard key={g.key} entry={g} initial={views.find((v) => v.provider === g.key) as GatewayView} canEdit={canEdit} encryptionReady={encryptionReady} />
        ))}
      </div>
    </FormCard>
  );
}
