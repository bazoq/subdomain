import Link from "next/link";
import type { Metadata } from "next";
import { t } from "@/lib/i18n";
import { env } from "@/config/env";
import { getSiteContext } from "@/server/site";
import { ACCOUNT_PATHS } from "@/server/customer-auth/constants";
import { accountMetadata, accountPageContext } from "@/server/customer-auth/guards";
import { PageTitle } from "@/modules/ecommerce/ui";
import { aui } from "@/modules/accounts/strings";
import { ForgotForm } from "@/modules/accounts/ui/auth-forms";
import { StoreHelp } from "@/modules/accounts/ui/store-help";
import { AccountCrumbsLd, accountCrumbs, type AccountCrumb } from "../account-crumbs";

/** Account page: rendered per request (same as the rest of /account), never indexed. */
export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const ctx = await getSiteContext();
  return accountMetadata(t(aui.forgotTitle, ctx.lang), ACCOUNT_PATHS.forgot);
}

/**
 * Password help. With e-mail sending configured (Resend): the reset-link form (same answer for every input) plus the
 * WhatsApp route for accounts without an e-mail. Without it: only the WhatsApp / phone route to the store.
 */
export default async function AccountForgotPage() {
  const { ctx, tc } = await accountPageContext();
  const lang = ctx.lang;
  const emailOn = Boolean(env.RESEND_API_KEY);
  const contact = ctx.settings.contact;
  const crumbs: AccountCrumb[] = [
    { label: t(aui.account, lang), path: ACCOUNT_PATHS.login },
    { label: t(aui.forgotTitle, lang), path: ACCOUNT_PATHS.forgot },
  ];
  return (
    <>
      <AccountCrumbsLd tc={tc} lang={lang} items={crumbs} />
      <PageTitle lang={lang} title={t(aui.forgotTitle, lang)} subtitle={emailOn ? t(aui.forgotSub, lang) : undefined} crumbs={accountCrumbs(crumbs)} />
      <div className="t-container py-8 sm:py-10">
        <div className="t-card mx-auto max-w-md space-y-5 p-5 sm:p-6">
          {emailOn ? <ForgotForm lang={lang} /> : null}
          <StoreHelp lang={lang} storeName={ctx.tenant.name} whatsapp={contact.whatsapp} phone={contact.phone} text={t(emailOn ? aui.noEmailHelp : aui.emailOff, lang)} />
          <p className="border-t border-t-border pt-4 text-center text-sm">
            <Link href={ACCOUNT_PATHS.login} className="inline-flex min-h-6 items-center font-semibold underline underline-offset-4">
              {t(aui.backToLogin, lang)}
            </Link>
          </p>
        </div>
      </div>
    </>
  );
}
