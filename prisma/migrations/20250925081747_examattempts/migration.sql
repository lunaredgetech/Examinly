/*
  Warnings:

  - A unique constraint covering the columns `[studentId,examId,attemptNumber]` on the table `ExamResult` will be added. If there are existing duplicate values, this will fail.

*/
-- DropIndex
DROP INDEX "public"."ExamResult_studentId_examId_key";

-- AlterTable
ALTER TABLE "public"."ExamResult" ADD COLUMN     "attemptNumber" INTEGER NOT NULL DEFAULT 1,
ADD COLUMN     "isLatestAttempt" BOOLEAN NOT NULL DEFAULT true;

-- CreateIndex
CREATE INDEX "ExamResult_studentId_examId_isLatestAttempt_idx" ON "public"."ExamResult"("studentId", "examId", "isLatestAttempt");

-- CreateIndex
CREATE UNIQUE INDEX "ExamResult_studentId_examId_attemptNumber_key" ON "public"."ExamResult"("studentId", "examId", "attemptNumber");
