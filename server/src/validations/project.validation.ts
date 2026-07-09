import { z } from 'zod';

export const PROJECT_TYPES = [
  'VAPT',
  'PT',
  'Config Review',
  'Compliance Audit',
  'Red Team Engagement',
  'Source Code Audit',
] as const;

export const PROJECT_STATUSES = [
  'lead',
  'onboarding',
  'prereq_pending',
  'allocated',
  'stage1_in_progress',
  'stage1_under_review',
  'stage1_qa',
  'stage1_sent',
  'awaiting_patch',
  'stage2_pending',
  'stage2_in_progress',
  'closed',
  'on_hold',
] as const;

export const createProjectSchema = z.object({
  code: z.string().trim().min(1, 'Project code is required').max(64),
  name: z.string().trim().min(1, 'Project name is required').max(200),
  type: z.enum(PROJECT_TYPES),
  status: z.enum(PROJECT_STATUSES),
  // Accept YYYY-MM-DD from the date input; optional.
  targetEndDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Expected YYYY-MM-DD')
    .optional(),
});

export type CreateProjectInput = z.infer<typeof createProjectSchema>;

// Full edit of a project. Same shape as create, but targetEndDate may be an
// empty string to clear it.
export const updateProjectSchema = z.object({
  code: z.string().trim().min(1, 'Project code is required').max(64),
  name: z.string().trim().min(1, 'Project name is required').max(200),
  type: z.enum(PROJECT_TYPES),
  status: z.enum(PROJECT_STATUSES),
  targetEndDate: z
    .union([z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Expected YYYY-MM-DD'), z.literal('')])
    .optional(),
});

export type UpdateProjectInput = z.infer<typeof updateProjectSchema>;
