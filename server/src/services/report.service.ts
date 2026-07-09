import { prisma } from '../config/prisma.js';
import type { NewOrRepeat, Prisma, Severity } from '../generated/prisma/client.js';
import type {
  CreateReportInput,
  SaveReportFindingsInput,
  SaveReportMethodologyInput,
  SaveReportScanningPhasesInput,
  SaveReportScopeInput,
  SaveReportTeamInput,
  SaveReportToolsInput,
  UpdateReportInput,
} from '../validations/report.validation.js';

// ─── API ↔ DB adapters ───────────────────────────────────────────────────────
// The HTTP contract predates the schema normalization and stays stable for the
// client: reportType is the type NAME, auditTypes is a NAME list, cover dates
// are 'DD.MM.YYYY' strings and finding evidence is an inline string[] of data
// URLs. The DB stores reportTypeId / a join table / date columns / an evidence
// table — the mappers below translate in both directions.

/** 'DD.MM.YYYY' → Date (UTC midnight); '' → null (field cleared); undefined passes through. */
function dmyToDate(s: string | undefined): Date | null | undefined {
  if (s === undefined) return undefined;
  const m = /^(\d{2})\.(\d{2})\.(\d{4})$/.exec(s);
  if (!m) return null;
  return new Date(Date.UTC(Number(m[3]), Number(m[2]) - 1, Number(m[1])));
}

/** Date → 'DD.MM.YYYY' (UTC — cover dates are date-only columns). */
function dateToDmy(d: Date | null): string | null {
  if (!d) return null;
  const dd = String(d.getUTCDate()).padStart(2, '0');
  const mm = String(d.getUTCMonth() + 1).padStart(2, '0');
  return `${dd}.${mm}.${d.getUTCFullYear()}`;
}

const SEVERITIES: readonly Severity[] = ['Critical', 'High', 'Medium', 'Low', 'Informational'];

function toSeverity(s: string): Severity {
  return (SEVERITIES as readonly string[]).includes(s) ? (s as Severity) : 'Medium';
}

function toNewOrRepeat(s: string): NewOrRepeat {
  return s === 'Repeat' ? 'Repeat' : 'New';
}

/** Resolve a report-type NAME to its id, creating catalog entries on demand. */
async function resolveReportTypeId(name: string): Promise<string> {
  const t = await prisma.reportType.upsert({
    where: { name },
    update: {},
    create: { name, sortOrder: 999 },
    select: { id: true },
  });
  return t.id;
}

/** Resolve assessment-type NAMEs to ids (order preserved), creating on demand. */
async function resolveAssessmentTypeIds(names: string[]): Promise<string[]> {
  const ids: string[] = [];
  for (const name of names) {
    const t = await prisma.assessmentType.upsert({
      where: { name },
      update: {},
      create: { name },
      select: { id: true },
    });
    ids.push(t.id);
  }
  return ids;
}

// Cover-level relations needed to serialize a report row for the API.
const coverInclude = {
  reportType: true,
  auditTypes: { include: { assessmentType: true }, orderBy: { sortOrder: 'asc' } },
} as const;

// Full include for single-report reads: cover relations + every section (ordered).
const withSections = {
  ...coverInclude,
  tools: { orderBy: { sortOrder: 'asc' } },
  methodology: true,
  scopeAssets: { orderBy: { sortOrder: 'asc' } },
  teamMembers: { orderBy: { sortOrder: 'asc' } },
  scanningPhases: { orderBy: { sortOrder: 'asc' } },
  findings: {
    orderBy: { sortOrder: 'asc' },
    include: { evidence: { orderBy: { sortOrder: 'asc' } } },
  },
} as const;

type CoverRecord = Prisma.ReportGetPayload<{ include: typeof coverInclude }>;
type FullRecord = Prisma.ReportGetPayload<{ include: typeof withSections }>;

