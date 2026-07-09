import { Router } from 'express';
import { requireAuth } from '../middleware/requireAuth.js';
import { validateBody } from '../middleware/validate.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { saveAssessmentToolsSchema } from '../validations/assessment-tool.validation.js';
import * as assessmentToolController from '../controllers/assessment-tool.controller.js';

export const assessmentToolRouter: Router = Router();

assessmentToolRouter.use(requireAuth);

assessmentToolRouter.get('/', asyncHandler(assessmentToolController.listAssessmentTools));

assessmentToolRouter.put(
  '/',
  validateBody(saveAssessmentToolsSchema),
  asyncHandler(assessmentToolController.saveAssessmentTools),
);
