-- CreateTable
CREATE TABLE "public"."ExamAssignment" (
    "id" TEXT NOT NULL,
    "examId" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "parentId" TEXT NOT NULL,
    "assignedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "dueAt" TIMESTAMP(3),
    "status" TEXT NOT NULL DEFAULT 'ASSIGNED',
    "notes" TEXT,

    CONSTRAINT "ExamAssignment_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ExamAssignment_studentId_idx" ON "public"."ExamAssignment"("studentId");

-- CreateIndex
CREATE INDEX "ExamAssignment_parentId_idx" ON "public"."ExamAssignment"("parentId");

-- CreateIndex
CREATE INDEX "ExamAssignment_examId_idx" ON "public"."ExamAssignment"("examId");

-- CreateIndex
CREATE UNIQUE INDEX "ExamAssignment_examId_studentId_parentId_key" ON "public"."ExamAssignment"("examId", "studentId", "parentId");

-- AddForeignKey
ALTER TABLE "public"."ExamAssignment" ADD CONSTRAINT "ExamAssignment_examId_fkey" FOREIGN KEY ("examId") REFERENCES "public"."Exam"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."ExamAssignment" ADD CONSTRAINT "ExamAssignment_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "public"."User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."ExamAssignment" ADD CONSTRAINT "ExamAssignment_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "public"."User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