/** Report row → API shape (type/audit-type names, DD.MM.YYYY date strings). */
function toCoverDto(r: CoverRecord) {
  const { reportType, auditTypes, ...rest } = r;
  return {
    ...rest,
    reportType: reportType.name,
    auditTypes: auditTypes.map((a) => a.assessmentType.name),
    reportReleaseDate: dateToDmy(r.reportReleaseDate),
    releaseDate: dateToDmy(r.releaseDate),
    periodStart: dateToDmy(r.periodStart),
    periodEnd: dateToDmy(r.periodEnd),
    stage1Start: dateToDmy(r.stage1Start),
    stage1End: dateToDmy(r.stage1End),
    stage2Start: dateToDmy(r.stage2Start),
    stage2End: dateToDmy(r.stage2End),
  };
}

function toFindingDto(f: FullRecord['findings'][number]) {
  const { evidence, ...rest } = f;
  return { ...rest, evidenceImages: evidence.map((e) => e.data) };
}

function toReportDto(r: FullRecord) {
  const { tools, methodology, scopeAssets, teamMembers, scanningPhases, findings, ...cover } = r;
  return {
    ...toCoverDto(cover),
    tools,
    methodology,
    scopeAssets,
    teamMembers,
    scanningPhases,
    findings: findings.map(toFindingDto),
  };
}

export type ReportCoverDto = ReturnType<typeof toCoverDto>;
export type ReportDto = ReturnType<typeof toReportDto>;
export type ReportFindingDto = ReturnType<typeof toFindingDto>;

/** Cover scalar columns from a create/update payload (dates parsed to Date). */
function scalarsFrom(input: UpdateReportInput) {
  return {
    projectId: input.projectId,
    status: input.status,
    clientName: input.clientName,
    clientAddress: input.clientAddress,
    spocName: input.spocName,
    spocDesignation: input.spocDesignation,
    spocEmail: input.spocEmail,
    scope: input.scope,
    reportReleaseDate: dmyToDate(input.reportReleaseDate),
    releaseDate: dmyToDate(input.releaseDate),
    periodStart: dmyToDate(input.periodStart),
    periodEnd: dmyToDate(input.periodEnd),
    stage1Status: input.stage1Status,
    stage1Start: dmyToDate(input.stage1Start),
    stage1End: dmyToDate(input.stage1End),
    stage1Days: input.stage1Days,
    stage2Status: input.stage2Status,
    stage2Start: dmyToDate(input.stage2Start),
    stage2End: dmyToDate(input.stage2End),
    stage2Days: input.stage2Days,
  };
}

export async function listReports() {
  const rows = await prisma.report.findMany({
    where: { deletedAt: null },
    orderBy: { createdAt: 'desc' },
    include: coverInclude,
  });
  return rows.map(toCoverDto);
}

export async function getReport(id: string) {
  const r = await prisma.report.findFirst({
    where: { id, deletedAt: null },
    include: withSections,
  });
  return r ? toReportDto(r) : null;
}

/** The saved report for a project, optionally narrowed to one report type
 *  (First / Follow-up / Closure). Returns the most recent match, or null. */
export async function getReportByProject(projectId: string, reportType?: string) {
  const r = await prisma.report.findFirst({
    where: {
      projectId,
      deletedAt: null,
      ...(reportType ? { reportType: { name: reportType } } : {}),
    },
    orderBy: { createdAt: 'desc' },
    include: withSections,
  });
  return r ? toReportDto(r) : null;
}

export function getReportMethodology(reportId: string) {
  return prisma.reportMethodology.findUnique({ where: { reportId } });
}

/** Insert or update the Objective/Approach/Methodology section for one report. */
export function saveReportMethodology(reportId: string, input: SaveReportMethodologyInput) {
  return prisma.reportMethodology.upsert({
    where: { reportId },
    update: input,
    create: { reportId, ...input },
  });
}

export function listReportScanningPhases(reportId: string) {
  return prisma.reportScanningPhase.findMany({
    where: { reportId },
    orderBy: { sortOrder: 'asc' },
  });
}

