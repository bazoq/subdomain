"use client";

/*
 * Lazy client islands of modules/travel/ui. Server components (templates, module blocks, the
 * barrel) import Client Components from here, never from their files: every Client Component a template can reach
 * lands in the shared layout bundle of all 84 templates, while a `next/dynamic` import is loaded only by pages that
 * render it (server-rendered, chunk preloaded). tests/unit/client-boundaries.test.ts enforces it.
 */
import dynamic from "next/dynamic";

export const BookingForm = dynamic(() => import("./booking-form").then((m) => m.BookingForm));
export const PackageGallery = dynamic(() => import("./gallery").then((m) => m.PackageGallery));
export const ItineraryAccordion = dynamic(() => import("./itinerary-accordion").then((m) => m.ItineraryAccordion));
export const PackageTabs = dynamic(() => import("./package-tabs").then((m) => m.PackageTabs));
