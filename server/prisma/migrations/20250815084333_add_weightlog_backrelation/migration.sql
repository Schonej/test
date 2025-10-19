-- CreateEnum
CREATE TYPE "WeighInMode" AS ENUM ('ONSITE', 'HOME', 'HYBRID');

-- CreateEnum
CREATE TYPE "MassUnit" AS ENUM ('LBS', 'KG');

-- CreateEnum
CREATE TYPE "WeighInSource" AS ENUM ('ONSITE', 'HOME');

-- CreateEnum
CREATE TYPE "WeighInStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');

-- CreateEnum
CREATE TYPE "WeightLogSource" AS ENUM ('SELF', 'COACH', 'SCALE', 'UNKNOWN');

-- AlterTable
ALTER TABLE "Tournament" ADD COLUMN     "weigh_in_end_at" TIMESTAMP(3),
ADD COLUMN     "weigh_in_location" TEXT,
ADD COLUMN     "weigh_in_mode" "WeighInMode" NOT NULL DEFAULT 'ONSITE',
ADD COLUMN     "weigh_in_notes" TEXT,
ADD COLUMN     "weigh_in_require_attestation" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "weigh_in_require_photo" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "weigh_in_start_at" TIMESTAMP(3),
ADD COLUMN     "weigh_in_unit" "MassUnit" NOT NULL DEFAULT 'LBS',
ADD COLUMN     "weigh_in_variance_lbs" INTEGER;

-- AlterTable
ALTER TABLE "TournamentWrestler" ALTER COLUMN "weight_class" SET DATA TYPE TEXT;

-- AlterTable
ALTER TABLE "WeighIn" ADD COLUMN     "attestedByParent" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "photoUrl" TEXT,
ADD COLUMN     "reviewNotes" TEXT,
ADD COLUMN     "source" "WeighInSource" NOT NULL DEFAULT 'ONSITE',
ADD COLUMN     "status" "WeighInStatus" NOT NULL DEFAULT 'PENDING',
ADD COLUMN     "verifiedAt" TIMESTAMP(3),
ADD COLUMN     "verifiedByUserId" INTEGER;

-- CreateTable
CREATE TABLE "WeightLog" (
    "id" SERIAL NOT NULL,
    "userId" INTEGER NOT NULL,
    "weight" INTEGER NOT NULL,
    "unit" "MassUnit" NOT NULL DEFAULT 'LBS',
    "source" "WeightLogSource" NOT NULL DEFAULT 'UNKNOWN',
    "recorded_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "notes" TEXT,
    "tournamentId" INTEGER,

    CONSTRAINT "WeightLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WeightGoal" (
    "id" SERIAL NOT NULL,
    "userId" INTEGER NOT NULL,
    "target_weight" INTEGER NOT NULL,
    "unit" "MassUnit" NOT NULL DEFAULT 'LBS',
    "target_date" TIMESTAMP(3),
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "notes" TEXT,

    CONSTRAINT "WeightGoal_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "WeightLog_userId_recorded_at_idx" ON "WeightLog"("userId", "recorded_at");

-- CreateIndex
CREATE INDEX "WeightGoal_userId_is_active_idx" ON "WeightGoal"("userId", "is_active");

-- CreateIndex
CREATE INDEX "WeighIn_tournamentId_userId_status_idx" ON "WeighIn"("tournamentId", "userId", "status");

-- AddForeignKey
ALTER TABLE "WeighIn" ADD CONSTRAINT "WeighIn_verifiedByUserId_fkey" FOREIGN KEY ("verifiedByUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WeightLog" ADD CONSTRAINT "WeightLog_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WeightLog" ADD CONSTRAINT "WeightLog_tournamentId_fkey" FOREIGN KEY ("tournamentId") REFERENCES "Tournament"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WeightGoal" ADD CONSTRAINT "WeightGoal_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
