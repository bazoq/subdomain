"use client";

/*
 * Lazy client islands of templates/realestate/02. Server components (templates, module blocks, the
 * barrel) import Client Components from here, never from their files: every Client Component a template can reach
 * lands in the shared layout bundle of all 84 templates, while a `next/dynamic` import is loaded only by pages that
 * render it (server-rendered, chunk preloaded). tests/unit/client-boundaries.test.ts enforces it.
 */
import dynamic from "next/dynamic";

export const PurposeToggle = dynamic(() => import("./purpose-toggle").then((m) => m.PurposeToggle));
