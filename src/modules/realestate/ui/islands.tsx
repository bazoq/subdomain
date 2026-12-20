"use client";

/*
 * Lazy client islands of modules/realestate/ui. Server components (templates, module blocks, the
 * barrel) import Client Components from here, never from their files: every Client Component a template can reach
 * lands in the shared layout bundle of all 84 templates, while a `next/dynamic` import is loaded only by pages that
 * render it (server-rendered, chunk preloaded). tests/unit/client-boundaries.test.ts enforces it.
 */
import dynamic from "next/dynamic";

export const PropertyGallery = dynamic(() => import("./gallery").then((m) => m.PropertyGallery));
export const InquiryForm = dynamic(() => import("./inquiry-form").then((m) => m.InquiryForm));
export const PropertySearch = dynamic(() => import("./property-search").then((m) => m.PropertySearch));
