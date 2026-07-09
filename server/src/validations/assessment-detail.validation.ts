import { z } from 'zod';

export const upsertAssessmentDetailSchema = z.object({
  assessmentTypeId: z.string().trim().min(1, 'Assessment type is required'),
  // Introduction — rich-text (HTML) fields.
  summary: z.string().trim().max(50000).optional().default(''),
  objective: z.string().trim().max(50000).optional().default(''),
  approach: z.string().trim().max(50000).optional().default(''),
  // Audit Methodology / Framework — rich-text (HTML) fields.
  framework: z.string().trim().max(50000).optional().default(''),
  activityType: z.string().trim().max(50000).optional().default(''),
  auditApproach: z.string().trim().max(50000).optional().default(''),
  // Scanning Methodology may embed base64 images, so the cap is generous.
  scanningHtml: z.string().max(20_000_000).optional().default(''),
});

export type UpsertAssessmentDetailInput = z.infer<typeof upsertAssessmentDetailSchema>;
