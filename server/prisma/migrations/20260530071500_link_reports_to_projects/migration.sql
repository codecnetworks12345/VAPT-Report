-- Clean up legacy mock project links (e.g. "p-008") that don't reference a real
-- project row, so the foreign key below can be added without violations.
UPDATE "reports"
SET "projectId" = NULL
WHERE "projectId" IS NOT NULL
  AND "projectId" NOT IN (SELECT "id" FROM "projects");

-- One report per (projectId, reportType). NULL projectId rows stay unconstrained
-- (Postgres treats NULLs as distinct in a unique index).
CREATE UNIQUE INDEX "reports_projectId_reportType_key" ON "reports"("projectId", "reportType");

-- Real foreign key: a report belongs to a project; deleting the project removes
-- its reports.
ALTER TABLE "reports"
ADD CONSTRAINT "reports_projectId_fkey"
FOREIGN KEY ("projectId") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;
