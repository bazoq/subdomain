import Link from "next/link";
import type { Metadata } from "next";
import { t } from "@/lib/i18n";
import { getSiteContext } from "@/server/site";
import { safeRedirectPath } from "@/server/auth/redirect";
import { ACCOUNT_PATHS } from "@/server/customer-auth/constants";
import { accountMetadata, accountPageContext, redirectIfSignedIn } from "@/server/customer-auth/guards";
import { enabledPolicies } from "@/modules/legal/server";
import { PageTitle } from "@/modules/ecommerce/ui";
import { firstParam } from "@/modules/ecommerce/order-token";
import { aui } from "@/modules/accounts/strings";
import { RegisterForm } from "@/modules/accounts/ui/auth-forms";
import { AccountCrumbsLd, accountCrumbs, type AccountCrumb } from "../account-crumbs";

/** Reads the session cookie and `?next`: rendered per request, never cached or indexed. */
export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const ctx = await getSiteContext();
  return accountMetadata(t(aui.register, ctx.lang), ACCOUNT_PATHS.register);
}

export default async function AccountRegisterPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const [{ ctx, tc }, sp] = await Promise.all([accountPageContext(), searchParams]);
  const next = safeRedirectPath(firstParam(sp.next), ACCOUNT_PATHS.home);
  await redirectIfSignedIn(tc.tenant.id, next);
  const lang = ctx.lang;
  const policies = enabledPolicies(tc);
  const crumbs: AccountCrumb[] = [
    { label: t(aui.account, lang), path: ACCOUNT_PATHS.login },
    { label: t(aui.register, lang), path: ACCOUNT_PATHS.register },
  ];
  return (
    <>
      <AccountCrumbsLd tc={tc} lang={lang} items={crumbs} />
      <PageTitle lang={lang} title={t(aui.registerTitle, lang)} subtitle={t(aui.registerSub, lang)} crumbs={accountCrumbs(crumbs)} />
      <div className="t-container py-8 sm:py-10">
        <div className="t-card mx-auto max-w-md p-5 sm:p-6">
          <RegisterForm lang={lang} next={next !== ACCOUNT_PATHS.home ? next : undefined} policyLinks={{ terms: policies.includes("terms"), privacy: policies.includes("privacy") }} />
          <p className="mt-6 border-t border-t-border pt-4 text-center text-sm">
            {t(aui.haveAccount, lang)}{" "}
            <Link href={next !== ACCOUNT_PATHS.home ? `${ACCOUNT_PATHS.login}?next=${encodeURIComponent(next)}` : ACCOUNT_PATHS.login} className="inline-flex min-h-6 items-center font-semibold underline underline-offset-4">
              {t(aui.signIn, lang)}
            </Link>
          </p>
        </div>
      </div>
    </>
  );
}
