import type { Request, Response } from 'express';
import * as assessmentDetailService from '../services/assessment-detail.service.js';
import { readIdParam, getOr404 } from '../utils/http.js';
import type { UpsertAssessmentDetailInput } from '../validations/assessment-detail.validation.js';

export async function listAssessmentDetails(_req: Request, res: Response) {
  const assessmentDetails = await assessmentDetailService.listAssessmentDetails();
  res.json({ assessmentDetails });
}

export async function saveAssessmentDetail(
  req: Request<unknown, unknown, UpsertAssessmentDetailInput>,
  res: Response,
) {
  const assessmentDetail = await assessmentDetailService.upsertAssessmentDetail(req.body);
  res.status(201).json({ assessmentDetail });
}

export async function deleteAssessmentDetail(req: Request, res: Response) {
  const id = readIdParam(req);
  await getOr404(assessmentDetailService.getAssessmentDetail(id), 'Assessment detail');
  await assessmentDetailService.deleteAssessmentDetail(id);
  res.status(204).end();
}
