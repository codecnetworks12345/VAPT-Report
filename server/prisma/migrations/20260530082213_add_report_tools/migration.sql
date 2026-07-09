-- CreateTable
CREATE TABLE "report_tools" (
    "id" TEXT NOT NULL,
    "reportId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "version" TEXT,
    "source" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "report_tools_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "report_tools_reportId_idx" ON "report_tools"("reportId");

-- AddForeignKey
ALTER TABLE "report_tools" ADD CONSTRAINT "report_tools_reportId_fkey" FOREIGN KEY ("reportId") REFERENCES "reports"("id") ON DELETE CASCADE ON UPDATE CASCADE;
