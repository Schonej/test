/*
  Warnings:

  - You are about to drop the column `coachId` on the `TeamClub` table. All the data in the column will be lost.

*/
-- DropForeignKey
ALTER TABLE "TeamClub" DROP CONSTRAINT "TeamClub_coachId_fkey";

-- DropIndex
DROP INDEX "TeamClub_coachId_key";

-- AlterTable
ALTER TABLE "TeamClub" DROP COLUMN "coachId";

-- CreateTable
CREATE TABLE "TeamCoach" (
    "id" SERIAL NOT NULL,
    "coachId" INTEGER NOT NULL,
    "teamId" INTEGER NOT NULL,
    "assigned_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "is_test" BOOLEAN DEFAULT false,

    CONSTRAINT "TeamCoach_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "TeamCoach_coachId_teamId_key" ON "TeamCoach"("coachId", "teamId");

-- AddForeignKey
ALTER TABLE "TeamCoach" ADD CONSTRAINT "TeamCoach_coachId_fkey" FOREIGN KEY ("coachId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TeamCoach" ADD CONSTRAINT "TeamCoach_teamId_fkey" FOREIGN KEY ("teamId") REFERENCES "TeamClub"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
