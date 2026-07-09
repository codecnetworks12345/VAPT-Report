import { Router } from 'express';
import { requireAuth } from '../middleware/requireAuth.js';
import { validateBody } from '../middleware/validate.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
import {
  createReportSchema,
  saveReportMethodologySchema,
  saveReportScanningPhasesSchema,
  saveReportFindingsSchema,
  saveReportScopeSchema,
  saveReportTeamSchema,
  saveReportToolsSchema,
  updateReportSchema,
} from '../validations/report.validation.js';
import * as reportController from '../controllers/report.controller.js';

export const reportRouter: Router = Router();

reportRouter.use(requireAuth);

reportRouter.get('/', asyncHandler(reportController.listReports));

// Must precede '/:id' so "by-project" isn't captured as an id.
reportRouter.get('/by-project/:projectId', asyncHandler(reportController.getReportByProject));

reportRouter.post(
  '/',
  validateBody(createReportSchema),
  asyncHandler(reportController.createReport),
);

reportRouter.get('/:id', asyncHandler(reportController.getReport));

reportRouter.get('/:id/export/docx', asyncHandler(reportController.exportReportDocx));

reportRouter.get('/:id/methodology', asyncHandler(reportController.getReportMethodology));
reportRouter.put(
  '/:id/methodology',
  validateBody(saveReportMethodologySchema),
  asyncHandler(reportController.saveReportMethodology),
);

reportRouter.get('/:id/scanning-phases', asyncHandler(reportController.getReportScanningPhases));
reportRouter.put(
  '/:id/scanning-phases',
  validateBody(saveReportScanningPhasesSchema),
  asyncHandler(reportController.saveReportScanningPhases),
);

reportRouter.get('/:id/team', asyncHandler(reportController.getReportTeam));
reportRouter.put(
  '/:id/team',
  validateBody(saveReportTeamSchema),
  asyncHandler(reportController.saveReportTeam),
);

reportRouter.get('/:id/scope', asyncHandler(reportController.getReportScope));
reportRouter.put(
  '/:id/scope',
  validateBody(saveReportScopeSchema),
  asyncHandler(reportController.saveReportScope),
);

reportRouter.get('/:id/tools', asyncHandler(reportController.getReportTools));
reportRouter.put(
  '/:id/tools',
  validateBody(saveReportToolsSchema),
  asyncHandler(reportController.saveReportTools),
);

reportRouter.get('/:id/findings', asyncHandler(reportController.getReportFindings));
reportRouter.put(
  '/:id/findings',
  validateBody(saveReportFindingsSchema),
  asyncHandler(reportController.saveReportFindings),
);

reportRouter.put(
  '/:id',
  validateBody(updateReportSchema),
  asyncHandler(reportController.updateReport),
);

reportRouter.delete('/:id', asyncHandler(reportController.deleteReport));
