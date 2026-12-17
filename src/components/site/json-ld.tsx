import { jsonLdString } from "@/lib/json-ld";

/**
 * Inline schema.org JSON-LD. Data blocks are not executed, so the enforced CSP does not apply; `<`, `>`, `&` and the
 * JS line separators are escaped (`jsonLdString`) so a tenant-supplied string can never close the script element.
 */
export function JsonLd({ data }: { data: Record<string, unknown> | Record<string, unknown>[] }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(data) }} />;
}
