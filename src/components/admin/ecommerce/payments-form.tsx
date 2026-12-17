"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2 } from "lucide-react";
import { Field, Input, Switch, Textarea } from "@/components/ui/input";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { FormCard, FormShell } from "@/components/admin/shared/form-shell";
import { savePaymentSettings } from "@/server/payments/actions";
import type { PaymentSettings } from "@/server/payments/settings";

type Wallet = { enabled: boolean; number: string; title: string };
type Account = { bank: string; accountTitle: string; accountNumber: string; iban: string };
type WalletKey = "jazzcash" | "easypaisa" | "raast" | "nayapay" | "sadapay";
interface State {
  codEnabled: boolean;
  cod: { note: string; noteUr: string; maxOrderTotal: string; shippingInAdvance: boolean };
  bank: { enabled: boolean; accounts: Account[]; instructions: string; instructionsUr: string };
  wallets: Record<WalletKey, Wallet>;
  /** C2: hosted payment link from a gateway without an integration */
  link: { enabled: boolean; provider: string; url: string; instructions: string; instructionsUr: string };
}

const WALLETS: { key: WalletKey; label: string; numberLabel: string; help: string }[] = [
  { key: "jazzcash", label: "JazzCash", numberLabel: "JazzCash number", help: "Customers send money to this JazzCash account." },
  { key: "easypaisa", label: "Easypaisa", numberLabel: "Easypaisa number", help: "Customers send money to this Easypaisa account." },
  { key: "raast", label: "Raast", numberLabel: "Raast ID (mobile number)", help: "The mobile number registered as your Raast ID." },
  { key: "nayapay", label: "NayaPay", numberLabel: "NayaPay number", help: "Customers send money to this NayaPay account." },
  { key: "sadapay", label: "SadaPay", numberLabel: "SadaPay number", help: "Customers send money to this SadaPay account." },
];
const MAX_ACCOUNTS = 5;
const EMPTY_ACCOUNT: Account = { bank: "", accountTitle: "", accountNumber: "", iban: "" };

function toState(codEnabled: boolean, p: PaymentSettings): State {
  const wallet = (w: Wallet): Wallet => ({ enabled: !!w.enabled, number: w.number ?? "", title: w.title ?? "" });
  return {
    codEnabled,
    cod: { note: p.cod.note ?? "", noteUr: p.cod.noteUr ?? "", maxOrderTotal: p.cod.maxOrderTotal ? String(p.cod.maxOrderTotal) : "", shippingInAdvance: !!p.cod.shippingInAdvance },
    bank: {
      enabled: !!p.bank.enabled,
      accounts: p.bank.accounts.map((a) => ({ bank: a.bank ?? "", accountTitle: a.accountTitle ?? "", accountNumber: a.accountNumber ?? "", iban: a.iban ?? "" })),
      instructions: p.bank.instructions ?? "",
      instructionsUr: p.bank.instructionsUr ?? "",
    },
    wallets: { jazzcash: wallet(p.jazzcash), easypaisa: wallet(p.easypaisa), raast: wallet(p.raast), nayapay: wallet(p.nayapay), sadapay: wallet(p.sadapay) },
    link: {
      enabled: !!p.paymentLink?.enabled,
      provider: p.paymentLink?.provider ?? "",
      url: p.paymentLink?.url ?? "",
      instructions: p.paymentLink?.instructions ?? "",
      instructionsUr: p.paymentLink?.instructionsUr ?? "",
    },
  };
}

/**
 * Admin › Payments: cash on delivery rules and the manual methods customers pay to (bank transfer, wallets, Raast).
 * Online gateways (cards / merchant wallets) are added by workstream C2 and appear in the side card.
 */
