-- Localize the property location line: Urdu pages showed the Latin "Bahria Town Sector C, Lahore".
-- Property.location stays plain TEXT: it is the English text the admin types and the keyword-search key
-- (/properties?q= matches it with ILIKE). A companion "locationLabel" JSONB column holds the display
-- LocalizedString { "en": …, "ur"?: … }; '{}' (every existing row) means "show location as before".
-- Same pattern as TravelPackage.destination / destinationLabel (20260930000000_localize_display_columns).
--
-- Hand-written; equivalent to
--   prisma migrate diff --from-schema <previous schema> --to-schema prisma/schema.prisma --script

ALTER TABLE "Property" ADD COLUMN "locationLabel" JSONB NOT NULL DEFAULT '{}';
