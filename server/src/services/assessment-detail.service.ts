import { prisma } from '../config/prisma.js';
import type { UpsertAssessmentDetailInput } from '../validations/assessment-detail.validation.js';

export function listAssessmentDetails() {
  return prisma.assessmentDetail.findMany({
    include: { assessmentType: true },
    orderBy: { assessmentType: { name: 'asc' } },
  });
}

export function getAssessmentDetail(id: string) {
  return prisma.assessmentDetail.findUnique({ where: { id } });
}

/** Insert or update the Introduction + Audit Methodology fields for a type. */
export function upsertAssessmentDetail(input: UpsertAssessmentDetailInput) {
  const fields = {
    summary: input.summary,
    objective: input.objective,
    approach: input.approach,
    framework: input.framework,
    activityType: input.activityType,
    auditApproach: input.auditApproach,
    scanningHtml: input.scanningHtml,
  };
  return prisma.assessmentDetail.upsert({
    where: { assessmentTypeId: input.assessmentTypeId },
    update: fields,
    create: { assessmentTypeId: input.assessmentTypeId, ...fields },
    include: { assessmentType: true },
  });
}

export function deleteAssessmentDetail(id: string) {
  return prisma.assessmentDetail.delete({ where: { id } });
}
