"use client";

import { useSyncExternalStore } from "react";

const subscribeNoop = () => () => {};
const readSearch = () => window.location.search;
const serverSearch = () => null;

/**
 * `window.location.search` for client components on statically rendered pages.
 *
 * Returns `null` on the server and during hydration (so the markup matches the cached HTML exactly), then
 * the real query string. Lets a page stay static/ISR while still honouring deep links such as
 * `/templates?category=pizza` — reading `searchParams` on the server would make every request dynamic.
 * The value is read on each render; it does not subscribe to later `history.replaceState` calls.
 */
export function useUrlSearch(): string | null {
  return useSyncExternalStore(subscribeNoop, readSearch, serverSearch);
}
