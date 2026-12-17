/**
 * Visitor text hygiene (security review 1-D). Client-safe, pure.
 *
 * - Removes C0/C1 control characters (NUL made Postgres reject the whole order; BEL, ESC … have no business in a name).
 *   Multi-line fields keep "\n" (CR LF / CR become LF); single-line fields turn line breaks and tabs into one space, so a
 *   crafted name can never add a fake line ("Total Rs 0 PAID") to the owner's e-mail or WhatsApp text.
 * - Removes bidi embeddings / overrides U+202A–U+202E and isolates U+2066–U+2069 ("gnp.exe" showing as "exe.png"), plus
 *   the invisible U+200B, U+2028/U+2029, U+FEFF. Keeps ZWNJ / ZWJ (U+200C / U+200D) and LRM / RLM (U+200E / U+200F):
 *   Urdu and mixed-direction text need them.
 * - Normalises to NFC and trims (and collapses runs of spaces on single-line fields).
 */

const CONTROLS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F]/g;
const INVISIBLE = /[\u200B\u202A-\u202E\u2066-\u2069\uFEFF\u2028\u2029]/g;

export function cleanText(input: string, opts: { multiline?: boolean } = {}): string {
  let s = String(input ?? "").normalize("NFC").replace(/\r\n?/g, "\n");
  if (opts.multiline) {
    s = s.replace(/\t/g, " ").replace(CONTROLS, "").replace(INVISIBLE, "");
    // trailing spaces per line, at most two blank lines in a row
    s = s.replace(/[ \u00A0]+\n/g, "\n").replace(/\n{3,}/g, "\n\n");
  } else {
    s = s.replace(/[\n\t]+/g, " ").replace(CONTROLS, "").replace(INVISIBLE, "").replace(/[ \u00A0]{2,}/g, " ");
  }
  return s.trim();
}

/** True when `input` contains something `cleanText` would remove (other than surrounding whitespace). */
export function hasUnsafeChars(input: string): boolean {
  return new RegExp(CONTROLS.source).test(input) || new RegExp(INVISIBLE.source).test(input);
}
