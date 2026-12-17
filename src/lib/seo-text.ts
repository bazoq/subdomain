/**
 * Length rules for `<title>` and meta descriptions (pure, shared by the tenant metadata builders and tests).
 *
 * Search results show about 60 title characters and 150–160 description characters; longer text is cut by the
 * engine mid-word. These helpers cut at a sentence or word boundary instead (Urdu included: it separates words with
 * spaces and ends sentences with "۔" / "؟").
 */

export const TITLE_MAX = 60;
export const DESCRIPTION_MAX = 160;
/** Below this a description says too little; callers compose a fuller one (see `tenantPageMetadata`). */
export const DESCRIPTION_MIN = 50;

const SENTENCE_END = /[.!?۔؟](?=\s|$)/gu;
const ELLIPSIS = "…";

/** Collapses whitespace (newlines from rich text included). */
export function squash(text: string): string {
  return text.replace(/\s+/g, " ").trim();
}

/** Cuts `text` to at most `max` characters at the last word boundary, adding "…" (never mid-word unless one word is longer). */
export function cutAtWord(text: string, max: number): string {
  const v = squash(text);
  if (v.length <= max) return v;
  const limit = max - ELLIPSIS.length;
  const room = v.slice(0, limit);
  // `room` ends on a whole word when the next character is a space; else drop the partial last word
  const space = room.lastIndexOf(" ");
  const head = v[limit] === " " ? room : space > max * 0.4 ? room.slice(0, space) : room;
  // no dangling separators before the ellipsis ("Karachi, …", "— …", "، …")
  return `${head.replace(/[\s,،;:؛—–\-|·(]+$/u, "")}${ELLIPSIS}`;
}

/**
 * A meta description of at most `max` characters: whole sentences when at least half of the room is used that way,
 * else cut at a word boundary with "…".
 */
export function clampDescription(text: string, max = DESCRIPTION_MAX): string {
  const v = squash(text);
  if (v.length <= max) return v;
  let end = -1;
  for (const m of v.matchAll(SENTENCE_END)) {
    const at = (m.index ?? 0) + 1;
    if (at > max) break;
    end = at;
  }
  if (end >= max * 0.5) return v.slice(0, end);
  return cutAtWord(v, max);
}

/**
 * Shorter forms of a business name for a title suffix, longest first: "Damascus Forge Wazirabad" → "Damascus Forge".
 * Only whole leading words, at least two of them (a single word like "Damascus" no longer names the store).
 */
export function shortNames(name: string): string[] {
  const words = squash(name).split(" ");
  const out: string[] = [];
  for (let n = words.length - 1; n >= 2; n--) out.push(words.slice(0, n).join(" ").replace(/[\s,،;:—–\-|·&]+$/u, ""));
  // "Karachi Pizza &" and "Karachi Pizza" collapse to one form; a strip that leaves one word is not a name
  return [...new Set(out)].filter((s) => s.split(" ").length >= 2);
}

/**
 * "<page> | <store>" within `max` characters: the full store name when it fits, else a shorter form of it
 * (`shortNames`), else the page title alone (cut at a word boundary when even that is too long).
 */
export function composeTitle(page: string, store: string, max = TITLE_MAX): string {
  const p = squash(page);
  const s = squash(store);
  if (!s) return cutAtWord(p, max);
  if (!p) return cutAtWord(s, max);
  for (const name of [s, ...shortNames(s)]) {
    const full = `${p} | ${name}`;
    if (full.length <= max) return full;
  }
  return cutAtWord(p, max);
}
