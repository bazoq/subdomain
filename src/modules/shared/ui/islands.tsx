"use client";

/*
 * Lazy client islands of modules/shared/ui. Server components (templates, module blocks, the
 * barrel) import Client Components from here, never from their files: every Client Component a template can reach
 * lands in the shared layout bundle of all 84 templates, while a `next/dynamic` import is loaded only by pages that
 * render it (server-rendered, chunk preloaded). tests/unit/client-boundaries.test.ts enforces it.
 */
import dynamic from "next/dynamic";

export const AnnouncementBarClient = dynamic(() => import("./announcement-bar-client").then((m) => m.AnnouncementBarClient));
export const FaqAccordion = dynamic(() => import("./faq-accordion").then((m) => m.FaqAccordion));
export const FooterTodayHoursView = dynamic(() => import("./footer-today-hours").then((m) => m.FooterTodayHoursView));
export const GalleryGrid = dynamic(() => import("./gallery-grid").then((m) => m.GalleryGrid));
export const HeaderNav = dynamic(() => import("./header-nav").then((m) => m.HeaderNav));
export const HoursTableView = dynamic(() => import("./hours-table-client").then((m) => m.HoursTableView));
export const TestimonialsCarousel = dynamic(() => import("./testimonials-carousel").then((m) => m.TestimonialsCarousel));
export const TodayHours = dynamic(() => import("./today-hours").then((m) => m.TodayHours));
