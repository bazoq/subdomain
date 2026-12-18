"use client";

/**
 * Admin customer page: the customer's website account (account or guest, last sign-in, lock, active) and
 * store-assisted recovery: "Set temporary password" calls C3's setCustomerTemporaryPassword and shows the new password
 * ONCE in a copyable box. The password lives only in this component's state: it is never logged, never put in a URL
 * and disappears when the box is closed or the page is left. EN + UR (the admin's language).
 */
import * as React from "react";
import { useRouter } from "next/navigation";
import { Check, Copy, KeyRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useConfirm } from "@/components/ui/dialog";
import { useToast } from "@/components/ui/toast";
import { setCustomerTemporaryPassword } from "@/server/customer-auth/admin-actions";

type Lang = "en" | "ur";

export interface CustomerAccountView {
  hasAccount: boolean;
  isActive: boolean;
  /** pre-formatted on the server (no hydration drift) */
  lastLogin: string | null;
  lockedUntil: string | null;
  emailVerified: boolean;
  failedLogins: number;
}

const S = {
  title: { en: "Website account", ur: "ویب سائٹ اکاؤنٹ" },
  account: { en: "Account", ur: "اکاؤنٹ" },
  hasAccount: { en: "Has an account", ur: "اکاؤنٹ موجود ہے" },
  guest: { en: "Guest (no password)", ur: "مہمان (پاس ورڈ نہیں)" },
  status: { en: "Status", ur: "حالت" },
  active: { en: "Active", ur: "فعال" },
  inactive: { en: "Deactivated", ur: "غیر فعال" },
  lastLogin: { en: "Last sign-in", ur: "آخری لاگ اِن" },
  never: { en: "Never", ur: "کبھی نہیں" },
  locked: { en: "Sign-in lock", ur: "لاگ اِن پر پابندی" },
  notLocked: { en: "Not locked", ur: "پابندی نہیں" },
  failed: { en: "failed sign-ins", ur: "ناکام لاگ اِن" },
  emailVerified: { en: "E-mail verified", ur: "ای میل تصدیق شدہ" },
  setBtn: { en: "Set temporary password", ur: "عارضی پاس ورڈ بنائیں" },
  help: {
    en: "For a customer who cannot reset by e-mail: check it is really them (WhatsApp / call), set a temporary password and send it to them. They change it under Account › Profile.",
    ur: "اُس گاہک کے لیے جو ای میل سے پاس ورڈ ری سیٹ نہیں کر سکتا: پہلے (واٹس ایپ / کال پر) تصدیق کریں کہ یہ وہی ہیں، پھر عارضی پاس ورڈ بنا کر انہیں بھیجیں۔ وہ اسے اکاؤنٹ › پروفائل میں بدل لیں۔",
  },
  ownerOnly: { en: "Only the owner or an admin can set a temporary password.", ur: "عارضی پاس ورڈ صرف مالک یا ایڈمن بنا سکتے ہیں۔" },
  inactiveNote: { en: "Activate the customer first.", ur: "پہلے گاہک کو فعال کریں۔" },
  confirmTitle: { en: "Set a temporary password?", ur: "عارضی پاس ورڈ بنائیں؟" },
  confirmMsg: {
    en: "Their current password stops working, they are signed out everywhere and open reset links expire. A guest becomes an account holder.",
    ur: "ان کا موجودہ پاس ورڈ کام نہیں کرے گا، وہ ہر جگہ سے لاگ آؤٹ ہو جائیں گے اور ری سیٹ لنک ختم ہو جائیں گے۔ مہمان گاہک کا اکاؤنٹ بن جائے گا۔",
  },
  cancel: { en: "Cancel", ur: "منسوخ" },
  done: { en: "Temporary password set. It is shown once below.", ur: "عارضی پاس ورڈ بن گیا۔ یہ نیچے صرف ایک بار دکھایا جا رہا ہے۔" },
  failedSet: { en: "Could not set the password.", ur: "پاس ورڈ نہیں بن سکا۔" },
  boxTitle: { en: "Temporary password (shown once)", ur: "عارضی پاس ورڈ (صرف ایک بار)" },
  boxLabel: { en: "Temporary password for", ur: "عارضی پاس ورڈ برائے" },
  copy: { en: "Copy", ur: "کاپی" },
  copied: { en: "Copied", ur: "کاپی ہو گیا" },
  copyFail: { en: "Copy did not work: select the password and copy it by hand.", ur: "کاپی نہیں ہوا: پاس ورڈ منتخب کر کے خود کاپی کریں۔" },
  onceNote: {
    en: "Shown once: it is not saved anywhere and disappears when you close this box or leave the page. Send it to the customer on WhatsApp and ask them to change it.",
    ur: "صرف ایک بار: یہ کہیں محفوظ نہیں ہوتا اور یہ خانہ بند کرنے یا صفحہ چھوڑنے پر غائب ہو جائے گا۔ اسے واٹس ایپ پر گاہک کو بھیجیں اور بدلنے کو کہیں۔",
  },
  hide: { en: "I have sent it, hide", ur: "بھیج دیا، چھپائیں" },
} satisfies Record<string, Record<Lang, string>>;

