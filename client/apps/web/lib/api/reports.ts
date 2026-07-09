import { getSession } from '@/lib/auth';
import { apiFetch, API_URL, ApiError } from './client';

export interface ApiReportTool {
  id: string;
  name: string;
  version: string | null;
  source: string;
  sortOrder: number;
}

export interface ApiReportMethodology {
  id: string;
  reportId: string;
  summary: string | null;
  objective: string | null;
  approach: string | null;
  framework: string | null;
  activityType: string | null;
  auditApproach: string | null;
  scanningIntro: string | null;
  scanningHtml: string | null;
}

export interface ApiReportScopeAsset {
  id: string;
  description: string;
  criticality: string;
  internalIp: string | null;
  url: string | null;
  publicIp: string | null;
  location: string | null;
  hash: string | null;
  version: string | null;
  other: string | null;
  sortOrder: number;
}

export interface ApiReportTeamMember {
  id: string;
  name: string;
  designation: string | null;
  email: string | null;
  quals: string | null;
  certInListed: string | null;
  sortOrder: number;
}

export interface ApiReportScanningPhase {
  id: string;
  title: string;
  points: string | null;
  sortOrder: number;
}

export interface ApiReportFinding {
  id: string;
  title: string;
  affectedAsset: string | null;
  cveCwe: string | null;
  cvss: string | null;
  severity: string;
  newOrRepeat: string | null;
  reference: string | null;
  actionableOneLiner: string | null;
  description: string | null;
  impact: string | null;
  recommendation: string | null;
  detailedRecommendation: string | null;
  pocText: string | null;
  evidenceImages: string[];
  sortOrder: number;
}

export interface ApiReport {
  id: string;
  projectId: string | null;
  /** Present on single-report reads (getReport / by-project). */
  tools?: ApiReportTool[];
  methodology?: ApiReportMethodology | null;
  scopeAssets?: ApiReportScopeAsset[];
  teamMembers?: ApiReportTeamMember[];
  scanningPhases?: ApiReportScanningPhase[];
  findings?: ApiReportFinding[];
  documentId: string;
  reportType: string;
  status: string;
  clientName: string;
  clientAddress: string | null;
  spocName: string | null;
  spocDesignation: string | null;
  spocEmail: string | null;
  scope: string | null;
  auditTypes: string[];
  reportReleaseDate: string | null;
  releaseDate: string | null;
  periodStart: string | null;
  periodEnd: string | null;
  stage1Status: string | null;
  stage1Start: string | null;
  stage1End: string | null;
  stage1Days: number;
  stage2Status: string | null;
  stage2Start: string | null;
  stage2End: string | null;
  stage2Days: number;
  createdAt: string;
  updatedAt: string;
}

/** Payload for the Cover & Document Control section (matches the backend Zod schema). */
export interface SaveReportInput {
  projectId?: string;
  documentId: string;
  reportType: string;
  status?: string;
  clientName: string;
  clientAddress?: string;
  spocName?: string;
  spocDesignation?: string;
  spocEmail?: string;
  scope?: string;
  auditTypes: string[];
  reportReleaseDate?: string;
  releaseDate?: string;
  periodStart?: string;
  periodEnd?: string;
  stage1Status?: string;
  stage1Start?: string;
  stage1End?: string;
  stage1Days?: number;
  stage2Status?: string;
  stage2Start?: string;
  stage2End?: string;
  stage2Days?: number;
}

function authHeaders(): Record<string, string> {
  const session = getSession();
  return session ? { Authorization: `Bearer ${session.accessToken}` } : {};
}

/** List every saved report (used to show report status per project). */
export async function fetchReports(): Promise<ApiReport[]> {
  const res = await apiFetch<{ reports: ApiReport[] }>('/api/reports', {
    headers: authHeaders(),
  });
  return res.reports;
}

/**
 * Fetch the saved report for a project (mapped project-wise), optionally
 * narrowed to one report type. Returns null when none exists.
 */
export async function fetchReportByProject(
  projectId: string,
  reportType?: string,
): Promise<ApiReport | null> {
  const qs = reportType ? `?type=${encodeURIComponent(reportType)}` : '';
  const res = await apiFetch<{ report: ApiReport | null }>(
    `/api/reports/by-project/${encodeURIComponent(projectId)}${qs}`,
    { headers: authHeaders() },
  );
  return res.report;
}

export interface ReportToolInput {
  name: string;
  version?: string;
  source?: string;
}

export interface SaveReportMethodologyInput {
  summary?: string;
  objective?: string;
  approach?: string;
  framework?: string;
  activityType?: string;
  auditApproach?: string;
  scanningIntro?: string;
  scanningHtml?: string;
}

export interface ReportScopeAssetInput {
  description: string;
  criticality: string;
  internalIp?: string;
  url?: string;
  publicIp?: string;
  location?: string;
  hash?: string;
  version?: string;
  other?: string;
}

