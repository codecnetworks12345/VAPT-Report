-- CreateTable
CREATE TABLE "report_findings" (
    "id" TEXT NOT NULL,
    "reportId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "affectedAsset" TEXT,
    "cveCwe" TEXT,
    "cvss" TEXT,
    "severity" TEXT NOT NULL DEFAULT 'Medium',
    "newOrRepeat" TEXT DEFAULT 'New',
    "reference" TEXT,
    "actionableOneLiner" TEXT,
    "description" TEXT,
    "impact" TEXT,
    "recommendation" TEXT,
    "pocText" TEXT,
    "evidenceImages" TEXT[],
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "report_findings_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "report_findings_reportId_idx" ON "report_findings"("reportId");

-- AddForeignKey
ALTER TABLE "report_findings" ADD CONSTRAINT "report_findings_reportId_fkey" FOREIGN KEY ("reportId") REFERENCES "reports"("id") ON DELETE CASCADE ON UPDATE CASCADE;
