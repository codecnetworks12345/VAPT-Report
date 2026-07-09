-- CreateTable
CREATE TABLE "report_scanning_phases" (
    "id" TEXT NOT NULL,
    "reportId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "points" TEXT,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "report_scanning_phases_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "report_scanning_phases_reportId_idx" ON "report_scanning_phases"("reportId");

-- AddForeignKey
ALTER TABLE "report_scanning_phases" ADD CONSTRAINT "report_scanning_phases_reportId_fkey" FOREIGN KEY ("reportId") REFERENCES "reports"("id") ON DELETE CASCADE ON UPDATE CASCADE;
