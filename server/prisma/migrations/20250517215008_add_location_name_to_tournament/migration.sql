/*
  Warnings:

  - The values [CANCELED] on the enum `RegistrationStatus` will be removed. If these variants are still used in the database, this will fail.

*/
-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "NotificationType" ADD VALUE 'IN_THE_HOLE';
ALTER TYPE "NotificationType" ADD VALUE 'MATCH_AWARENESS';

-- AlterEnum
BEGIN;
CREATE TYPE "RegistrationStatus_new" AS ENUM ('PENDING', 'PAID', 'CANCELLED');
ALTER TABLE "TournamentRegistration" ALTER COLUMN "status" DROP DEFAULT;
ALTER TABLE "TournamentRegistration" ALTER COLUMN "status" TYPE "RegistrationStatus_new" USING ("status"::text::"RegistrationStatus_new");
ALTER TYPE "RegistrationStatus" RENAME TO "RegistrationStatus_old";
ALTER TYPE "RegistrationStatus_new" RENAME TO "RegistrationStatus";
DROP TYPE "RegistrationStatus_old";
ALTER TABLE "TournamentRegistration" ALTER COLUMN "status" SET DEFAULT 'PENDING';
COMMIT;

-- AlterTable
ALTER TABLE "Match" ADD COLUMN     "division" "Division",
ADD COLUMN     "weight_class" TEXT;

-- AlterTable
ALTER TABLE "Tournament" ADD COLUMN     "location_venue" TEXT;

-- AlterTable
ALTER TABLE "TournamentWrestler" ADD COLUMN     "weight_class" INTEGER;
