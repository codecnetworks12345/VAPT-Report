-- ═══════════════════════════════════════════════════════════════════════════
-- Normalization pass (hand-authored — includes data backfills):
--   1. Real enums for report/finding statuses + value cleanup
--   2. CHECK constraints on pseudo-enum string columns
--   3. Unique constraints on reports.documentId and projects.code (with dedupe)
--   4. reports.reportType (name string) → reportTypeId FK to report_types
--   5. Soft delete (deletedAt) + partial unique (projectId, reportTypeId)
--   6. reports.auditTypes text[] → report_audit_types join table
--   7. clients table + FK links from reports and projects (snapshot kept)
--   8. Cover/timeline date columns: text 'DD.MM.YYYY' → date
--   9. report_findings.evidenceImages text[] → report_finding_evidence table
-- ═══════════════════════════════════════════════════════════════════════════

-- ── 1. Enums ────────────────────────────────────────────────────────────────
CREATE TYPE "ReportStatus" AS ENUM ('draft', 'final');
CREATE TYPE "Stage1Status" AS ENUM ('Ongoing', 'Completed');
CREATE TYPE "Stage2Status" AS ENUM ('Due', 'Ongoing', 'Completed');
CREATE TYPE "Severity" AS ENUM ('Critical', 'High', 'Medium', 'Low', 'Informational');
CREATE TYPE "NewOrRepeat" AS ENUM ('New', 'Repeat');

-- Coerce any out-of-vocabulary values before the type change.
UPDATE "reports" SET "status" = 'draft' WHERE "status" IS NULL OR "status" NOT IN ('draft', 'final');
UPDATE "reports" SET "stage1Status" = 'Ongoing' WHERE "stage1Status" IS NOT NULL AND "stage1Status" NOT IN ('Ongoing', 'Completed');
UPDATE "reports" SET "stage2Status" = 'Due' WHERE "stage2Status" IS NOT NULL AND "stage2Status" NOT IN ('Due', 'Ongoing', 'Completed');
UPDATE "report_findings" SET "severity" = 'Medium' WHERE "severity" IS NULL OR "severity" NOT IN ('Critical', 'High', 'Medium', 'Low', 'Informational');
UPDATE "report_findings" SET "newOrRepeat" = 'New' WHERE "newOrRepeat" IS NOT NULL AND "newOrRepeat" NOT IN ('New', 'Repeat');

ALTER TABLE "reports" ALTER COLUMN "status" DROP DEFAULT;
ALTER TABLE "reports" ALTER COLUMN "status" TYPE "ReportStatus" USING "status"::"ReportStatus";
ALTER TABLE "reports" ALTER COLUMN "status" SET DEFAULT 'draft';

ALTER TABLE "reports" ALTER COLUMN "stage1Status" DROP DEFAULT;
ALTER TABLE "reports" ALTER COLUMN "stage1Status" TYPE "Stage1Status" USING "stage1Status"::"Stage1Status";
ALTER TABLE "reports" ALTER COLUMN "stage1Status" SET DEFAULT 'Ongoing';

ALTER TABLE "reports" ALTER COLUMN "stage2Status" DROP DEFAULT;
ALTER TABLE "reports" ALTER COLUMN "stage2Status" TYPE "Stage2Status" USING "stage2Status"::"Stage2Status";
ALTER TABLE "reports" ALTER COLUMN "stage2Status" SET DEFAULT 'Due';

ALTER TABLE "report_findings" ALTER COLUMN "severity" DROP DEFAULT;
ALTER TABLE "report_findings" ALTER COLUMN "severity" TYPE "Severity" USING "severity"::"Severity";
ALTER TABLE "report_findings" ALTER COLUMN "severity" SET DEFAULT 'Medium';

ALTER TABLE "report_findings" ALTER COLUMN "newOrRepeat" DROP DEFAULT;
ALTER TABLE "report_findings" ALTER COLUMN "newOrRepeat" TYPE "NewOrRepeat" USING "newOrRepeat"::"NewOrRepeat";
ALTER TABLE "report_findings" ALTER COLUMN "newOrRepeat" SET DEFAULT 'New';

-- ── 2. CHECK constraints on remaining pseudo-enums ─────────────────────────
UPDATE "report_tools" SET "source" = 'Open Source' WHERE "source" NOT IN ('Open Source', 'Licensed');
ALTER TABLE "report_tools" ADD CONSTRAINT "report_tools_source_check" CHECK ("source" IN ('Open Source', 'Licensed'));

UPDATE "assessment_tools" SET "source" = 'Open Source' WHERE "source" NOT IN ('Open Source', 'Licensed');
ALTER TABLE "assessment_tools" ADD CONSTRAINT "assessment_tools_source_check" CHECK ("source" IN ('Open Source', 'Licensed'));

UPDATE "report_engagement_scope" SET "criticality" = 'High' WHERE "criticality" NOT IN ('Critical', 'High', 'Medium', 'Low');
ALTER TABLE "report_engagement_scope" ADD CONSTRAINT "report_engagement_scope_criticality_check" CHECK ("criticality" IN ('Critical', 'High', 'Medium', 'Low'));

