import type { SiteContext } from "@/templates/types";
import { Container } from "@/templates/ui";
import { cn } from "@/lib/utils";
import { enabledPoliciesForHost, policiesAvailable } from "../server";
import { PolicyLinks } from "./consent-note";
import { CookieSettingsLink } from "@/modules/marketing/ui/cookie-settings-link";

const LABEL = { en: "Policies", ur: "پالیسیاں" } as const;

/**
 * Footer row with the store's published policies (stores only). Rendered by the shared SiteFooter between the link
 * columns and the copyright bar. Reads the legal settings through the cached tenant lookup of the page, so a policy
 * switched off in Admin › Policies disappears here on the same revalidation.
 */
export async function FooterPolicyLinks({ ctx, light, linkClassName }: { ctx: SiteContext; light: boolean; linkClassName?: string }) {
  if (!policiesAvailable(ctx)) return null;
  const policies = await enabledPoliciesForHost(ctx.host);
  if (!policies.length) return null;
  return (
    <div className={cn("border-t", light ? "border-white/10" : "border-t-border")}>
      <Container>
        <nav aria-label={LABEL[ctx.lang]} className={cn("flex flex-wrap items-center justify-center gap-x-5 gap-y-1 py-3 text-xs sm:justify-start", ctx.lang === "ur" && "text-sm")}>
          <PolicyLinks lang={ctx.lang} policies={policies} className="justify-center sm:justify-start" linkClassName={cn("min-h-8 sm:min-h-6", linkClassName)} />
          {/* reopens the consent preferences; renders only when tracking tags run in "ask" mode (marketing/E) */}
          <CookieSettingsLink lang={ctx.lang} className={cn("min-h-8 py-1 sm:min-h-6", linkClassName)} />
        </nav>
      </Container>
    </div>
  );
}
