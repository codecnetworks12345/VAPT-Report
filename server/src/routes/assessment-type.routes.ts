import { Router } from 'express';
import { requireAuth } from '../middleware/requireAuth.js';
import { validateBody } from '../middleware/validate.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
import {
  createAssessmentTypeSchema,
  updateAssessmentTypeSchema,
} from '../validations/assessment-type.validation.js';
import * as assessmentTypeController from '../controllers/assessment-type.controller.js';

export const assessmentTypeRouter: Router = Router();

assessmentTypeRouter.use(requireAuth);

assessmentTypeRouter.get('/', asyncHandler(assessmentTypeController.listAssessmentTypes));

assessmentTypeRouter.post(
  '/',
  validateBody(createAssessmentTypeSchema),
  asyncHandler(assessmentTypeController.createAssessmentType),
);

assessmentTypeRouter.patch(
  '/:id',
  validateBody(updateAssessmentTypeSchema),
  asyncHandler(assessmentTypeController.updateAssessmentType),
);

assessmentTypeRouter.delete('/:id', asyncHandler(assessmentTypeController.deleteAssessmentType));
