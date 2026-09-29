-- Localize plain-text display columns (Urdu pages used to show English for these).
-- Every converted column becomes JSONB holding a LocalizedString { "en": …, "ur"?: … } (TeamMember.specialties:
-- a JSON array of LocalizedString). Existing text is kept losslessly as the English value; NULL / blank
-- becomes '{}' (or '[]'), which the app renders as "not set" exactly like NULL before.
--
-- Columns that double as filter / URL keys stay plain text:
--   * TravelPackage.destination is the /packages?destination= key and the destinations facet, so it keeps
--     its English value and gets a companion "destinationLabel" JSONB column (display label, '{}' = use the key).
--   * Job.type / Job.country are filter keys and are localized in code (jobTypeLabel / jobCountryLabel).
--
-- Hand-written; equivalent to
--   prisma migrate diff --from-schema <previous schema> --to-schema prisma/schema.prisma --script
-- plus the USING / UPDATE clauses that carry the data over.

-- DeliveryZone.name: TEXT NOT NULL -> JSONB NOT NULL
ALTER TABLE "DeliveryZone"
  ALTER COLUMN "name" TYPE JSONB USING jsonb_build_object('en', "name");

-- Job.salaryText: TEXT NULL -> JSONB NOT NULL DEFAULT '{}'
ALTER TABLE "Job"
  ALTER COLUMN "salaryText" TYPE JSONB
    USING CASE WHEN "salaryText" IS NULL OR btrim("salaryText") = '' THEN '{}'::jsonb ELSE jsonb_build_object('en', "salaryText") END,
  ALTER COLUMN "salaryText" SET DEFAULT '{}',
  ALTER COLUMN "salaryText" SET NOT NULL;

-- Job.experience: TEXT NULL -> JSONB NOT NULL DEFAULT '{}' (free text such as "BSN + 2 years ICU")
ALTER TABLE "Job"
  ALTER COLUMN "experience" TYPE JSONB
    USING CASE WHEN "experience" IS NULL OR btrim("experience") = '' THEN '{}'::jsonb ELSE jsonb_build_object('en', "experience") END,
  ALTER COLUMN "experience" SET DEFAULT '{}',
  ALTER COLUMN "experience" SET NOT NULL;

-- TravelPackage.priceNote: TEXT NULL -> JSONB NOT NULL DEFAULT '{}'
ALTER TABLE "TravelPackage"
  ALTER COLUMN "priceNote" TYPE JSONB
    USING CASE WHEN "priceNote" IS NULL OR btrim("priceNote") = '' THEN '{}'::jsonb ELSE jsonb_build_object('en', "priceNote") END,
  ALTER COLUMN "priceNote" SET DEFAULT '{}',
  ALTER COLUMN "priceNote" SET NOT NULL;

-- TravelPackage.destinationLabel: new display label next to the English destination key
ALTER TABLE "TravelPackage" ADD COLUMN "destinationLabel" JSONB NOT NULL DEFAULT '{}';

-- Service.priceNote: TEXT NULL -> JSONB NOT NULL DEFAULT '{}'
ALTER TABLE "Service"
  ALTER COLUMN "priceNote" TYPE JSONB
    USING CASE WHEN "priceNote" IS NULL OR btrim("priceNote") = '' THEN '{}'::jsonb ELSE jsonb_build_object('en', "priceNote") END,
  ALTER COLUMN "priceNote" SET DEFAULT '{}',
  ALTER COLUMN "priceNote" SET NOT NULL;

-- Testimonial.role: TEXT NULL -> JSONB NOT NULL DEFAULT '{}'
ALTER TABLE "Testimonial"
  ALTER COLUMN "role" TYPE JSONB
    USING CASE WHEN "role" IS NULL OR btrim("role") = '' THEN '{}'::jsonb ELSE jsonb_build_object('en', "role") END,
  ALTER COLUMN "role" SET DEFAULT '{}',
  ALTER COLUMN "role" SET NOT NULL;

-- TeamMember.specialties: TEXT[] -> JSONB array of LocalizedString (order kept).
-- ALTER COLUMN … USING cannot contain a subquery, so the array goes through a new column.
ALTER TABLE "TeamMember" ADD COLUMN "specialties_localized" JSONB NOT NULL DEFAULT '[]';
UPDATE "TeamMember" AS m
SET "specialties_localized" = COALESCE(
  (
    SELECT jsonb_agg(jsonb_build_object('en', s.v) ORDER BY s.ord)
    FROM unnest(m."specialties") WITH ORDINALITY AS s(v, ord)
    WHERE s.v IS NOT NULL AND btrim(s.v) <> ''
  ),
  '[]'::jsonb
);
ALTER TABLE "TeamMember" DROP COLUMN "specialties";
ALTER TABLE "TeamMember" RENAME COLUMN "specialties_localized" TO "specialties";
