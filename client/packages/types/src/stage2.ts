import type { VulnStatus } from './vulnerabilities';

/**
 * One Stage 2 round groups revalidation results for one or more vulnerabilities.
 * The spec calls out unlimited rounds — `roundNumber` is 1..N.
 */
export interface Stage2Round {
  id: string;
  projectId: string;
  assessmentId: string;
  roundNumber: number;
  startDate: string;
  endDate?: string;
  leadAuditorId: string;
  status: 'open' | 'in_progress' | 'closed';
  vulnerabilityIdsInScope: string[];
  notes?: string;
}

export interface RevalidationResult {
  id: string;
  roundId: string;
  vulnerabilityId: string;
  previousStatus: VulnStatus;
  newStatus: VulnStatus;
  patchEvidenceAttachmentIds: string[];
  retestedAt: string;
  retestedById: string;
  notes?: string;
}