UPDATE "report_team" SET "certInListed" = 'No' WHERE "certInListed" IS NOT NULL AND "certInListed" NOT IN ('Yes', 'No');
ALTER TABLE "report_team" ADD CONSTRAINT "report_team_certInListed_check" CHECK ("certInListed" IN ('Yes', 'No'));

UPDATE "team_members" SET "certInListed" = 'No' WHERE "certInListed" IS NOT NULL AND "certInListed" NOT IN ('Yes', 'No');
ALTER TABLE "team_members" ADD CONSTRAINT "team_members_certInListed_check" CHECK ("certInListed" IN ('Yes', 'No'));

-- ── 3. Unique document IDs and project codes (dedupe first) ────────────────
WITH d AS (
  SELECT "id", ROW_NUMBER() OVER (PARTITION BY "documentId" ORDER BY "createdAt") AS rn
  FROM "reports"
)
UPDATE "reports" r
SET "documentId" = r."documentId" || '-DUP' || d.rn
FROM d
WHERE d."id" = r."id" AND d.rn > 1;

CREATE UNIQUE INDEX "reports_documentId_key" ON "reports"("documentId");

WITH d AS (
  SELECT "id", ROW_NUMBER() OVER (PARTITION BY "code" ORDER BY "createdAt") AS rn
  FROM "projects"
)
UPDATE "projects" p
SET "code" = p."code" || '-' || d.rn
FROM d
WHERE d."id" = p."id" AND d.rn > 1;

CREATE UNIQUE INDEX "projects_code_key" ON "projects"("code");

-- ── 4. reports.reportType name → reportTypeId FK ───────────────────────────
INSERT INTO "report_types" ("id", "name", "sortOrder", "createdAt", "updatedAt")
SELECT gen_random_uuid(), s."reportType", 999, now(), now()
FROM (SELECT DISTINCT "reportType" FROM "reports") s
WHERE NOT EXISTS (SELECT 1 FROM "report_types" t WHERE t."name" = s."reportType");

ALTER TABLE "reports" ADD COLUMN "reportTypeId" TEXT;

UPDATE "reports" r
SET "reportTypeId" = t."id"
FROM "report_types" t
WHERE t."name" = r."reportType";

ALTER TABLE "reports" ALTER COLUMN "reportTypeId" SET NOT NULL;
ALTER TABLE "reports"
  ADD CONSTRAINT "reports_reportTypeId_fkey"
  FOREIGN KEY ("reportTypeId") REFERENCES "report_types"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

DROP INDEX IF EXISTS "reports_projectId_reportType_key";
ALTER TABLE "reports" DROP COLUMN "reportType";

-- The dropped composite unique also served as the projectId index — recreate one.
CREATE INDEX "reports_projectId_idx" ON "reports"("projectId");

-- ── 5. Soft delete + partial unique (one live report per project+type) ─────
ALTER TABLE "reports" ADD COLUMN "deletedAt" TIMESTAMP(3);

CREATE UNIQUE INDEX "reports_project_reporttype_active_key"
  ON "reports"("projectId", "reportTypeId")
  WHERE "deletedAt" IS NULL;

-- ── 6. auditTypes text[] → report_audit_types join table ───────────────────
INSERT INTO "assessment_types" ("id", "name", "createdAt", "updatedAt")
SELECT gen_random_uuid(), s."name", now(), now()
FROM (SELECT DISTINCT unnest("auditTypes") AS "name" FROM "reports") s
WHERE btrim(s."name") <> ''
  AND NOT EXISTS (SELECT 1 FROM "assessment_types" a WHERE a."name" = s."name");

