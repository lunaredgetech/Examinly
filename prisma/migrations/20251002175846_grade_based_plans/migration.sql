/*
  Warnings:

  - You are about to drop the column `interval` on the `SubscriptionPlan` table. All the data in the column will be lost.
  - You are about to drop the column `intervalCount` on the `SubscriptionPlan` table. All the data in the column will be lost.
  - You are about to drop the column `maxStudents` on the `SubscriptionPlan` table. All the data in the column will be lost.
  - You are about to drop the column `price` on the `SubscriptionPlan` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[parentId,studentId]` on the table `Subscription` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `amount` to the `Subscription` table without a default value. This is not possible if the table is not empty.
  - Added the required column `billingPeriod` to the `Subscription` table without a default value. This is not possible if the table is not empty.
  - Added the required column `gradeLevel` to the `Subscription` table without a default value. This is not possible if the table is not empty.
  - Added the required column `studentId` to the `Subscription` table without a default value. This is not possible if the table is not empty.
  - Added the required column `maxGrade` to the `SubscriptionPlan` table without a default value. This is not possible if the table is not empty.
  - Added the required column `minGrade` to the `SubscriptionPlan` table without a default value. This is not possible if the table is not empty.

*/
-- CreateEnum
CREATE TYPE "public"."BillingPeriod" AS ENUM ('MONTHLY', 'PER_TERM', 'YEARLY');

-- DropIndex
DROP INDEX "public"."Subscription_parentId_key";

-- AlterTable
ALTER TABLE "public"."Subscription" ADD COLUMN     "amount" DECIMAL(10,2) NOT NULL,
ADD COLUMN     "billingPeriod" "public"."BillingPeriod" NOT NULL,
ADD COLUMN     "currency" TEXT NOT NULL DEFAULT 'KES',
ADD COLUMN     "gradeLevel" INTEGER NOT NULL,
ADD COLUMN     "studentId" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "public"."SubscriptionPlan" DROP COLUMN "interval",
DROP COLUMN "intervalCount",
DROP COLUMN "maxStudents",
DROP COLUMN "price",
ADD COLUMN     "maxGrade" INTEGER NOT NULL,
ADD COLUMN     "minGrade" INTEGER NOT NULL,
ADD COLUMN     "monthlyPrice" DECIMAL(10,2),
ADD COLUMN     "termPrice" DECIMAL(10,2),
ADD COLUMN     "yearlyPrice" DECIMAL(10,2);

-- DropEnum
DROP TYPE "public"."PlanInterval";

-- CreateIndex
CREATE UNIQUE INDEX "Subscription_parentId_studentId_key" ON "public"."Subscription"("parentId", "studentId");

-- AddForeignKey
ALTER TABLE "public"."Subscription" ADD CONSTRAINT "Subscription_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "public"."User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
