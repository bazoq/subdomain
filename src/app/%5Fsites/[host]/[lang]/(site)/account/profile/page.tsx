import type { Metadata } from "next";
import { t } from "@/lib/i18n";
import { formatPkPhone } from "@/lib/utils";
import { getSiteContext } from "@/server/site";
import { ACCOUNT_PATHS } from "@/server/customer-auth/constants";
import { accountMetadata, requireCustomerPage } from "@/server/customer-auth/guards";
import { PageTitle } from "@/modules/ecommerce/ui";
import { aui } from "@/modules/accounts/strings";
import { AccountShell } from "@/modules/accounts/ui/account-shell";
import { PasswordForm, ProfileForm } from "@/modules/accounts/ui/member-forms";
import { AccountCrumbsLd, accountCrumbs, type AccountCrumb } from "../account-crumbs";

/** Signed-in page: rendered per request, never cached or indexed. */
export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const ctx = await getSiteContext();
  return accountMetadata(t(aui.profileTitle, ctx.lang), ACCOUNT_PATHS.profile);
}

export default async function AccountProfilePage() {
  const { ctx, tc, session } = await requireCustomerPage(ACCOUNT_PATHS.profile);
  const lang = ctx.lang;
  const c = session.customer;
  const crumbs: AccountCrumb[] = [
    { label: t(aui.account, lang), path: ACCOUNT_PATHS.home },
    { label: t(aui.profile, lang), path: ACCOUNT_PATHS.profile },
  ];
  return (
    <>
      <AccountCrumbsLd tc={tc} lang={lang} items={crumbs} />
      <PageTitle lang={lang} title={t(aui.profileTitle, lang)} crumbs={accountCrumbs(crumbs)} />
      <AccountShell lang={lang} current="profile">
        <section aria-labelledby="acc-profile" className="t-card p-5 sm:p-6">
          <h2 id="acc-profile" className="font-heading mb-4 text-lg font-semibold">
            {t(aui.profile, lang)}
          </h2>
          <dl className="mb-4 rounded-[var(--t-radius)] bg-t-muted/50 px-4 py-3 text-sm">
            <dt className="text-xs text-t-muted-fg">{t(aui.phoneReadOnly, lang)}</dt>
            <dd className="font-medium">
              <bdi dir="ltr">{formatPkPhone(c.phone)}</bdi>
            </dd>
            <dd className="mt-1 text-xs text-t-muted-fg">{t(aui.phoneChangeHelp, lang)}</dd>
          </dl>
          <ProfileForm lang={lang} initial={{ name: c.name, email: c.email ?? "", address: c.address ?? "", city: c.city ?? "" }} />
        </section>
        <section aria-labelledby="acc-password" className="t-card p-5 sm:p-6">
          <h2 id="acc-password" className="font-heading text-lg font-semibold">
            {t(aui.changePassword, lang)}
          </h2>
          <p className="mt-1 mb-4 text-sm text-t-muted-fg">{t(aui.passwordSectionHelp, lang)}</p>
          <PasswordForm lang={lang} />
        </section>
      </AccountShell>
    </>
  );
}
