import { headers } from "next/headers";
import { ADMIN_DOCUMENT_SCRIPT } from "@/components/admin/admin-lang";
import { AdminLangEffect } from "@/components/admin/admin-lang-effect";

/**
 * Makes the admin document English / LTR whatever the storefront language cookie says (decision in admin-lang.ts).
 * Render it first inside every tenant admin layout / standalone admin page (dynamic routes only: it reads the
 * per-request CSP nonce that proxy.ts sets on admin requests, so the report-only strict CSP stays clean).
 */
export async function AdminDocumentLang() {
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  return (
    <>
      <script nonce={nonce} dangerouslySetInnerHTML={{ __html: ADMIN_DOCUMENT_SCRIPT }} />
      <AdminLangEffect />
    </>
  );
}
