import { z } from 'zod';

// Master-catalog team member. Used for both create (POST) and update (PUT).
export const upsertTeamMemberSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(200),
  designation: z.string().trim().max(200).optional().default(''),
  email: z.string().trim().max(200).optional().default(''),
  quals: z.string().trim().max(2000).optional().default(''),
  certInListed: z.string().trim().max(10).optional().default('No'),
});

export type UpsertTeamMemberInput = z.infer<typeof upsertTeamMemberSchema>;
