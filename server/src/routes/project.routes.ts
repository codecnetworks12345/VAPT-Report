import { Router } from 'express';
import { requireAuth } from '../middleware/requireAuth.js';
import { validateBody } from '../middleware/validate.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
import {
  createProjectSchema,
  updateProjectSchema,
} from '../validations/project.validation.js';
import * as projectController from '../controllers/project.controller.js';

export const projectRouter: Router = Router();

projectRouter.use(requireAuth);

projectRouter.get('/', asyncHandler(projectController.listProjects));

projectRouter.post(
  '/',
  validateBody(createProjectSchema),
  asyncHandler(projectController.createProject),
);

projectRouter.put(
  '/:id',
  validateBody(updateProjectSchema),
  asyncHandler(projectController.updateProject),
);
