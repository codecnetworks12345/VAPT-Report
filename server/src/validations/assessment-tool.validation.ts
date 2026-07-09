import { z } from 'zod';

export const TOOL_SOURCES = ['Open Source', 'Licensed'] as const;

// Bulk-replace the full tool list for one assessment type.
export const saveAssessmentToolsSchema = z.object({
  assessmentTypeId: z.string().trim().min(1, 'Assessment type is required'),
  tools: z
    .array(
      z.object({
        name: z.string().trim().min(1, 'Tool name is required').max(200),
        version: z.string().trim().max(100).optional().default(''),
        source: z.enum(TOOL_SOURCES),
      }),
    )
    .max(200),
});

export type SaveAssessmentToolsInput = z.infer<typeof saveAssessmentToolsSchema>;
