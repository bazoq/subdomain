"use client";

import * as React from "react";
import { ADMIN_DIR, ADMIN_HTML_LANG } from "@/components/admin/admin-lang";

/**
 * Keeps `<html lang dir>` English / LTR while an admin screen is mounted (see admin-lang.ts) and restores the
 * storefront values when it unmounts. The inline script (AdminDocumentLang) covers the first paint of a full page
 * load; this covers client-side navigations into the admin, where an inserted script would not run.
 */
export function AdminLangEffect() {
  React.useLayoutEffect(() => {
    const el = document.documentElement;
    const prev = { lang: el.lang, dir: el.dir };
    el.lang = ADMIN_HTML_LANG;
    el.dir = ADMIN_DIR;
    return () => {
      el.lang = prev.lang;
      el.dir = prev.dir;
    };
  }, []);
  return null;
}
