import { z } from 'zod';

// A "type of assessment" is now a free-form service name (e.g. "Web Application")
// managed by the user, no longer constrained to a fixed enum.
export const createAssessmentTypeSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(200),
  description: z.string().trim().max(2000).optional().default(''),
});

export type CreateAssessmentTypeInput = z.infer<typeof createAssessmentTypeSchema>;

// Rename — same shape as create.
export const updateAssessmentTypeSchema = createAssessmentTypeSchema;
export type UpdateAssessmentTypeInput = z.infer<typeof updateAssessmentTypeSchema>;
