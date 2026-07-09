-- CreateTable
CREATE TABLE "report_methodology" (
    "id" TEXT NOT NULL,
    "reportId" TEXT NOT NULL,
    "objective" TEXT,
    "approach" TEXT,
    "framework" TEXT,
    "activityType" TEXT,
    "auditApproach" TEXT,
    "scanningIntro" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "report_methodology_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "report_methodology_reportId_key" ON "report_methodology"("reportId");

-- AddForeignKey
ALTER TABLE "report_methodology" ADD CONSTRAINT "report_methodology_reportId_fkey" FOREIGN KEY ("reportId") REFERENCES "reports"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Migrate existing Objective/Approach from the reports root into the new section table.
INSERT INTO "report_methodology" ("id", "reportId", "objective", "approach", "updatedAt")
SELECT gen_random_uuid(), "id", "objective", "approach", CURRENT_TIMESTAMP
FROM "reports"
WHERE "objective" IS NOT NULL OR "approach" IS NOT NULL;

-- Drop the moved columns from the reports root.
ALTER TABLE "reports" DROP COLUMN "objective", DROP COLUMN "approach";