/** Replace the entire scanning-methodology phase list for one report. */
export async function saveReportScanningPhases(
  reportId: string,
  input: SaveReportScanningPhasesInput,
) {
  await prisma.$transaction([
    prisma.reportScanningPhase.deleteMany({ where: { reportId } }),
    prisma.reportScanningPhase.createMany({
      data: input.phases.map((p, i) => ({
        reportId,
        title: p.title,
        points: p.points,
        sortOrder: i,
      })),
    }),
  ]);
  return listReportScanningPhases(reportId);
}

export function listReportTeam(reportId: string) {
  return prisma.reportTeamMember.findMany({ where: { reportId }, orderBy: { sortOrder: 'asc' } });
}

/** Replace the entire "Auditing team" member list for one report. */
export async function saveReportTeam(reportId: string, input: SaveReportTeamInput) {
  await prisma.$transaction([
    prisma.reportTeamMember.deleteMany({ where: { reportId } }),
    prisma.reportTeamMember.createMany({
      data: input.members.map((m, i) => ({
        reportId,
        name: m.name,
        designation: m.designation,
        email: m.email,
        quals: m.quals,
        certInListed: m.certInListed,
        sortOrder: i,
      })),
    }),
  ]);
  return listReportTeam(reportId);
}

export function listReportScope(reportId: string) {
  return prisma.reportScopeAsset.findMany({ where: { reportId }, orderBy: { sortOrder: 'asc' } });
}

/** Replace the entire "Engagement Scope" asset list for one report. */
export async function saveReportScope(reportId: string, input: SaveReportScopeInput) {
  await prisma.$transaction([
    prisma.reportScopeAsset.deleteMany({ where: { reportId } }),
    prisma.reportScopeAsset.createMany({
      data: input.assets.map((a, i) => ({
        reportId,
        description: a.description,
        criticality: a.criticality,
        internalIp: a.internalIp,
        url: a.url,
        publicIp: a.publicIp,
        location: a.location,
        hash: a.hash,
        version: a.version,
        other: a.other,
        sortOrder: i,
      })),
    }),
  ]);
  return listReportScope(reportId);
}

export function listReportTools(reportId: string) {
  return prisma.reportTool.findMany({ where: { reportId }, orderBy: { sortOrder: 'asc' } });
}

/** Replace the entire "Tools / Software Used" list for one report. */
export async function saveReportTools(reportId: string, input: SaveReportToolsInput) {
  await prisma.$transaction([
    prisma.reportTool.deleteMany({ where: { reportId } }),
    prisma.reportTool.createMany({
      data: input.tools.map((t, i) => ({
        reportId,
        name: t.name,
        version: t.version,
        source: t.source,
        sortOrder: i,
      })),
    }),
  ]);
  return listReportTools(reportId);
}

export async function listReportFindings(reportId: string) {
  const rows = await prisma.reportFinding.findMany({
    where: { reportId },
    orderBy: { sortOrder: 'asc' },
    include: { evidence: { orderBy: { sortOrder: 'asc' } } },
  });
  return rows.map(toFindingDto);
}

/** Replace the entire "Findings" list for one report (evidence images become
 *  child rows in report_finding_evidence; the old rows cascade-delete). */
export async function saveReportFindings(reportId: string, input: SaveReportFindingsInput) {
  await prisma.$transaction([
    prisma.reportFinding.deleteMany({ where: { reportId } }),
    ...input.findings.map((f, i) =>
      prisma.reportFinding.create({
        data: {
          reportId,
          title: f.title,
          affectedAsset: f.affectedAsset,
          cveCwe: f.cveCwe,
          cvss: f.cvss,
          severity: toSeverity(f.severity),
          newOrRepeat: toNewOrRepeat(f.newOrRepeat),
          reference: f.reference,
          actionableOneLiner: f.actionableOneLiner,
          description: f.description,
          impact: f.impact,
          recommendation: f.recommendation,
          detailedRecommendation: f.detailedRecommendation,
          pocText: f.pocText,
          evidence: {
            create: f.evidenceImages.map((data, j) => ({ data, sortOrder: j })),
          },
          sortOrder: i,
        },
      }),
    ),
  ]);
  return listReportFindings(reportId);
}

