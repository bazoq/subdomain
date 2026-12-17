import type { SiteContext } from "@/templates/types";
import { Container } from "@/templates/ui";
import { cn } from "@/lib/utils";
import { enabledPoliciesForHost, policiesAvailable } from "../server";
import { PolicyLinks } from "./consent-note";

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
        <nav aria-label={LABEL[ctx.lang]} className="py-3">
          <PolicyLinks
            lang={ctx.lang}
            policies={policies}
            className={cn("justify-center text-xs sm:justify-start", ctx.lang === "ur" && "text-sm")}
            linkClassName={cn("min-h-8 sm:min-h-6", linkClassName)}
          />
        </nav>
      </Container>
    </div>
  );
}
