/**
 * Travel storefront kit. Theme-agnostic; every component takes `ctx: SiteContext`.
 * Server: PackageCard, PackageGrid, PackageDetail, PackageSearch, FeaturedPackages, UmrahHighlights.
 * Client: PackageTabs, ItineraryAccordion, PackageGallery, BookingForm.
 * FeaturedPackages / UmrahHighlights fetch data (server-only) — import this barrel from server components only.
 */
export { PackageCard } from "./package-card";
export { PackageGrid, PackagesPagination } from "./package-grid";
export { PackageTabs } from "./islands";
export { PackageDetail } from "./package-detail";
export { ItineraryAccordion } from "./islands";
export { PackageGallery } from "./islands";
export { BookingForm } from "./islands";
export { PackageSearch } from "./package-search";
export { FeaturedPackages } from "./featured-packages";
export { UmrahHighlights } from "./umrah-highlights";
export { kindLabel, durationText, packageDestination, packagesHref, parseItinerary, parseLocalizedList, parseDepartures } from "../helpers";
export { ts as travelStrings } from "../strings";
