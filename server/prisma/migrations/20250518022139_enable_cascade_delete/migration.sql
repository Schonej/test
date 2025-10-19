-- prisma/migrations/20250518022139_enable_cascade_delete/migration.sql

-- 1) Drop the old foreign key on "Match"."tournamentId"
ALTER TABLE "Match"
  DROP CONSTRAINT IF EXISTS "Match_tournamentId_fkey";

-- 2) Add (or alter) the "round_label" column as TEXT
ALTER TABLE "Match"
  ADD COLUMN IF NOT EXISTS "round_label" TEXT;

-- 3) Re‐create the foreign key on "tournamentId" with ON DELETE CASCADE
ALTER TABLE "Match"
  ADD CONSTRAINT "Match_tournamentId_fkey"
    FOREIGN KEY ("tournamentId") REFERENCES "Tournament"("id")
      ON UPDATE CASCADE
      ON DELETE CASCADE;
