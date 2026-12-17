"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { ExternalLink, RotateCcw } from "lucide-react";
import { Field, Input, Switch, Textarea } from "@/components/ui/input";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { useConfirm } from "@/components/ui/dialog";
import { useToast } from "@/components/ui/toast";
import { ActionButton } from "@/components/admin/action-button";
import { FormCard, FormShell } from "@/components/admin/shared/form-shell";
import { cn } from "@/lib/utils";
import { POLICY_SLUGS, POLICY_TITLES, TOKEN_HELP, TOKEN_KEYS, ZONES_TOKEN, type PolicySlug, type TokenKey } from "../meta";
import { MIN_AGE, OVERRIDE_MAX, RETURN_DAYS, type LegalSettings } from "../settings";
import { resetPolicyText, saveLegalSettings } from "../actions";

type Bi = { en: string; ur: string };
type PolicyState = { enabled: boolean; custom: boolean; text: Bi };
type FormState = {
  legalName: string;
  legalNameUr: string;
  jurisdictionCity: string;
  jurisdictionCityUr: string;
  effectiveDate: string;
  returnDays: string;
  minAge: string;
  policies: Record<PolicySlug, PolicyState>;
};

function toState(legal: LegalSettings): FormState {
  const policies = {} as Record<PolicySlug, PolicyState>;
  for (const slug of POLICY_SLUGS) {
    const p = legal.policies[slug];
    const en = p.override?.en ?? "";
    const ur = p.override?.ur ?? "";
    policies[slug] = { enabled: p.enabled, custom: Boolean(en.trim() || ur.trim()), text: { en, ur } };
  }
  return {
    legalName: legal.legalName ?? "",
    legalNameUr: legal.legalNameUr ?? "",
    jurisdictionCity: legal.jurisdictionCity ?? "",
    jurisdictionCityUr: legal.jurisdictionCityUr ?? "",
    effectiveDate: legal.effectiveDate ?? "",
    returnDays: String(legal.returnDays),
    minAge: String(legal.minAge),
    policies,
  };
}

function toPayload(s: FormState) {
  const policies = {} as Record<PolicySlug, { enabled: boolean; override?: Bi }>;
  for (const slug of POLICY_SLUGS) {
    const p = s.policies[slug];
    policies[slug] = { enabled: p.enabled, ...(p.custom ? { override: p.text } : {}) };
  }
  return { ...s, policies };
}

export interface LegalAdminFormProps {
  initial: LegalSettings;
  /** default texts as editable markdown, per policy and language (for "Start from the default text") */
  defaults: Record<PolicySlug, Bi>;
  /** current token values, to show what each token becomes */
  tokens: { en: Partial<Record<TokenKey, string>>; ur: Partial<Record<TokenKey, string>> };
  urduEnabled: boolean;
  /** preview URL of each policy (draft sites go through /admin/preview) */
  previewHref: Record<PolicySlug, string>;
  /** older /p/<slug> pages now redirected to a policy */
  aliasPages: { slug: string; policy: PolicySlug }[];
}

