-- AlterTable
ALTER TABLE "public"."ParentStudentSetting" ADD COLUMN     "allowAnswerSheetViewing" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "allowResultViewing" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "examSpecificSettings" JSONB;
