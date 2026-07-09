import { prisma } from '../config/prisma.js';
import type { SaveAssessmentToolsInput } from '../validations/assessment-tool.validation.js';

export function listAssessmentTools() {
  return prisma.assessmentTool.findMany({
    include: { assessmentType: true },
    orderBy: [{ assessmentType: { name: 'asc' } }, { sortOrder: 'asc' }],
  });
}

export function listToolsByType(assessmentTypeId: string) {
  return prisma.assessmentTool.findMany({
    where: { assessmentTypeId },
    // Include the joined type so the save response matches the list shape
    // (the client groups tools by their embedded assessmentType).
    include: { assessmentType: true },
    orderBy: { sortOrder: 'asc' },
  });
}

/** Replace the entire tool list for one assessment type in a single transaction. */
export async function saveToolsForType(input: SaveAssessmentToolsInput) {
  const { assessmentTypeId, tools } = input;
  await prisma.$transaction([
    prisma.assessmentTool.deleteMany({ where: { assessmentTypeId } }),
    prisma.assessmentTool.createMany({
      data: tools.map((t, i) => ({
        assessmentTypeId,
        name: t.name,
        version: t.version,
        source: t.source,
        sortOrder: i,
      })),
    }),
  ]);
  return listToolsByType(assessmentTypeId);
}