export interface ReportTeamMemberInput {
  name: string;
  designation?: string;
  email?: string;
  quals?: string;
  certInListed?: string;
}

export interface ReportScanningPhaseInput {
  title: string;
  points?: string;
}

export interface ReportFindingInput {
  title?: string;
  affectedAsset?: string;
  cveCwe?: string;
  cvss?: string;
  severity?: string;
  newOrRepeat?: string;
  reference?: string;
  actionableOneLiner?: string;
  description?: string;
  impact?: string;
  recommendation?: string;
  detailedRecommendation?: string;
  pocText?: string;
  evidenceImages?: string[];
}

/** Replace the "Findings" list for one report (its own table). */
export async function saveReportFindings(
  reportId: string,
  findings: ReportFindingInput[],
): Promise<ApiReportFinding[]> {
  const res = await apiFetch<{ findings: ApiReportFinding[] }>(
    `/api/reports/${reportId}/findings`,
    { method: 'PUT', headers: authHeaders(), body: JSON.stringify({ findings }) },
  );
  return res.findings;
}

/** Replace the scanning-methodology phase list for one report. */
export async function saveReportScanningPhases(
  reportId: string,
  phases: ReportScanningPhaseInput[],
): Promise<ApiReportScanningPhase[]> {
  const res = await apiFetch<{ phases: ApiReportScanningPhase[] }>(
    `/api/reports/${reportId}/scanning-phases`,
    { method: 'PUT', headers: authHeaders(), body: JSON.stringify({ phases }) },
  );
  return res.phases;
}

/** Replace the "Auditing team" member list for one report. */
export async function saveReportTeam(
  reportId: string,
  members: ReportTeamMemberInput[],
): Promise<ApiReportTeamMember[]> {
  const res = await apiFetch<{ members: ApiReportTeamMember[] }>(
    `/api/reports/${reportId}/team`,
    { method: 'PUT', headers: authHeaders(), body: JSON.stringify({ members }) },
  );
  return res.members;
}

/** Replace the "Engagement Scope" asset list for one report. */
export async function saveReportScope(
  reportId: string,
  assets: ReportScopeAssetInput[],
): Promise<ApiReportScopeAsset[]> {
  const res = await apiFetch<{ assets: ApiReportScopeAsset[] }>(
    `/api/reports/${reportId}/scope`,
    { method: 'PUT', headers: authHeaders(), body: JSON.stringify({ assets }) },
  );
  return res.assets;
}

/** Upsert the Objective/Approach/Methodology section for one report. */
export async function saveReportMethodology(
  reportId: string,
  input: SaveReportMethodologyInput,
): Promise<ApiReportMethodology> {
  const res = await apiFetch<{ methodology: ApiReportMethodology }>(
    `/api/reports/${reportId}/methodology`,
    { method: 'PUT', headers: authHeaders(), body: JSON.stringify(input) },
  );
  return res.methodology;
}

/** Replace the "Tools / Software Used" list for one report (project-report-wise). */
export async function saveReportTools(
  reportId: string,
  tools: ReportToolInput[],
): Promise<ApiReportTool[]> {
  const res = await apiFetch<{ tools: ApiReportTool[] }>(`/api/reports/${reportId}/tools`, {
    method: 'PUT',
    headers: authHeaders(),
    body: JSON.stringify({ tools }),
  });
  return res.tools;
}

export async function createReport(input: SaveReportInput): Promise<ApiReport> {
  const res = await apiFetch<{ report: ApiReport }>('/api/reports', {
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify(input),
  });
  return res.report;
}

export async function updateReport(id: string, input: SaveReportInput): Promise<ApiReport> {
  const res = await apiFetch<{ report: ApiReport }>(`/api/reports/${id}`, {
    method: 'PUT',
    headers: authHeaders(),
    body: JSON.stringify(input),
  });
  return res.report;
}

/**
 * Download the generated Word (.docx) report for a saved record.
 * Returns the file blob plus the server-provided filename.
 */
export async function exportReportDocx(id: string): Promise<{ blob: Blob; fileName: string }> {
  const res = await fetch(`${API_URL}/api/reports/${id}/export/docx`, {
    headers: authHeaders(),
  });
  if (!res.ok) {
    let message = `Export failed (${res.status})`;
    try {
      const body = (await res.json()) as { error?: { message?: string } };
      if (body.error?.message) message = body.error.message;
    } catch {
      // response was not JSON
    }
    throw new ApiError(res.status, 'EXPORT_FAILED', message);
  }
  const blob = await res.blob();
  const fileName =
    /filename="?([^"]+)"?/i.exec(res.headers.get('content-disposition') ?? '')?.[1] ??
    'report.docx';
  return { blob, fileName };
}
