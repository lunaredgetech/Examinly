-- CreateTable
CREATE TABLE "public"."ImprovementRecommendation" (
    "id" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "priority" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "actionItems" TEXT[],
    "subjectFocus" TEXT,
    "topicFocus" TEXT[],
    "estimatedTimeInvestment" TEXT NOT NULL,
    "expectedImprovementRange" TEXT NOT NULL,
    "resources" JSONB,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "completedActions" TEXT[],
    "dateGenerated" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lastUpdated" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ImprovementRecommendation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."StudentPreference" (
    "id" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "enableRecommendations" BOOLEAN NOT NULL DEFAULT true,
    "preferredStudyTime" TEXT,
    "studyGoal" TEXT,
    "weaknessThreshold" INTEGER NOT NULL DEFAULT 60,
    "reminderFrequency" TEXT NOT NULL DEFAULT 'weekly',
    "preferredResourceTypes" TEXT[],
    "difficultyPreference" TEXT NOT NULL DEFAULT 'adaptive',
    "shareProgressWithParents" BOOLEAN NOT NULL DEFAULT true,
    "allowDataAnalysis" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "StudentPreference_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."ImprovementProgress" (
    "id" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "recommendationId" TEXT NOT NULL,
    "actionItemIndex" INTEGER NOT NULL,
    "completedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "notes" TEXT,

    CONSTRAINT "ImprovementProgress_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ImprovementRecommendation_studentId_isActive_idx" ON "public"."ImprovementRecommendation"("studentId", "isActive");

-- CreateIndex
CREATE INDEX "ImprovementRecommendation_dateGenerated_idx" ON "public"."ImprovementRecommendation"("dateGenerated");

-- CreateIndex
CREATE UNIQUE INDEX "StudentPreference_studentId_key" ON "public"."StudentPreference"("studentId");

-- CreateIndex
CREATE INDEX "ImprovementProgress_studentId_idx" ON "public"."ImprovementProgress"("studentId");

-- CreateIndex
CREATE UNIQUE INDEX "ImprovementProgress_recommendationId_actionItemIndex_key" ON "public"."ImprovementProgress"("recommendationId", "actionItemIndex");

-- AddForeignKey
ALTER TABLE "public"."ImprovementRecommendation" ADD CONSTRAINT "ImprovementRecommendation_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "public"."User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."StudentPreference" ADD CONSTRAINT "StudentPreference_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "public"."User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."ImprovementProgress" ADD CONSTRAINT "ImprovementProgress_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "public"."User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."ImprovementProgress" ADD CONSTRAINT "ImprovementProgress_recommendationId_fkey" FOREIGN KEY ("recommendationId") REFERENCES "public"."ImprovementRecommendation"("id") ON DELETE CASCADE ON UPDATE CASCADE;
