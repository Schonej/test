-- prisma/migrations/20250604_add_experience_level/migration.sql

ALTER TABLE "User"
  ADD COLUMN IF NOT EXISTS "experience_level" VARCHAR(50);
