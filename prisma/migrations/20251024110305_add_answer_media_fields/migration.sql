-- AlterTable
ALTER TABLE "public"."AnswerMedia" ADD COLUMN     "alt" TEXT,
ADD COLUMN     "caption" TEXT,
ADD COLUMN     "order" INTEGER NOT NULL DEFAULT 0;
