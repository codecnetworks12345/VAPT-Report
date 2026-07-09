import { prisma } from '../config/prisma.js';
import type {
  CreateAssessmentTypeInput,
  UpdateAssessmentTypeInput,
} from '../validations/assessment-type.validation.js';

export function listAssessmentTypes() {
  return prisma.assessmentType.findMany({ orderBy: { name: 'asc' } });
}

export function getAssessmentType(id: string) {
  return prisma.assessmentType.findUnique({ where: { id } });
}

export function createAssessmentType(input: CreateAssessmentTypeInput) {
  return prisma.assessmentType.create({
    data: { name: input.name, description: input.description },
  });
}

export function updateAssessmentType(id: string, input: UpdateAssessmentTypeInput) {
  return prisma.assessmentType.update({
    where: { id },
    data: { name: input.name, description: input.description },
  });
}

export function deleteAssessmentType(id: string) {
  return prisma.assessmentType.delete({ where: { id } });
}
