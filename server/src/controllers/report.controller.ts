import type { Request, Response } from 'express';
import * as reportService from '../services/report.service.js';
import { renderReportDocx, reportFileName } from '../services/report-docx.service.js';
import { readIdParam, getOr404 } from '../utils/http.js';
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

/** Ensure the report exists (404 otherwise); shared by every section handler. */
function requireReport(req: Request) {
  const id = readIdParam(req);
  return getOr404(reportService.getReport(id), 'Report').then(() => id);
}

export async function listReports(_req: Request, res: Response) {
  const reports = await reportService.listReports();
  res.json({ reports });
}

export async function getReport(req: Request, res: Response) {
  const report = await getOr404(reportService.getReport(readIdParam(req)), 'Report');
  res.json({ report });
}

export async function getReportByProject(req: Request, res: Response) {
  const pid = readIdParam(req, 'projectId');
  const type = typeof req.query.type === 'string' ? req.query.type : undefined;
  const report = await reportService.getReportByProject(pid, type);
  res.json({ report }); // null when the project has no saved report of that type
}

export async function createReport(
  req: Request<unknown, unknown, CreateReportInput>,
  res: Response,
) {
  const report = await reportService.createReport(req.body);
  res.status(201).json({ report });
}

export async function updateReport(req: Request, res: Response) {
  const id = await requireReport(req);
  const report = await reportService.updateReport(id, req.body as UpdateReportInput);
  res.json({ report });
}

export async function deleteReport(req: Request, res: Response) {
  const id = await requireReport(req);
  await reportService.deleteReport(id);
  res.status(204).end();
}

export async function getReportMethodology(req: Request, res: Response) {
  const id = await requireReport(req);
  const methodology = await reportService.getReportMethodology(id);
  res.json({ methodology });
}

export async function saveReportMethodology(req: Request, res: Response) {
  const id = await requireReport(req);
  const methodology = await reportService.saveReportMethodology(
    id,
    req.body as SaveReportMethodologyInput,
  );
  res.json({ methodology });
}

export async function getReportScanningPhases(req: Request, res: Response) {
  const id = await requireReport(req);
  const phases = await reportService.listReportScanningPhases(id);
  res.json({ phases });
}

export async function saveReportScanningPhases(req: Request, res: Response) {
  const id = await requireReport(req);
  const phases = await reportService.saveReportScanningPhases(
    id,
    req.body as SaveReportScanningPhasesInput,
  );
  res.json({ phases });
}

export async function getReportTeam(req: Request, res: Response) {
  const id = await requireReport(req);
  const members = await reportService.listReportTeam(id);
  res.json({ members });
}

export async function saveReportTeam(req: Request, res: Response) {
  const id = await requireReport(req);
  const members = await reportService.saveReportTeam(id, req.body as SaveReportTeamInput);
  res.json({ members });
}

export async function getReportScope(req: Request, res: Response) {
  const id = await requireReport(req);
  const assets = await reportService.listReportScope(id);
  res.json({ assets });
}

export async function saveReportScope(req: Request, res: Response) {
  const id = await requireReport(req);
  const assets = await reportService.saveReportScope(id, req.body as SaveReportScopeInput);
  res.json({ assets });
}

export async function getReportTools(req: Request, res: Response) {
  const id = await requireReport(req);
  const tools = await reportService.listReportTools(id);
  res.json({ tools });
}

export async function saveReportTools(req: Request, res: Response) {
  const id = await requireReport(req);
  const tools = await reportService.saveReportTools(id, req.body as SaveReportToolsInput);
  res.json({ tools });
}

export async function getReportFindings(req: Request, res: Response) {
  const id = await requireReport(req);
  const findings = await reportService.listReportFindings(id);
  res.json({ findings });
}

export async function saveReportFindings(req: Request, res: Response) {
  const id = await requireReport(req);
  const findings = await reportService.saveReportFindings(id, req.body as SaveReportFindingsInput);
  res.json({ findings });
}

/** Generate the Word (.docx) report — cover page filled from the saved record. */
export async function exportReportDocx(req: Request, res: Response) {
  const report = await getOr404(reportService.getReport(readIdParam(req)), 'Report');

  const buffer = renderReportDocx(report);
  const fileName = reportFileName(report);

  res.setHeader(
    'Content-Type',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  );
  res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
  res.send(buffer);
}
