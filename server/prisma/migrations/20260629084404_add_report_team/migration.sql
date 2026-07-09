-- CreateTable
CREATE TABLE "report_team" (
    "id" TEXT NOT NULL,
    "reportId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "designation" TEXT,
    "email" TEXT,
    "quals" TEXT,
    "certInListed" TEXT,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "report_team_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "report_team_reportId_idx" ON "report_team"("reportId");

-- AddForeignKey
ALTER TABLE "report_team" ADD CONSTRAINT "report_team_reportId_fkey" FOREIGN KEY ("reportId") REFERENCES "reports"("id") ON DELETE CASCADE ON UPDATE CASCADE;
