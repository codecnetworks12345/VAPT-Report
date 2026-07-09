import { prisma } from '../config/prisma.js';
import type { UpsertReportTypeInput } from '../validations/report-type.validation.js';

// The standard options, seeded on first use so the dropdown is never empty.
const DEFAULTS = ['First Audit Report', 'Follow-up Audit Report', 'Closure Audit Report'];

export async function listReportTypes() {
  const existing = await prisma.reportType.findMany({
    orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
  });
  if (existing.length) return existing;
  await prisma.reportType.createMany({
    data: DEFAULTS.map((name, i) => ({ name, sortOrder: i })),
    skipDuplicates: true,
  });
  return prisma.reportType.findMany({ orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }] });
}

export function getReportType(id: string) {
  return prisma.reportType.findUnique({ where: { id } });
}

export function createReportType(input: UpsertReportTypeInput) {
  return prisma.reportType.create({ data: input });
}

export function updateReportType(id: string, input: UpsertReportTypeInput) {
  return prisma.reportType.update({ where: { id }, data: input });
}

export function deleteReportType(id: string) {
  return prisma.reportType.delete({ where: { id } });
}
