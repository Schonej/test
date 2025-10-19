-- CreateEnum
CREATE TYPE "AffiliationType" AS ENUM ('OPEN', 'SCHOOL', 'CLUB');

-- AlterTable
ALTER TABLE "Tournament" ADD COLUMN     "affiliationId" INTEGER,
ADD COLUMN     "affiliationType" "AffiliationType" NOT NULL DEFAULT 'OPEN';
