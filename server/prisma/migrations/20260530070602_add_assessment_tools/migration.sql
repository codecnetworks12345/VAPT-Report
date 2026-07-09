-- CreateTable
CREATE TABLE "assessment_tools" (
    "id" TEXT NOT NULL,
    "assessmentTypeId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "version" TEXT,
    "source" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "assessment_tools_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "assessment_tools_assessmentTypeId_idx" ON "assessment_tools"("assessmentTypeId");

-- AddForeignKey
ALTER TABLE "assessment_tools" ADD CONSTRAINT "assessment_tools_assessmentTypeId_fkey" FOREIGN KEY ("assessmentTypeId") REFERENCES "assessment_types"("id") ON DELETE CASCADE ON UPDATE CASCADE;
