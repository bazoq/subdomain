/**
 * Check registry, in execution order. `scope: "view"` runs for every page × lang × viewport; `scope: "pageLang"`
 * runs once per page × lang (at the widest viewport). Focus runs last because it moves focus and scroll.
 */
import http from "./http.mjs";
import headings from "./headings.mjs";
import images from "./images.mjs";
import links from "./links.mjs";
import layout from "./layout.mjs";
import documentCheck from "./document.mjs";
import structured from "./structured.mjs";
import fonts from "./fonts.mjs";
import untranslated from "./untranslated.mjs";
import axe from "./axe.mjs";
import focus from "./focus.mjs";

export const CHECKS = [http, headings, images, links, layout, documentCheck, structured, fonts, untranslated, axe, focus];
export const CHECK_NAMES = CHECKS.map((c) => c.name);
