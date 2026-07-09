import { z } from 'zod';

// A "Type of Audit Report" option. Used for both create (POST) and update (PUT).
export const upsertReportTypeSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(200),
});

export type UpsertReportTypeInput = z.infer<typeof upsertReportTypeSchema>;