export function PaymentsForm({
  initialCodEnabled,
  initial,
  urduEnabled,
  canEdit,
  onlineGateways = [],
}: {
  initialCodEnabled: boolean;
  initial: PaymentSettings;
  urduEnabled: boolean;
  /** owners and admins save; staff see the settings read-only */
  canEdit: boolean;
  /** labels of the online gateways that are switched on (C2) */
  onlineGateways?: string[];
}) {
  const router = useRouter();
  const toast = useToast();
  const [s, setS] = React.useState<State>(() => toState(initialCodEnabled, initial));
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [saving, setSaving] = React.useState(false);
  const [dirty, setDirty] = React.useState(false);

  const update = (fn: (prev: State) => State) => {
    setS(fn);
    setDirty(true);
  };
  const clear = (key: string) => {
    if (errors[key]) setErrors((e) => Object.fromEntries(Object.entries(e).filter(([k]) => k !== key)));
  };
  const err = (key: string) => errors[key];

  const prepayCount = (s.bank.enabled ? 1 : 0) + WALLETS.filter((w) => s.wallets[w.key].enabled).length + (s.link.enabled ? 1 : 0) + onlineGateways.length;
  const setLink = (patch: Partial<State["link"]>, key?: string) => {
    if (key) clear(`paymentLink.${key}`);
    update((p) => ({ ...p, link: { ...p.link, ...patch } }));
  };
  const paused = !s.codEnabled && prepayCount === 0;

  async function save() {
    if (!canEdit || saving) return;
    setSaving(true);
    setErrors({});
    const res = await savePaymentSettings({
      codEnabled: s.codEnabled,
      payments: {
        cod: { note: s.cod.note, noteUr: s.cod.noteUr, maxOrderTotal: s.cod.maxOrderTotal.trim(), shippingInAdvance: s.cod.shippingInAdvance },
        bank: { enabled: s.bank.enabled, accounts: s.bank.accounts, instructions: s.bank.instructions, instructionsUr: s.bank.instructionsUr },
        ...s.wallets,
        paymentLink: s.link,
      },
    }).catch(() => null);
    setSaving(false);
    if (res?.ok && res.data) {
      setS(toState(res.data.codEnabled, res.data.payments));
      setDirty(false);
      toast.push("success", res.message ?? "Saved");
      router.refresh();
      return;
    }
    if (res && !res.ok) {
      setErrors(res.fieldErrors ?? {});
      toast.push("error", res.message);
      // first flagged control (Field sets aria-invalid) gets focus
      requestAnimationFrame(() => document.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());
    } else toast.push("error", "Could not save. Please try again.");
  }

  const main = (
    <>
      <FormCard title="Cash on delivery" description="Customers pay the rider in cash. Products can turn it off or ask for an advance on their own edit page.">
        <div className="space-y-4">
          <Switch checked={s.codEnabled} onChange={(v) => update((p) => ({ ...p, codEnabled: v }))} label="Accept cash on delivery" disabled={!canEdit} />
          <Field label="Note shown under cash on delivery (English)" error={err("cod.note")} help="Optional, e.g. “Please keep the exact amount ready.”">
            <Input value={s.cod.note} maxLength={200} disabled={!canEdit} onChange={(e) => (clear("cod.note"), update((p) => ({ ...p, cod: { ...p.cod, note: e.target.value } })))} />
          </Field>
          {urduEnabled ? (
            <Field label="Note (Urdu)" error={err("cod.noteUr")}>
              <Input dir="rtl" lang="ur" value={s.cod.noteUr} maxLength={200} disabled={!canEdit} onChange={(e) => (clear("cod.noteUr"), update((p) => ({ ...p, cod: { ...p.cod, noteUr: e.target.value } })))} />
            </Field>
          ) : null}
          <Field label="Cash on delivery limit (Rs)" error={err("cod.maxOrderTotal")} help="Orders above this total must be paid up front. Leave blank for no limit.">
            <Input type="number" inputMode="numeric" min={1} step={1} value={s.cod.maxOrderTotal} disabled={!canEdit} onChange={(e) => (clear("cod.maxOrderTotal"), update((p) => ({ ...p, cod: { ...p.cod, maxOrderTotal: e.target.value } })))} />
          </Field>
          <div>
            <Switch
              checked={s.cod.shippingInAdvance}
              onChange={(v) => (clear("cod.shippingInAdvance"), update((p) => ({ ...p, cod: { ...p.cod, shippingInAdvance: v } })))}
              label="Delivery charge paid in advance"
              description="Customers send the delivery charge by bank transfer or wallet first; the rest is cash on delivery."
              disabled={!canEdit}
            />
            {err("cod.shippingInAdvance") ? (
              <p role="alert" className="mt-1 text-xs text-red-600">
                {err("cod.shippingInAdvance")}
              </p>
            ) : null}
          </div>
        </div>
      </FormCard>

      <FormCard title="Bank transfer" description="Customers transfer to one of these accounts and enter the transaction ID on their order page. You confirm the payment in Orders.">
        <div className="space-y-4">
          <Switch checked={s.bank.enabled} onChange={(v) => (clear("bank.accounts"), update((p) => ({ ...p, bank: { ...p.bank, enabled: v } })))} label="Accept bank transfer" disabled={!canEdit} />
          {err("bank.accounts") ? <Alert tone="danger">{err("bank.accounts")}</Alert> : null}
          {s.bank.accounts.map((a, i) => {
            const k = (f: keyof Account) => `bank.accounts.${i}.${f}`;
            const set = (f: keyof Account) => (e: React.ChangeEvent<HTMLInputElement>) => {
              clear(k(f));
              const v = e.target.value;
              update((p) => ({ ...p, bank: { ...p.bank, accounts: p.bank.accounts.map((x, j) => (j === i ? { ...x, [f]: v } : x)) } }));
            };
            return (
              <fieldset key={i} className="rounded-lg border border-slate-200 p-4">
                <legend className="px-1 text-sm font-medium text-slate-700">Account {i + 1}</legend>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Bank" required error={err(k("bank"))}>
                    <Input value={a.bank} maxLength={80} placeholder="Meezan Bank" disabled={!canEdit} onChange={set("bank")} />
                  </Field>
                  <Field label="Account title" required error={err(k("accountTitle"))}>
                    <Input value={a.accountTitle} maxLength={80} disabled={!canEdit} onChange={set("accountTitle")} />
                  </Field>
                  <Field label="Account number" error={err(k("accountNumber"))} help="Digits and dashes. The account number or the IBAN is required.">
                    <Input dir="ltr" value={a.accountNumber} maxLength={34} inputMode="numeric" disabled={!canEdit} onChange={set("accountNumber")} />
                  </Field>
                  <Field label="IBAN" error={err(k("iban"))} help="PK + 22 characters, checked before saving.">
                    <Input dir="ltr" value={a.iban} maxLength={40} placeholder="PK36SCBL0000001123456702" className="uppercase" disabled={!canEdit} onChange={set("iban")} />
                  </Field>
                </div>
                {canEdit ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="mt-3 text-red-600"
                    onClick={() => update((p) => ({ ...p, bank: { ...p.bank, accounts: p.bank.accounts.filter((_, j) => j !== i) } }))}
                  >
                    <Trash2 aria-hidden="true" /> Remove account {i + 1}
                  </Button>
                ) : null}
              </fieldset>
            );
          })}
          {canEdit && s.bank.accounts.length < MAX_ACCOUNTS ? (
            <Button type="button" variant="outline" size="sm" onClick={() => (clear("bank.accounts"), update((p) => ({ ...p, bank: { ...p.bank, accounts: [...p.bank.accounts, { ...EMPTY_ACCOUNT }] } })))}>
              <Plus aria-hidden="true" /> Add bank account
            </Button>
          ) : null}
          <Field label="Instructions (English)" error={err("bank.instructions")} help="Optional, shown under the account details, e.g. “Write your order number in the transfer remarks.”">
            <Textarea rows={2} maxLength={500} value={s.bank.instructions} disabled={!canEdit} onChange={(e) => (clear("bank.instructions"), update((p) => ({ ...p, bank: { ...p.bank, instructions: e.target.value } })))} />
          </Field>
          {urduEnabled ? (
            <Field label="Instructions (Urdu)" error={err("bank.instructionsUr")}>
              <Textarea dir="rtl" lang="ur" rows={2} maxLength={500} value={s.bank.instructionsUr} disabled={!canEdit} onChange={(e) => (clear("bank.instructionsUr"), update((p) => ({ ...p, bank: { ...p.bank, instructionsUr: e.target.value } })))} />
            </Field>
          ) : null}
        </div>
      </FormCard>

      <FormCard title="Mobile wallets and Raast" description="Customers send money to your wallet (send-money, not a merchant gateway) and enter the transaction ID on their order page.">
        <div className="space-y-5">
          {WALLETS.map((w) => {
            const v = s.wallets[w.key];
            const setW = (patch: Partial<Wallet>) => update((p) => ({ ...p, wallets: { ...p.wallets, [w.key]: { ...p.wallets[w.key], ...patch } } }));
            return (
              <div key={w.key} className="rounded-lg border border-slate-200 p-4">
                <Switch checked={v.enabled} onChange={(on) => setW({ enabled: on })} label={`Accept ${w.label}`} disabled={!canEdit} />
                {v.enabled || v.number || v.title ? (
                  <div className="mt-3 grid gap-4 sm:grid-cols-2">
                    <Field label={w.numberLabel} required={v.enabled} error={err(`${w.key}.number`)} help={w.help}>
                      <Input dir="ltr" type="tel" inputMode="tel" placeholder="0300 1234567" value={v.number} disabled={!canEdit} onChange={(e) => (clear(`${w.key}.number`), setW({ number: e.target.value }))} />
                    </Field>
                    <Field label="Account title" required={v.enabled} error={err(`${w.key}.title`)} help="Name on the account, shown to the customer.">
                      <Input value={v.title} maxLength={80} disabled={!canEdit} onChange={(e) => (clear(`${w.key}.title`), setW({ title: e.target.value }))} />
                    </Field>
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      </FormCard>

      <FormCard
        title="Payment link (any other gateway)"
        description="Use the hosted payment page or link of a gateway without a built-in integration (Bank Alfalah, HBL, UBL, Meezan, PayFast, Easypaisa merchant, XPay, PayPro …). Customers open it, pay, then enter the transaction ID on their order page; you confirm the payment in Orders."
      >
        <div className="space-y-4">
          <Switch checked={s.link.enabled} onChange={(v) => setLink({ enabled: v }, "url")} label="Accept payment by link" disabled={!canEdit} />
          {s.link.enabled || s.link.url || s.link.provider ? (
            <>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Provider name" required={s.link.enabled} error={err("paymentLink.provider")} help="Shown to the customer, e.g. “Bank Alfalah”.">
                  <Input value={s.link.provider} maxLength={60} disabled={!canEdit} onChange={(e) => setLink({ provider: e.target.value }, "provider")} />
                </Field>
                <Field label="Payment page link" required={s.link.enabled} error={err("paymentLink.url")} help="The full https:// address from your gateway's merchant portal.">
                  <Input dir="ltr" type="url" inputMode="url" placeholder="https://" value={s.link.url} maxLength={500} disabled={!canEdit} onChange={(e) => setLink({ url: e.target.value }, "url")} />
                </Field>
              </div>
              <Field label="Instructions (English)" error={err("paymentLink.instructions")} help="Optional, e.g. “Enter the exact amount and your order number on the payment page.”">
                <Textarea rows={2} maxLength={500} value={s.link.instructions} disabled={!canEdit} onChange={(e) => setLink({ instructions: e.target.value }, "instructions")} />
              </Field>
              {urduEnabled ? (
                <Field label="Instructions (Urdu)" error={err("paymentLink.instructionsUr")}>
                  <Textarea dir="rtl" lang="ur" rows={2} maxLength={500} value={s.link.instructionsUr} disabled={!canEdit} onChange={(e) => setLink({ instructionsUr: e.target.value }, "instructionsUr")} />
                </Field>
              ) : null}
            </>
          ) : null}
        </div>
      </FormCard>
    </>
  );

  const side = (
    <>
      {!canEdit ? <Alert tone="info">Only the owner or an admin can change payment settings.</Alert> : null}
      {paused ? (
        <Alert tone="warning" title="Online ordering is paused">
          Cash on delivery is off and no other method is on, so customers cannot place orders.
        </Alert>
      ) : null}
      <FormCard title="How customers pay">
        <ul className="space-y-1.5 text-sm text-slate-700">
          <li>{s.codEnabled ? "✓" : "✗"} Cash on delivery{s.cod.maxOrderTotal ? ` (up to Rs ${Number(s.cod.maxOrderTotal).toLocaleString("en-PK")})` : ""}</li>
          <li>{s.bank.enabled ? "✓" : "✗"} Bank transfer{s.bank.enabled ? ` (${s.bank.accounts.length} account${s.bank.accounts.length === 1 ? "" : "s"})` : ""}</li>
          {WALLETS.map((w) => (
            <li key={w.key}>
              {s.wallets[w.key].enabled ? "✓" : "✗"} {w.label}
            </li>
          ))}
          <li>
            {s.link.enabled ? "✓" : "✗"} Payment link{s.link.enabled && s.link.provider ? ` (${s.link.provider})` : ""}
          </li>
          {onlineGateways.map((g) => (
            <li key={g}>✓ {g} (online gateway)</li>
          ))}
        </ul>
        <p className="mt-3 text-xs text-slate-500">
          Advance payments and “no cash on delivery” are set per product (Products › edit). Orders that need an advance offer only the methods that are on here.
        </p>
      </FormCard>
      <FormCard title="Online payments" description="Card and merchant-wallet gateways are set up below this form, each with its own Save.">
        {onlineGateways.length ? (
          <ul className="text-sm text-slate-700">
            {onlineGateways.map((g) => (
              <li key={g}>✓ {g}</li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-slate-500">No online gateway is switched on yet.</p>
        )}
        <a href="#gateways" className="mt-2 inline-block text-sm font-medium underline underline-offset-2">
          Set up online gateways
        </a>
      </FormCard>
      <FormCard title="Safety">
        <p className="text-sm text-slate-600">When account details change, the store owner gets an e-mail and the change is written to the activity log.</p>
      </FormCard>
    </>
  );

  return <FormShell onSave={save} saving={saving} dirty={dirty} saveLabel="Save payment settings" main={main} side={side} />;
}
