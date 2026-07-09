import type { Router } from 'express';
import { createCrudRouter } from '../utils/crud.js';
import * as teamMemberService from '../services/team-member.service.js';
import { upsertTeamMemberSchema } from '../validations/team-member.validation.js';

// A pure catalog resource — the standard CRUD router covers it entirely.
export const teamMemberRouter: Router = createCrudRouter({
  service: {
    list: teamMemberService.listTeamMembers,
    get: teamMemberService.getTeamMember,
    create: teamMemberService.createTeamMember,
    update: teamMemberService.updateTeamMember,
    remove: teamMemberService.deleteTeamMember,
  },
  schema: upsertTeamMemberSchema,
  resource: 'Team member',
  key: 'teamMember',
  listKey: 'teamMembers',
});
