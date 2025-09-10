/*
  Warnings:

  - You are about to drop the column `gradeId` on the `Exam` table. All the data in the column will be lost.

*/
-- DropForeignKey
ALTER TABLE "public"."Exam" DROP CONSTRAINT "Exam_gradeId_fkey";

-- AlterTable
ALTER TABLE "public"."Exam" DROP COLUMN "gradeId";
