-- AlterTable
ALTER TABLE "Match" ADD COLUMN     "score_type" TEXT DEFAULT 'Regular',
ADD COLUMN     "win_method" TEXT DEFAULT 'Decision';
