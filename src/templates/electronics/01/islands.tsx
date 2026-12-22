"use client";

/*
 * Lazy client islands of templates/electronics/01. Server components (templates, module blocks, the
 * barrel) import Client Components from here, never from their files: every Client Component a template can reach
 * lands in the shared layout bundle of all 84 templates, while a `next/dynamic` import is loaded only by pages that
 * render it (server-rendered, chunk preloaded). tests/unit/client-boundaries.test.ts enforces it.
 */
import dynamic from "next/dynamic";

export const HideOnRoute = dynamic(() => import("./route-gate").then((m) => m.HideOnRoute));
export const HeroDots = dynamic(() => import("./hero-dots").then((m) => m.HeroDots));
