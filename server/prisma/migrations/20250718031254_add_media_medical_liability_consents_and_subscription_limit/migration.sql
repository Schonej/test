/*
  Warnings:

  - Added the required column `plan` to the `Subscription` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "Subscription" ADD COLUMN     "followLimit" INTEGER DEFAULT 2,
ADD COLUMN     "plan" VARCHAR(50) NOT NULL;

-- AlterTable
ALTER TABLE "TournamentWrestler" ADD COLUMN     "liabilityConsent" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "liabilityConsentAt" TIMESTAMP(3),
ADD COLUMN     "liabilityConsentBy" INTEGER,
ADD COLUMN     "mediaConsent" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "mediaConsentAt" TIMESTAMP(3),
ADD COLUMN     "mediaConsentBy" INTEGER,
ADD COLUMN     "medicalConsent" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "medicalConsentAt" TIMESTAMP(3),
ADD COLUMN     "medicalConsentBy" INTEGER;

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "isMinor" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "pendingConsent" BOOLEAN NOT NULL DEFAULT false,
ALTER COLUMN "date_of_birth" SET DATA TYPE DATE;

-- CreateTable
CREATE TABLE "SignupRequest" (
    "id" SERIAL NOT NULL,
    "email" TEXT NOT NULL,
    "password" TEXT NOT NULL,
    "role" "Role" NOT NULL,
    "dateOfBirth" DATE NOT NULL,
    "data" JSONB NOT NULL,
    "token" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "parentEmail" VARCHAR(255),

    CONSTRAINT "SignupRequest_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MediaConsent" (
    "id" SERIAL NOT NULL,
    "tournamentId" INTEGER NOT NULL,
    "userId" INTEGER NOT NULL,
    "parentId" INTEGER NOT NULL,
    "consentGiven" BOOLEAN NOT NULL DEFAULT false,
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MediaConsent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MedicalConsent" (
    "id" SERIAL NOT NULL,
    "tournamentId" INTEGER NOT NULL,
    "userId" INTEGER NOT NULL,
    "parentId" INTEGER NOT NULL,
    "consentGiven" BOOLEAN NOT NULL DEFAULT false,
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MedicalConsent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LiabilityConsent" (
    "id" SERIAL NOT NULL,
    "tournamentId" INTEGER NOT NULL,
    "parentId" INTEGER NOT NULL,
    "consentGiven" BOOLEAN NOT NULL DEFAULT false,
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "LiabilityConsent_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "SignupRequest_email_key" ON "SignupRequest"("email");

-- CreateIndex
CREATE UNIQUE INDEX "SignupRequest_token_key" ON "SignupRequest"("token");

-- CreateIndex
CREATE INDEX "SignupRequest_expiresAt_idx" ON "SignupRequest"("expiresAt");

-- CreateIndex
CREATE INDEX "SignupRequest_parentEmail_idx" ON "SignupRequest"("parentEmail");

-- CreateIndex
CREATE INDEX "MediaConsent_tournamentId_userId_parentId_idx" ON "MediaConsent"("tournamentId", "userId", "parentId");

-- CreateIndex
CREATE UNIQUE INDEX "MediaConsent_tournamentId_userId_key" ON "MediaConsent"("tournamentId", "userId");

-- CreateIndex
CREATE INDEX "MedicalConsent_tournamentId_userId_parentId_idx" ON "MedicalConsent"("tournamentId", "userId", "parentId");

-- CreateIndex
CREATE UNIQUE INDEX "MedicalConsent_tournamentId_userId_key" ON "MedicalConsent"("tournamentId", "userId");

-- CreateIndex
CREATE INDEX "LiabilityConsent_tournamentId_parentId_idx" ON "LiabilityConsent"("tournamentId", "parentId");

-- CreateIndex
CREATE UNIQUE INDEX "LiabilityConsent_tournamentId_parentId_key" ON "LiabilityConsent"("tournamentId", "parentId");

-- CreateIndex
CREATE INDEX "TournamentWrestler_tournamentId_liabilityConsentBy_idx" ON "TournamentWrestler"("tournamentId", "liabilityConsentBy");

-- CreateIndex
CREATE INDEX "TournamentWrestler_tournamentId_medicalConsentBy_idx" ON "TournamentWrestler"("tournamentId", "medicalConsentBy");

-- CreateIndex
CREATE INDEX "TournamentWrestler_tournamentId_mediaConsentBy_idx" ON "TournamentWrestler"("tournamentId", "mediaConsentBy");

-- AddForeignKey
ALTER TABLE "MediaConsent" ADD CONSTRAINT "MediaConsent_tournamentId_fkey" FOREIGN KEY ("tournamentId") REFERENCES "Tournament"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MediaConsent" ADD CONSTRAINT "MediaConsent_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MediaConsent" ADD CONSTRAINT "MediaConsent_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MedicalConsent" ADD CONSTRAINT "MedicalConsent_tournamentId_fkey" FOREIGN KEY ("tournamentId") REFERENCES "Tournament"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MedicalConsent" ADD CONSTRAINT "MedicalConsent_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MedicalConsent" ADD CONSTRAINT "MedicalConsent_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LiabilityConsent" ADD CONSTRAINT "LiabilityConsent_tournamentId_fkey" FOREIGN KEY ("tournamentId") REFERENCES "Tournament"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LiabilityConsent" ADD CONSTRAINT "LiabilityConsent_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
