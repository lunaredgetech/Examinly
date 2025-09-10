-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "public"."QuestionType" ADD VALUE 'AUDIO_RESPONSE';
ALTER TYPE "public"."QuestionType" ADD VALUE 'VIDEO_RESPONSE';
ALTER TYPE "public"."QuestionType" ADD VALUE 'ORDERING';
ALTER TYPE "public"."QuestionType" ADD VALUE 'HOTSPOT';
ALTER TYPE "public"."QuestionType" ADD VALUE 'CLOZE_TEST';
