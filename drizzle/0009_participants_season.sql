-- Entries (participants) belong to a season. Existing rows get the season their picks are in,
-- else the active season, else the earliest season.
-- Every statement is safe to re-run: the neon-http migrator is not transactional.
ALTER TABLE "ampplayoffs"."participants" ADD COLUMN IF NOT EXISTS "season_id" integer;--> statement-breakpoint
UPDATE "ampplayoffs"."participants" p SET "season_id" = COALESCE(
  (SELECT MIN(r."season_id") FROM "ampplayoffs"."roster_entries" r WHERE r."participant_id" = p."id"),
  (SELECT s."id" FROM "ampplayoffs"."seasons" s WHERE s."is_active" ORDER BY s."id" LIMIT 1),
  (SELECT MIN(s."id") FROM "ampplayoffs"."seasons" s)
) WHERE p."season_id" IS NULL;--> statement-breakpoint
ALTER TABLE "ampplayoffs"."participants" ALTER COLUMN "season_id" SET NOT NULL;--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "ampplayoffs"."participants" ADD CONSTRAINT "participants_season_id_seasons_id_fk" FOREIGN KEY ("season_id") REFERENCES "ampplayoffs"."seasons"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "participants_season_id_idx" ON "ampplayoffs"."participants" ("season_id");