CREATE TABLE "report_audit_types" (
  "reportId" TEXT NOT NULL,
  "assessmentTypeId" TEXT NOT NULL,
  "sortOrder" INTEGER NOT NULL DEFAULT 0,
  CONSTRAINT "report_audit_types_pkey" PRIMARY KEY ("reportId", "assessmentTypeId"),
  CONSTRAINT "report_audit_types_reportId_fkey"
    FOREIGN KEY ("reportId") REFERENCES "reports"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "report_audit_types_assessmentTypeId_fkey"
    FOREIGN KEY ("assessmentTypeId") REFERENCES "assessment_types"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "report_audit_types_assessmentTypeId_idx" ON "report_audit_types"("assessmentTypeId");

INSERT INTO "report_audit_types" ("reportId", "assessmentTypeId", "sortOrder")
SELECT r."id", a."id", u.ord - 1
FROM "reports" r
CROSS JOIN LATERAL unnest(r."auditTypes") WITH ORDINALITY AS u("name", ord)
JOIN "assessment_types" a ON a."name" = u."name"
ON CONFLICT DO NOTHING;

ALTER TABLE "reports" DROP COLUMN "auditTypes";

-- ── 7. clients master table + links (reports keep their snapshot columns) ──
CREATE TABLE "clients" (
  "id" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "address" TEXT,
  "spocName" TEXT,
  "spocDesignation" TEXT,
  "spocEmail" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "clients_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "clients_name_key" ON "clients"("name");

INSERT INTO "clients" ("id", "name", "address", "spocName", "spocDesignation", "spocEmail", "createdAt", "updatedAt")
SELECT DISTINCT ON (r."clientName")
  gen_random_uuid(), r."clientName", r."clientAddress", r."spocName", r."spocDesignation", r."spocEmail", now(), now()
FROM "reports" r
WHERE btrim(r."clientName") <> ''
ORDER BY r."clientName", r."updatedAt" DESC;

ALTER TABLE "reports" ADD COLUMN "clientId" TEXT;
UPDATE "reports" r SET "clientId" = c."id" FROM "clients" c WHERE c."name" = r."clientName";
ALTER TABLE "reports"
  ADD CONSTRAINT "reports_clientId_fkey"
  FOREIGN KEY ("clientId") REFERENCES "clients"("id") ON DELETE SET NULL ON UPDATE CASCADE;
CREATE INDEX "reports_clientId_idx" ON "reports"("clientId");

ALTER TABLE "projects" ADD COLUMN "clientId" TEXT;
UPDATE "projects" p
SET "clientId" = sub."clientId"
FROM (
  SELECT DISTINCT ON ("projectId") "projectId", "clientId"
  FROM "reports"
  WHERE "projectId" IS NOT NULL AND "clientId" IS NOT NULL
  ORDER BY "projectId", "updatedAt" DESC
) sub
WHERE sub."projectId" = p."id";
ALTER TABLE "projects"
  ADD CONSTRAINT "projects_clientId_fkey"
  FOREIGN KEY ("clientId") REFERENCES "clients"("id") ON DELETE SET NULL ON UPDATE CASCADE;
CREATE INDEX "projects_clientId_idx" ON "projects"("clientId");

-- ── 8. Cover/timeline dates: text 'DD.MM.YYYY' → date ──────────────────────
ALTER TABLE "reports"
  ALTER COLUMN "reportReleaseDate" TYPE date USING (CASE WHEN "reportReleaseDate" ~ '^\d{2}\.\d{2}\.\d{4}$' THEN to_date("reportReleaseDate", 'DD.MM.YYYY') ELSE NULL END),
  ALTER COLUMN "releaseDate"       TYPE date USING (CASE WHEN "releaseDate"       ~ '^\d{2}\.\d{2}\.\d{4}$' THEN to_date("releaseDate", 'DD.MM.YYYY') ELSE NULL END),
  ALTER COLUMN "periodStart"       TYPE date USING (CASE WHEN "periodStart"       ~ '^\d{2}\.\d{2}\.\d{4}$' THEN to_date("periodStart", 'DD.MM.YYYY') ELSE NULL END),
  ALTER COLUMN "periodEnd"         TYPE date USING (CASE WHEN "periodEnd"         ~ '^\d{2}\.\d{2}\.\d{4}$' THEN to_date("periodEnd", 'DD.MM.YYYY') ELSE NULL END),
  ALTER COLUMN "stage1Start"       TYPE date USING (CASE WHEN "stage1Start"       ~ '^\d{2}\.\d{2}\.\d{4}$' THEN to_date("stage1Start", 'DD.MM.YYYY') ELSE NULL END),
  ALTER COLUMN "stage1End"         TYPE date USING (CASE WHEN "stage1End"         ~ '^\d{2}\.\d{2}\.\d{4}$' THEN to_date("stage1End", 'DD.MM.YYYY') ELSE NULL END),
  ALTER COLUMN "stage2Start"       TYPE date USING (CASE WHEN "stage2Start"       ~ '^\d{2}\.\d{2}\.\d{4}$' THEN to_date("stage2Start", 'DD.MM.YYYY') ELSE NULL END),
  ALTER COLUMN "stage2End"         TYPE date USING (CASE WHEN "stage2End"         ~ '^\d{2}\.\d{2}\.\d{4}$' THEN to_date("stage2End", 'DD.MM.YYYY') ELSE NULL END);

-- ── 9. evidenceImages text[] → report_finding_evidence rows ────────────────
CREATE TABLE "report_finding_evidence" (
  "id" TEXT NOT NULL,
  "findingId" TEXT NOT NULL,
  "data" TEXT NOT NULL,
  "sortOrder" INTEGER NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "report_finding_evidence_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "report_finding_evidence_findingId_fkey"
    FOREIGN KEY ("findingId") REFERENCES "report_findings"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "report_finding_evidence_findingId_idx" ON "report_finding_evidence"("findingId");

INSERT INTO "report_finding_evidence" ("id", "findingId", "data", "sortOrder")
SELECT gen_random_uuid(), f."id", u.img, u.ord - 1
FROM "report_findings" f
CROSS JOIN LATERAL unnest(f."evidenceImages") WITH ORDINALITY AS u(img, ord);

ALTER TABLE "report_findings" DROP COLUMN "evidenceImages";
