import { Router } from 'express';
import { requireAuth } from '../middleware/requireAuth.js';
import { validateBody } from '../middleware/validate.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { upsertAssessmentDetailSchema } from '../validations/assessment-detail.validation.js';
import * as assessmentDetailController from '../controllers/assessment-detail.controller.js';

export const assessmentDetailRouter: Router = Router();

assessmentDetailRouter.use(requireAuth);

assessmentDetailRouter.get('/', asyncHandler(assessmentDetailController.listAssessmentDetails));

assessmentDetailRouter.post(
  '/',
  validateBody(upsertAssessmentDetailSchema),
  asyncHandler(assessmentDetailController.saveAssessmentDetail),
);

assessmentDetailRouter.delete(
  '/:id',
  asyncHandler(assessmentDetailController.deleteAssessmentDetail),
);
