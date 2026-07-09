import type { Request, Response } from 'express';
import * as assessmentTypeService from '../services/assessment-type.service.js';
import { readIdParam, getOr404 } from '../utils/http.js';
import type {
  CreateAssessmentTypeInput,
  UpdateAssessmentTypeInput,
} from '../validations/assessment-type.validation.js';

export async function listAssessmentTypes(_req: Request, res: Response) {
  const assessmentTypes = await assessmentTypeService.listAssessmentTypes();
  res.json({ assessmentTypes });
}

export async function createAssessmentType(
  req: Request<unknown, unknown, CreateAssessmentTypeInput>,
  res: Response,
) {
  const assessmentType = await assessmentTypeService.createAssessmentType(req.body);
  res.status(201).json({ assessmentType });
}

export async function updateAssessmentType(req: Request, res: Response) {
  const id = readIdParam(req);
  await getOr404(assessmentTypeService.getAssessmentType(id), 'Assessment type');
  const assessmentType = await assessmentTypeService.updateAssessmentType(
    id,
    req.body as UpdateAssessmentTypeInput,
  );
  res.json({ assessmentType });
}

export async function deleteAssessmentType(req: Request, res: Response) {
  const id = readIdParam(req);
  await getOr404(assessmentTypeService.getAssessmentType(id), 'Assessment type');
  await assessmentTypeService.deleteAssessmentType(id);
  res.status(204).end();
}