export function CustomerAccount({ customerId, customerName, lang, account, canSet }: { customerId: string; customerName: string; lang: Lang; account: CustomerAccountView; canSet: boolean }) {
  const tr = (k: keyof typeof S) => S[k][lang];
  const router = useRouter();
  const toast = useToast();
  const { confirm, confirmDialog } = useConfirm();
  const [busy, setBusy] = React.useState(false);
  const [secret, setSecret] = React.useState<string | null>(null);
  const [copied, setCopied] = React.useState<"" | "ok" | "fail">("");
  const [announce, setAnnounce] = React.useState("");
  const inputRef = React.useRef<HTMLInputElement>(null);
  const titleId = React.useId();

  React.useEffect(() => {
    if (!secret) return;
    inputRef.current?.focus();
    inputRef.current?.select();
  }, [secret]);

  async function run() {
    const ok = await confirm({ title: `${tr("confirmTitle")} · ${customerName}`, message: tr("confirmMsg"), confirmLabel: tr("setBtn"), cancelLabel: tr("cancel"), danger: false });
    if (!ok) return;
    setBusy(true);
    setCopied("");
    const res = await setCustomerTemporaryPassword(customerId);
    setBusy(false);
    if (res.ok && res.data?.password) {
      setSecret(res.data.password);
      setAnnounce(tr("done"));
      toast.push("success", tr("done"));
      router.refresh();
    } else {
      setAnnounce("");
      toast.push("error", res.message || tr("failedSet"));
    }
  }

  async function copy() {
    if (!secret) return;
    try {
      await navigator.clipboard.writeText(secret);
      setCopied("ok");
      setAnnounce(tr("copied"));
    } catch {
      inputRef.current?.select();
      setCopied("fail");
    }
  }

  function hide() {
    setSecret(null);
    setCopied("");
    setAnnounce("");
  }

  const row = (label: string, value: React.ReactNode) => (
    <div className="flex flex-wrap justify-between gap-x-3 gap-y-0.5">
      <dt className="text-slate-600">{label}</dt>
      <dd className="text-end font-medium text-slate-900">{value}</dd>
    </div>
  );

  return (
    <section aria-labelledby={titleId} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <h2 id={titleId} className="flex items-center gap-2 text-base font-semibold text-slate-900">
        <KeyRound className="size-4 text-slate-600" aria-hidden="true" /> {tr("title")}
      </h2>
      <dl className="mt-3 space-y-1.5 text-sm">
        {row(tr("account"), <Badge tone={account.hasAccount ? "success" : "default"}>{account.hasAccount ? tr("hasAccount") : tr("guest")}</Badge>)}
        {row(tr("status"), <Badge tone={account.isActive ? "success" : "danger"}>{account.isActive ? tr("active") : tr("inactive")}</Badge>)}
        {row(tr("lastLogin"), account.lastLogin ?? tr("never"))}
        {row(
          tr("locked"),
          account.lockedUntil ? (
            <span className="text-red-800">{lang === "ur" ? `${account.lockedUntil} تک` : `until ${account.lockedUntil}`}</span>
          ) : (
            <>
              {tr("notLocked")}
              {account.failedLogins ? (
                <span className="block text-xs font-normal text-slate-600">
                  {account.failedLogins} {tr("failed")}
                </span>
              ) : null}
            </>
          ),
        )}
        {account.emailVerified ? row(tr("emailVerified"), "✓") : null}
      </dl>

      <p className="mt-3 text-xs text-slate-600">{tr("help")}</p>
      <div aria-live="polite" className="sr-only">
        {announce}
      </div>

      {secret ? (
        <div className="mt-3 rounded-lg border border-amber-300 bg-amber-50 p-3">
          <p className="text-sm font-semibold text-amber-950">{tr("boxTitle")}</p>
          <div className="mt-2 flex gap-2">
            <input
              ref={inputRef}
              readOnly
              value={secret}
              dir="ltr"
              spellCheck={false}
              autoComplete="off"
              aria-label={`${tr("boxLabel")} ${customerName}`}
              onFocus={(e) => e.currentTarget.select()}
              className="min-w-0 flex-1 rounded-md border border-amber-300 bg-white px-3 py-2 font-mono text-base tracking-wider text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
            />
            <Button type="button" size="sm" variant="outline" onClick={() => void copy()} className="shrink-0">
              {copied === "ok" ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />} {copied === "ok" ? tr("copied") : tr("copy")}
            </Button>
          </div>
          {copied === "fail" ? <p className="mt-1 text-xs text-red-800">{tr("copyFail")}</p> : null}
          <p className="mt-2 text-xs text-amber-950">{tr("onceNote")}</p>
          <Button type="button" size="sm" variant="ghost" className="mt-2" onClick={hide}>
            {tr("hide")}
          </Button>
        </div>
      ) : canSet ? (
        <div className="mt-3">
          <Button type="button" variant="outline" onClick={() => void run()} loading={busy} disabled={!account.isActive}>
            <KeyRound aria-hidden="true" /> {tr("setBtn")}
          </Button>
          {!account.isActive ? <p className="mt-1 text-xs text-slate-600">{tr("inactiveNote")}</p> : null}
        </div>
      ) : (
        <p className="mt-3 text-xs text-slate-600">{tr("ownerOnly")}</p>
      )}
      {confirmDialog}
    </section>
  );
}