export function LegalAdminForm({ initial, defaults, tokens, urduEnabled, previewHref, aliasPages }: LegalAdminFormProps) {
  const [value, setValue] = React.useState<FormState>(() => toState(initial));
  const [saving, setSaving] = React.useState(false);
  const [dirty, setDirty] = React.useState(false);
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const toast = useToast();
  const router = useRouter();
  const { confirm, confirmDialog } = useConfirm();

  const set = (patch: Partial<FormState>) => {
    setValue((v) => ({ ...v, ...patch }));
    setDirty(true);
  };
  const setPolicy = (slug: PolicySlug, patch: Partial<PolicyState>) => {
    setValue((v) => ({ ...v, policies: { ...v.policies, [slug]: { ...v.policies[slug], ...patch } } }));
    setDirty(true);
  };

  async function save() {
    setSaving(true);
    const res = await saveLegalSettings(toPayload(value));
    setSaving(false);
    if (res.ok) {
      toast.push("success", res.message ?? "Saved");
      setErrors({});
      setDirty(false);
      router.refresh();
    } else {
      setErrors(res.fieldErrors ?? {});
      toast.push("error", res.message);
    }
  }

  const e = (key: string) => errors[key];
  const savedCustom = (slug: PolicySlug) => Boolean(initial.policies[slug].override?.en?.trim() || initial.policies[slug].override?.ur?.trim());

  const main = (
    <>
      <Alert tone="warning" title="Not legal advice">
        These texts are a professional starting point written for online stores in Pakistan. They are not legal advice. Have a lawyer review them, and any
        text you change, before you rely on them.
      </Alert>

      {aliasPages.length ? (
        <Alert tone="info" title="Older pages now redirect here">
          {aliasPages.map((a) => `/p/${a.slug}`).join(", ")} {aliasPages.length > 1 ? "now redirect" : "now redirects"} to the matching policy while it is
          published. Copy any wording you want to keep into the custom text below; you can then delete the old page in Pages.
        </Alert>
      ) : null}

      <FormCard title="Business details used in the policies" description="Store name, address, phone, WhatsApp and email come from Settings and update the policies automatically.">
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Legal entity name" help="Registered business name, e.g. “Damascus Forge (Pvt.) Ltd.”. Leave blank to use the store name." error={e("legalName")}>
            <Input value={value.legalName} maxLength={160} onChange={(ev) => set({ legalName: ev.target.value })} />
          </Field>
          {urduEnabled ? (
            <Field label="Legal entity name (اردو)" help="Optional. Urdu pages fall back to the English legal name." error={e("legalNameUr")}>
              <Input dir="rtl" className="font-urdu" value={value.legalNameUr} maxLength={160} onChange={(ev) => set({ legalNameUr: ev.target.value })} />
            </Field>
          ) : null}
          <Field label="Jurisdiction city" help="Courts of this city hear disputes. Leave blank to use the store city." error={e("jurisdictionCity")}>
            <Input value={value.jurisdictionCity} maxLength={80} placeholder="e.g. Lahore" onChange={(ev) => set({ jurisdictionCity: ev.target.value })} />
          </Field>
          {urduEnabled ? (
            <Field label="Jurisdiction city (اردو)" help="Optional. Known cities are translated automatically." error={e("jurisdictionCityUr")}>
              <Input dir="rtl" className="font-urdu" value={value.jurisdictionCityUr} maxLength={80} onChange={(ev) => set({ jurisdictionCityUr: ev.target.value })} />
            </Field>
          ) : null}
          <Field label="Effective date" help="Shown as “Last updated”. Leave blank to use the date of your last save here." error={e("effectiveDate")}>
            <Input type="date" value={value.effectiveDate} onChange={(ev) => set({ effectiveDate: ev.target.value })} />
          </Field>
          <Field label="Return window (days)" help={`${RETURN_DAYS.min}–${RETURN_DAYS.max} days after delivery, for unused items.`} error={e("returnDays")} required>
            <Input type="number" inputMode="numeric" min={RETURN_DAYS.min} max={RETURN_DAYS.max} value={value.returnDays} onChange={(ev) => set({ returnDays: ev.target.value })} />
          </Field>
          <Field label="Minimum buyer age" help={`${MIN_AGE.min}–${MIN_AGE.max}. Used in every policy and at delivery.`} error={e("minAge")} required>
            <Input type="number" inputMode="numeric" min={MIN_AGE.min} max={MIN_AGE.max} value={value.minAge} onChange={(ev) => set({ minAge: ev.target.value })} />
          </Field>
        </div>
      </FormCard>

      {POLICY_SLUGS.map((slug) => {
        const p = value.policies[slug];
        const langs: ("en" | "ur")[] = urduEnabled ? ["en", "ur"] : ["en"];
        return (
          <FormCard key={slug} title={POLICY_TITLES[slug].en} description={`/policies/${slug}`}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <Switch checked={p.enabled} onChange={(v) => setPolicy(slug, { enabled: v })} label="Published on the website" />
              <div className="flex flex-wrap items-center gap-2">
                <a
                  href={previewHref[slug]}
                  target="_blank"
                  rel="noopener"
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-300 px-3 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  <ExternalLink className="size-4" aria-hidden="true" /> Preview<span className="sr-only"> {POLICY_TITLES[slug].en} (opens in new tab)</span>
                </a>
                {savedCustom(slug) ? (
                  <ActionButton
                    size="sm"
                    variant="ghost"
                    confirm={`Replace your custom ${POLICY_TITLES[slug].en} text with the default text? Your custom text will be deleted.`}
                    action={() => resetPolicyText(slug)}
                  >
                    <RotateCcw /> Reset to default
                  </ActionButton>
                ) : null}
              </div>
            </div>
            {!p.enabled ? (
              <p className="text-xs text-amber-700">Hidden: the page returns “not found”, and the footer and checkout stop linking it.</p>
            ) : null}

            <Switch
              checked={p.custom}
              onChange={(v) => {
                const fill = { en: p.text.en.trim() ? p.text.en : defaults[slug].en, ur: p.text.ur.trim() ? p.text.ur : urduEnabled ? defaults[slug].ur : "" };
                setPolicy(slug, v ? { custom: true, text: fill } : { custom: false });
              }}
              label="Use my own text"
              description={p.custom ? "Your text replaces the default on save. Tokens below still fill in your live details." : "The default text is shown, with your live details."}
            />

            {p.custom ? (
              <div className={cn("grid gap-4", urduEnabled && "xl:grid-cols-2")}>
                {langs.map((l) => (
                  <div key={l}>
                    <Field
                      label={l === "en" ? "Policy text (English)" : "Policy text (اردو)"}
                      error={e(`policies.${slug}.override.${l}`)}
                      help={
                        l === "ur" && !p.text.ur.trim()
                          ? "Leave blank to show your English text on Urdu pages too."
                          : `${p.text[l].length.toLocaleString("en-US")} / ${OVERRIDE_MAX.toLocaleString("en-US")} characters`
                      }
                    >
                      <Textarea
                        dir={l === "ur" ? "rtl" : "ltr"}
                        className={cn("min-h-[22rem] font-mono text-[13px] leading-relaxed", l === "ur" && "font-urdu text-sm leading-loose")}
                        value={p.text[l]}
                        maxLength={OVERRIDE_MAX}
                        onChange={(ev) => setPolicy(slug, { text: { ...p.text, [l]: ev.target.value } })}
                      />
                    </Field>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      className="mt-1"
                      onClick={async () => {
                        if (p.text[l].trim() && !(await confirm({ title: "Replace this text?", message: "The editor will be filled with the default text. Nothing is saved until you press Save.", confirmLabel: "Replace", danger: false })))
                          return;
                        setPolicy(slug, { text: { ...p.text, [l]: defaults[slug][l] } });
                      }}
                    >
                      Fill with the default text
                    </Button>
                  </div>
                ))}
              </div>
            ) : null}
          </FormCard>
        );
      })}
      {confirmDialog}
    </>
  );

  const side = (
    <>
      <FormCard title="How custom text works">
        <ul className="list-disc space-y-1.5 ps-5 text-sm text-slate-600">
          <li>
            <code>## Heading</code> starts a section (listed in the table of contents), <code>### Sub-heading</code> a sub-section.
          </li>
          <li>A blank line starts a new paragraph; lines starting with <code>- </code> or <code>1. </code> make a list.</li>
          <li>
            <code>**bold**</code> and <code>[link text](/policies/terms)</code> work.
          </li>
          <li>
            Tokens such as <code>{"{storeName}"}</code> are replaced by your live details. A line whose detail is not set is hidden.
          </li>
          <li>
            Wrap an optional part in <code>[[ ]]</code>, e.g. <code>{"Call us[[ on {phone}]]."}</code>: only that part is hidden when the detail is missing.
          </li>
        </ul>
      </FormCard>
      <FormCard title="Tokens" description="What each token shows right now.">
        <dl className="space-y-2.5 text-sm">
          {TOKEN_KEYS.map((k) => {
            const en = tokens.en[k] ?? "";
            const ur = tokens.ur[k] ?? "";
            return (
              <div key={k}>
                <dt>
                  <code className="rounded bg-slate-100 px-1 py-0.5 text-[12px] text-slate-800">{`{${k}}`}</code>
                  <span className="ms-1.5 text-xs text-slate-500">{TOKEN_HELP[k]}</span>
                </dt>
                <dd className="mt-0.5 break-words text-slate-800">
                  {en ? en : <span className="text-amber-700">Not set: lines using it are hidden</span>}
                  {urduEnabled && ur && ur !== en ? (
                    <span dir="rtl" className="font-urdu ms-2 text-slate-600">
                      · {ur}
                    </span>
                  ) : null}
                </dd>
              </div>
            );
          })}
          <div>
            <dt>
              <code className="rounded bg-slate-100 px-1 py-0.5 text-[12px] text-slate-800">{`{${ZONES_TOKEN}}`}</code>
            </dt>
            <dd className="mt-0.5 text-xs text-slate-500">{TOKEN_HELP[ZONES_TOKEN]}</dd>
          </div>
        </dl>
      </FormCard>
    </>
  );

  return <FormShell onSave={save} saving={saving} dirty={dirty} saveLabel="Save policies" main={main} side={side} />;
}
