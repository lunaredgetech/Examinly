/*
  Warnings:

  - You are about to drop the column `gradeId` on the `Course` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[code]` on the table `Course` will be added. If there are existing duplicate values, this will fail.

*/

-- CreateTable first (before data migration)
CREATE TABLE "public"."CourseGrade" (
    "id" TEXT NOT NULL,
    "courseId" TEXT NOT NULL,
    "gradeId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CourseGrade_pkey" PRIMARY KEY ("id")
);

-- Migrate existing course-grade relationships to junction table
-- This preserves all existing course-to-grade assignments
INSERT INTO "public"."CourseGrade" ("id", "courseId", "gradeId", "createdAt")
SELECT 
    gen_random_uuid() as "id",
    "id" as "courseId",
    "gradeId",
    CURRENT_TIMESTAMP as "createdAt"
FROM "public"."Course"
WHERE "gradeId" IS NOT NULL;

-- Now safe to drop the old relationship
-- DropForeignKey
ALTER TABLE "public"."Course" DROP CONSTRAINT "Course_gradeId_fkey";

-- DropIndex
DROP INDEX "public"."Course_code_gradeId_key";

-- AlterTable
ALTER TABLE "public"."Course" DROP COLUMN "gradeId";

-- CreateIndex
CREATE INDEX "CourseGrade_gradeId_idx" ON "public"."CourseGrade"("gradeId");

-- CreateIndex
CREATE INDEX "CourseGrade_courseId_idx" ON "public"."CourseGrade"("courseId");

-- CreateIndex
CREATE UNIQUE INDEX "CourseGrade_courseId_gradeId_key" ON "public"."CourseGrade"("courseId", "gradeId");

-- CreateIndex
CREATE UNIQUE INDEX "Course_code_key" ON "public"."Course"("code");

-- AddForeignKey
ALTER TABLE "public"."CourseGrade" ADD CONSTRAINT "CourseGrade_courseId_fkey" FOREIGN KEY ("courseId") REFERENCES "public"."Course"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."CourseGrade" ADD CONSTRAINT "CourseGrade_gradeId_fkey" FOREIGN KEY ("gradeId") REFERENCES "public"."Grade"("id") ON DELETE CASCADE ON UPDATE CASCADE;