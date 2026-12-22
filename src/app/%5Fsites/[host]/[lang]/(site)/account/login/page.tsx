import Link from "next/link";
import type { Metadata } from "next";
import { t } from "@/lib/i18n";
import { getSiteContext } from "@/server/site";
import { safeRedirectPath } from "@/server/auth/redirect";
import { ACCOUNT_PATHS } from "@/server/customer-auth/constants";
import { accountMetadata, accountPageContext, redirectIfSignedIn } from "@/server/customer-auth/guards";
import { PageTitle } from "@/modules/ecommerce/ui";
import { firstParam } from "@/modules/ecommerce/order-token";
import { aui } from "@/modules/accounts/strings";
import { LoginForm } from "@/modules/accounts/ui/auth-forms";
import { AccountCrumbsLd, accountCrumbs, type AccountCrumb } from "../account-crumbs";

/** Reads the session cookie and `?next`: rendered per request, never cached or indexed. */
export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const ctx = await getSiteContext();
  return accountMetadata(t(aui.signIn, ctx.lang), ACCOUNT_PATHS.login);
}

export default async function AccountLoginPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const [{ ctx, tc }, sp] = await Promise.all([accountPageContext(), searchParams]);
  const next = safeRedirectPath(firstParam(sp.next), ACCOUNT_PATHS.home);
  await redirectIfSignedIn(tc.tenant.id, next);
  const lang = ctx.lang;
  const withNext = (path: string) => (next !== ACCOUNT_PATHS.home ? `${path}?next=${encodeURIComponent(next)}` : path);
  const crumbs: AccountCrumb[] = [{ label: t(aui.account, lang), path: ACCOUNT_PATHS.login }];
  return (
    <>
      <AccountCrumbsLd tc={tc} lang={lang} items={crumbs} />
      <PageTitle lang={lang} title={t(aui.loginTitle, lang)} subtitle={t(aui.loginSub, lang)} crumbs={accountCrumbs(crumbs)} />
      <div className="t-container py-8 sm:py-10">
        <div className="t-card mx-auto max-w-md p-5 sm:p-6">
          <LoginForm lang={lang} next={next !== ACCOUNT_PATHS.home ? next : undefined} />
          <p className="mt-6 border-t border-t-border pt-4 text-center text-sm">
            {t(aui.noAccount, lang)}{" "}
            <Link href={withNext(ACCOUNT_PATHS.register)} className="inline-flex min-h-6 items-center font-semibold underline underline-offset-4">
              {t(aui.register, lang)}
            </Link>
          </p>
        </div>
      </div>
    </>
  );
}
