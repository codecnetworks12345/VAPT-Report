import type { Request, Response } from 'express';
import * as projectService from '../services/project.service.js';
import { readIdParam, getOr404 } from '../utils/http.js';
import type {
  CreateProjectInput,
  UpdateProjectInput,
} from '../validations/project.validation.js';

export async function listProjects(_req: Request, res: Response) {
  const projects = await projectService.listProjects();
  res.json({ projects });
}

export async function createProject(
  req: Request<unknown, unknown, CreateProjectInput>,
  res: Response,
) {
  const project = await projectService.createProject(req.body);
  res.status(201).json({ project });
}

export async function updateProject(req: Request, res: Response) {
  const id = readIdParam(req);
  await getOr404(projectService.getProject(id), 'Project');
  const project = await projectService.updateProject(id, req.body as UpdateProjectInput);
  res.json({ project });
}
