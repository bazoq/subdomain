import Link from "next/link";
import { cookies } from "next/headers";
import type { Metadata } from "next";
import { t } from "@/lib/i18n";
import { getSiteContext } from "@/server/site";
import { ACCOUNT_PATHS, RESET_COOKIE } from "@/server/customer-auth/constants";
import { accountMetadata, accountPageContext } from "@/server/customer-auth/guards";
import { peekResetToken } from "@/server/customer-auth/tokens";
import { PageTitle } from "@/modules/ecommerce/ui";
import { aui } from "@/modules/accounts/strings";
import { ResetForm } from "@/modules/accounts/ui/auth-forms";
import { AccountCrumbsLd, accountCrumbs, type AccountCrumb } from "../account-crumbs";

/** Reads the reset cookie: rendered per request, never cached or indexed. */
export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const ctx = await getSiteContext();
  return accountMetadata(t(aui.resetTitle, ctx.lang), ACCOUNT_PATHS.reset);
}

/**
 * New password. The e-mail link goes to /api/account/reset, which puts the token in the httpOnly `sf_reset` cookie and
 * redirects here (no token in this page's URL). This page only checks that the token is still usable; the action
 * consumes it.
 */
export default async function AccountResetPage() {
  const [{ ctx, tc }, jar] = await Promise.all([accountPageContext(), cookies()]);
  const lang = ctx.lang;
  const usable = await peekResetToken(jar.get(RESET_COOKIE)?.value, tc.tenant.id);
  const crumbs: AccountCrumb[] = [
    { label: t(aui.account, lang), path: ACCOUNT_PATHS.login },
    { label: t(aui.resetTitle, lang), path: ACCOUNT_PATHS.reset },
  ];
  return (
    <>
      <AccountCrumbsLd tc={tc} lang={lang} items={crumbs} />
      <PageTitle lang={lang} title={t(usable ? aui.resetTitle : aui.resetInvalidTitle, lang)} crumbs={accountCrumbs(crumbs)} />
      <div className="t-container py-8 sm:py-10">
        <div className="t-card mx-auto max-w-md p-5 sm:p-6">
          {usable ? (
            <ResetForm lang={lang} />
          ) : (
            <div className="space-y-4 text-center">
              <p>{t(aui.resetInvalidText, lang)}</p>
              <Link href={ACCOUNT_PATHS.forgot} className="t-btn t-btn-primary">
                {t(aui.requestNew, lang)}
              </Link>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
