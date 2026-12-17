/** U+2028 / U+2029 (JS line terminators), built from code points so the source holds no raw separator. */
const LINE_SEPARATORS = new RegExp(`[${String.fromCharCode(0x2028)}${String.fromCharCode(0x2029)}]`, "g");

/**
 * Serialises JSON-LD for an inline `<script type="application/ld+json">`. `<`, `>` and `&` become `<` / `>` /
 * `&` (still the same JSON string values), so tenant text such as `</script><script>…` or `<!--` can never end
 * or alter the element; U+2028 / U+2029 are escaped too. A single-item array is unwrapped. Pure and client-safe.
 */
export function jsonLdString(data: Record<string, unknown> | Record<string, unknown>[]): string {
  const payload = Array.isArray(data) && data.length === 1 ? data[0] : data;
  return JSON.stringify(payload)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026")
    .replace(LINE_SEPARATORS, (c) => `\\u${c.charCodeAt(0).toString(16)}`);
}
