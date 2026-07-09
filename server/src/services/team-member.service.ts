import { prisma } from '../config/prisma.js';
import type { UpsertTeamMemberInput } from '../validations/team-member.validation.js';

export function listTeamMembers() {
  return prisma.teamMember.findMany({ orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }] });
}

export function getTeamMember(id: string) {
  return prisma.teamMember.findUnique({ where: { id } });
}

export function createTeamMember(input: UpsertTeamMemberInput) {
  return prisma.teamMember.create({ data: input });
}

export function updateTeamMember(id: string, input: UpsertTeamMemberInput) {
  return prisma.teamMember.update({ where: { id }, data: input });
}

export function deleteTeamMember(id: string) {
  return prisma.teamMember.delete({ where: { id } });
}
