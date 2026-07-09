-- CreateTable
CREATE TABLE "report_engagement_scope" (
    "id" TEXT NOT NULL,
    "reportId" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "criticality" TEXT NOT NULL,
    "internalIp" TEXT,
    "url" TEXT,
    "publicIp" TEXT,
    "location" TEXT,
    "hash" TEXT,
    "version" TEXT,
    "other" TEXT,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "report_engagement_scope_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "report_engagement_scope_reportId_idx" ON "report_engagement_scope"("reportId");

-- AddForeignKey
ALTER TABLE "report_engagement_scope" ADD CONSTRAINT "report_engagement_scope_reportId_fkey" FOREIGN KEY ("reportId") REFERENCES "reports"("id") ON DELETE CASCADE ON UPDATE CASCADE;
