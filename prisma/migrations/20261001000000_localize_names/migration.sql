-- Localize person names: Urdu pages used to show Latin-script names for reviewers and team members.
-- TeamMember.name and Testimonial.name become JSONB holding a LocalizedString { "en": …, "ur"?: … }.
-- The existing text is kept losslessly as the English value. Both columns were NOT NULL, so every row
-- has a value; a blank one becomes { "en": "" } and renders as before.
--
-- TeamMember.slug is unchanged: it stays the plain /team/[slug] URL key (made from the English name),
-- so existing team links keep working.
--
-- Hand-written; equivalent to
--   prisma migrate diff --from-schema <previous schema> --to-schema prisma/schema.prisma --script
-- plus the USING clauses that carry the data over.

-- TeamMember.name: TEXT NOT NULL -> JSONB NOT NULL
ALTER TABLE "TeamMember"
  ALTER COLUMN "name" TYPE JSONB USING jsonb_build_object('en', "name");

-- Testimonial.name: TEXT NOT NULL -> JSONB NOT NULL
ALTER TABLE "Testimonial"
  ALTER COLUMN "name" TYPE JSONB USING jsonb_build_object('en', "name");
