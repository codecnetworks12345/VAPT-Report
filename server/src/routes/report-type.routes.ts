import type { Router } from 'express';
import { createCrudRouter } from '../utils/crud.js';
import * as reportTypeService from '../services/report-type.service.js';
import { upsertReportTypeSchema } from '../validations/report-type.validation.js';

// A pure catalog resource — the standard CRUD router covers it entirely.
export const reportTypeRouter: Router = createCrudRouter({
  service: {
    list: reportTypeService.listReportTypes,
    get: reportTypeService.getReportType,
    create: reportTypeService.createReportType,
    update: reportTypeService.updateReportType,
    remove: reportTypeService.deleteReportType,
  },
  schema: upsertReportTypeSchema,
  resource: 'Report type',
  key: 'reportType',
  listKey: 'reportTypes',
});
