import { prisma } from '../config/prisma.js';
import type {
  CreateProjectInput,
  UpdateProjectInput,
} from '../validations/project.validation.js';

export function listProjects() {
  return prisma.project.findMany({ orderBy: { createdAt: 'desc' } });
}

export function getProject(id: string) {
  return prisma.project.findUnique({ where: { id } });
}

export function updateProject(id: string, input: UpdateProjectInput) {
  return prisma.project.update({
    where: { id },
    data: {
      code: input.code,
      name: input.name,
      type: input.type,
      status: input.status,
      targetEndDate: input.targetEndDate ? new Date(input.targetEndDate) : null,
    },
  });
}

export function createProject(input: CreateProjectInput) {
  return prisma.project.create({
    data: {
      code: input.code,
      name: input.name,
      type: input.type,
      status: input.status,
      targetEndDate: input.targetEndDate ? new Date(input.targetEndDate) : null,
    },
  });
}
