-- AlterTable
ALTER TABLE "public"."SubscriptionPlan" ADD COLUMN     "ctaText" TEXT,
ADD COLUMN     "isPopular" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "limitations" JSONB,
ADD COLUMN     "marketingFeatures" JSONB;