/** Today's Document ID prefix: `CNPL-DDMMYYYY` (server local time). */
function todayPrefix(): string {
  const now = new Date();
  const dd = String(now.getDate()).padStart(2, '0');
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  return `CNPL-${dd}${mm}${now.getFullYear()}`;
}

/**
 * Append the next 3-digit sequence to a `CNPL-DDMMYYYY` prefix, e.g.
 * `CNPL-28052026-001`. NNN restarts at 001 per prefix (i.e. per day).
 */
async function nextSequencedId(prefix: string): Promise<string> {
  const existing = await prisma.report.findMany({
    where: { documentId: { startsWith: prefix } },
    select: { documentId: true },
  });

  let max = 0;
  for (const r of existing) {
    const m = /-(\d{3})$/.exec(r.documentId);
    if (m) {
      const n = parseInt(m[1]!, 10);
      if (n > max) max = n;
    }
  }
  return `${prefix}-${String(max + 1).padStart(3, '0')}`;
}

export async function createReport(input: CreateReportInput) {
  // One live report per (project, report type): if this project already has a
  // report of the same type, update that record instead of creating a duplicate
  // (also what the partial unique index reports_project_reporttype_active_key
  // enforces at the DB level).
  if (input.projectId) {
    const existing = await prisma.report.findFirst({
      where: {
        projectId: input.projectId,
        deletedAt: null,
        reportType: { name: input.reportType },
      },
      orderBy: { createdAt: 'desc' },
      select: { id: true },
    });
    if (existing) return updateReport(existing.id, input);
  }
  // The Document ID is authoritative server-side (daily sequence), so we ignore
  // whatever the client sent for it.
  const documentId = await nextSequencedId(todayPrefix());
  const reportTypeId = await resolveReportTypeId(input.reportType);
  const auditTypeIds = await resolveAssessmentTypeIds(input.auditTypes);
  const created = await prisma.report.create({
    data: {
      ...scalarsFrom(input),
      clientName: input.clientName,
      documentId,
      reportTypeId,
      auditTypes: {
        create: auditTypeIds.map((id, i) => ({ assessmentTypeId: id, sortOrder: i })),
      },
    },
    include: withSections,
  });
  return toReportDto(created);
}

export async function updateReport(id: string, input: UpdateReportInput) {
  // Undefined keys are ignored by Prisma, so partial section saves work.
  const data: Prisma.ReportUncheckedUpdateInput = { ...scalarsFrom(input) };

  if (input.reportType !== undefined) {
    data.reportTypeId = await resolveReportTypeId(input.reportType);
  }
  if (input.auditTypes !== undefined) {
    const ids = await resolveAssessmentTypeIds(input.auditTypes);
    data.auditTypes = {
      deleteMany: {},
      create: ids.map((tid, i) => ({ assessmentTypeId: tid, sortOrder: i })),
    };
  }

  // Document IDs are assigned once and kept stable. Upgrade a legacy date-only
  // id (CNPL-DDMMYYYY) to the sequenced form on the next save — preserving its
  // original date — and never let the client overwrite an already-sequenced id.
  const current = await prisma.report.findUnique({
    where: { id },
    select: { documentId: true },
  });
  if (current && /^CNPL-\d{8}$/.test(current.documentId)) {
    data.documentId = await nextSequencedId(current.documentId);
  }

  const updated = await prisma.report.update({ where: { id }, data, include: withSections });
  return toReportDto(updated);
}

/** Soft delete — reports are audit artefacts and are never hard-deleted. This
 *  frees the (projectId, reportTypeId) partial unique slot for a fresh report. */
export function deleteReport(id: string) {
  return prisma.report.update({ where: { id }, data: { deletedAt: new Date() } });
}
