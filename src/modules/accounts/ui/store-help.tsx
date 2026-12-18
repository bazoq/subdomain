import { MessageCircle, Phone } from "lucide-react";
import { t, type Lang } from "@/lib/i18n";
import { whatsappLink } from "@/lib/utils";
import { aui } from "../strings";

/**
 * Store-assisted password recovery: the store's WhatsApp (or phone). The owner sets a temporary password from the admin
 * customers page; the customer changes it under Profile.
 */
export function StoreHelp({ lang, storeName, whatsapp, phone, text }: { lang: Lang; storeName: string; whatsapp?: string; phone?: string; text: string }) {
  const wa = whatsapp || phone;
  const message =
    lang === "ur"
      ? `السلام علیکم، میں ${storeName} پر اپنے اکاؤنٹ میں سائن ان نہیں کر پا رہا / رہی۔ براہ کرم میرے اکاؤنٹ کے لیے عارضی پاس ورڈ سیٹ کر دیں۔`
      : `Assalam o Alaikum, I can't sign in to my account at ${storeName}. Please set a temporary password for my account.`;
  return (
    <div className="rounded-[var(--t-radius)] border border-t-border bg-t-muted/50 p-4 text-sm">
      <p className="leading-relaxed rtl:leading-loose">{text}</p>
      {wa || phone ? (
        <div className="mt-3 flex flex-wrap gap-2">
          {wa ? (
            // WhatsApp teal mixed with the theme text (AA on light and dark themes), as on the order page
            <a href={whatsappLink(wa, message)} target="_blank" rel="noreferrer" className="t-btn min-h-11 gap-2 border border-[#25D366] bg-[#25D366]/10 px-4 text-[color-mix(in_srgb,#128C7E_60%,var(--t-fg))] hover:bg-[#25D366]/20">
              <MessageCircle className="size-4" aria-hidden="true" />
              {t(aui.whatsappStore, lang)}
              <span className="sr-only"> {t(aui.opensNewTab, lang)}</span>
            </a>
          ) : null}
          {phone ? (
            <a href={`tel:${phone.replace(/[^\d+]/g, "")}`} className="t-btn t-btn-outline min-h-11 gap-2 px-4">
              <Phone className="size-4" aria-hidden="true" />
              {t(aui.callStore, lang)}
            </a>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
