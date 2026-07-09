import type { Request, Response } from 'express';
import * as assessmentToolService from '../services/assessment-tool.service.js';
import type { SaveAssessmentToolsInput } from '../validations/assessment-tool.validation.js';

export async function listAssessmentTools(_req: Request, res: Response) {
  const assessmentTools = await assessmentToolService.listAssessmentTools();
  res.json({ assessmentTools });
}

export async function saveAssessmentTools(
  req: Request<unknown, unknown, SaveAssessmentToolsInput>,
  res: Response,
) {
  const tools = await assessmentToolService.saveToolsForType(req.body);
  res.status(200).json({ tools });
}
