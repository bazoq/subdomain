/**
 * Real-estate storefront kit. Theme-agnostic; every component takes `ctx: SiteContext`.
 * Server: PropertyCard, PropertyGrid, PropertyDetail (async, resolves agent), FeaturedProperties.
 * Client: PropertySearch, PropertyGallery, InquiryForm.
 * PropertyDetail / FeaturedProperties fetch data (server-only) — import this barrel from server components only.
 */
export { PropertyCard, propertyLocation } from "./property-card";
export { PropertyGrid, PropertiesPagination } from "./property-grid";
export { PropertySearch } from "./islands";
export type { PropertySearchValues } from "./property-search";
export { PropertyGallery } from "./islands";
export { PropertyDetail } from "./property-detail";
export { InquiryForm } from "./islands";
export { FeaturedProperties } from "./featured-properties";
export { propertyPrice, areaText, purposeLabel, typeLabel, areaUnitLabel, propertiesHref, mapEmbedUrl, videoEmbedUrl } from "../helpers";
export { rs as realestateStrings } from "../strings";
