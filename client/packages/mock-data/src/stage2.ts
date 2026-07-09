import type {
  Project,
  ProjectStatus,
  RevalidationResult,
  Severity,
  Stage2Round,
  Vulnerability,
  VulnStatus,
} from '@cyberops/types';
import { mockProjects } from './projects';
import { mockVulnerabilities, vulnsByProjectId } from './vulnerabilities';
import { mockAssessments } from './assessments';

/**
 * The four project lifecycle states where Stage 2 (re-validation / patch verification)
 * is relevant. `awaiting_patch` means Stage 1 is sent and the patch window is open
 * but no round has started yet. `closed` is here so historical Stage 2 outcomes
 * remain visible on the dashboards.
 */
export const STAGE2_LIFECYCLE_STATUSES: ProjectStatus[] = [
  'awaiting_patch',
  'stage2_pending',
  'stage2_in_progress',
  'closed',
];

/** Round status ordering — open (scheduled) → in_progress → closed. */
export const ROUND_STATUS_ORDER: Stage2Round['status'][] = [
  'open',
  'in_progress',
  'closed',
];

/**
 * Stage 2 rounds. One per (project, iteration) where the project has reached a
 * Stage 2-eligible lifecycle state AND a Stage 2 assessment record exists in
 * `mockAssessments`. Projects in `awaiting_patch` have no round yet (patch
 * window open) — they surface on /stage2 with a "Start Stage 2 round" affordance
 * instead.
 */
export const mockStage2Rounds: Stage2Round[] = [
  // p-008 Consumer Portal VAPT — re-test in progress, 3 Stage-1 findings in scope.
  {
    id: 'r-008-1',
    projectId: 'p-008',
    assessmentId: 'a-008-s2-1',
    roundNumber: 1,
    startDate: '2026-05-05',
    endDate: '2026-05-14',
    leadAuditorId: 'u-tl-1',
    status: 'in_progress',
    vulnerabilityIdsInScope: ['v-024', 'v-025', 'v-026'],
    notes:
      'OIDC auth refactor merged during patch window — retest both /orders ownership and the new auth path.',
  },

  // p-013 AMC Quarterly Q1 — single clean revalidation round, closed.
  {
    id: 'r-013-1',
    projectId: 'p-013',
    assessmentId: 'a-013-s2-1',
    roundNumber: 1,
    startDate: '2026-02-05',
    endDate: '2026-02-11',
    leadAuditorId: 'u-tl-1',
    status: 'closed',
    vulnerabilityIdsInScope: ['v-033', 'v-034'],
    notes: 'Both Stage-1 findings verified fixed; project closed by QA on 2026-02-11.',
  },

  // p-014 Mobile Banking — scheduled, opens tomorrow (2026-05-26).
  {
    id: 'r-014-1',
    projectId: 'p-014',
    assessmentId: 'a-014-s2-1',
    roundNumber: 1,
    startDate: '2026-05-26',
    leadAuditorId: 'u-tl-1',
    status: 'open',
    vulnerabilityIdsInScope: ['v-035', 'v-036', 'v-037', 'v-038'],
    notes: 'Client patch confirmation received 2026-05-23 — round opens after long-weekend cooldown.',
  },

  // p-021 Ground Station — closed, one regression net-new (v-050).
  {
    id: 'r-021-1',
    projectId: 'p-021',
    assessmentId: 'a-021-s2-1',
    roundNumber: 1,
    startDate: '2026-03-12',
    endDate: '2026-03-15',
    leadAuditorId: 'u-tl-1',
    status: 'closed',
    vulnerabilityIdsInScope: ['v-048', 'v-049'],
    notes:
      'Both Stage-1 verified fixed; net-new regression VULN-2026-0050 discovered during retest of v-049 — tracked under stage 2 assessment, accepted before sign-off.',
  },
];

/**
 * Per-(round, vulnerability) revalidation outcomes. Only Stage-1 findings in the
 * round's `vulnerabilityIdsInScope` get retested — net-new Stage 2 vulns
 * (e.g. v-027, v-050) are net-new findings, not retests, and live in
 * `mockVulnerabilities` with their own assessment id.
 */
export const mockRevalidationResults: RevalidationResult[] = [
  // r-008-1 — round in progress, 3 retests so far (matches the 3 in-scope vulns).
  {
    id: 'rr-008-1-024',
    roundId: 'r-008-1',
    vulnerabilityId: 'v-024',
    previousStatus: 'Open',
    newStatus: 'Fixed',
    patchEvidenceAttachmentIds: ['att-r008-024-1'],
    retestedAt: '2026-05-07T11:00:00+05:30',
    retestedById: 'u-l3-1',
    notes:
      'Ownership-check middleware reinstated on /orders/{id}. 50 sampled IDs all return 403 for non-owners. Note: auth-service refactor introduced a parallel regression — tracked as VULN-2026-0027.',
  },
  {
    id: 'rr-008-1-025',
    roundId: 'r-008-1',
    vulnerabilityId: 'v-025',
    previousStatus: 'Open',
    newStatus: 'Partially Fixed',
    patchEvidenceAttachmentIds: ['att-r008-025-1'],
    retestedAt: '2026-05-08T14:30:00+05:30',
    retestedById: 'u-l3-1',
    notes:
      'CSP added + agent dashboard template now output-encodes title. Mobile agent view (legacy WebView) still renders raw — needs a second pass.',
  },
  {
    id: 'rr-008-1-026',
    roundId: 'r-008-1',
    vulnerabilityId: 'v-026',
    previousStatus: 'Open',
    newStatus: 'Fixed',
    patchEvidenceAttachmentIds: ['att-r008-026-1', 'att-r008-026-2'],
    retestedAt: '2026-05-09T10:15:00+05:30',
    retestedById: 'u-l3-1',
    notes:
      'Migrated to Argon2id (cost 3, memory 64 MiB). Forced password reset campaign hit 94% of active users; legacy MD5 column dropped.',
  },

  // r-013-1 — closed, both Stage-1 findings cleanly fixed.
  {
    id: 'rr-013-1-033',
    roundId: 'r-013-1',
    vulnerabilityId: 'v-033',
    previousStatus: 'Open',
    newStatus: 'Fixed',
    patchEvidenceAttachmentIds: ['att-r013-033-1'],
    retestedAt: '2026-02-06T09:30:00+05:30',
    retestedById: 'u-l2-1',
    notes: 'CSRF tokens enforced on all state-changing endpoints; double-submit cookie verified.',
  },
  {
    id: 'rr-013-1-034',
    roundId: 'r-013-1',
    vulnerabilityId: 'v-034',
    previousStatus: 'Open',
    newStatus: 'Fixed',
    patchEvidenceAttachmentIds: ['att-r013-034-1'],
    retestedAt: '2026-02-08T15:00:00+05:30',
    retestedById: 'u-l2-1',
    notes: 'Rate-limit applied at gateway (60 req/min/IP). Burp Intruder 1000-thread run rejected at 61st.',
  },

  // r-021-1 — closed, both Stage-1 fixed; v-050 is a separate net-new finding.
  {
    id: 'rr-021-1-048',
    roundId: 'r-021-1',
    vulnerabilityId: 'v-048',
    previousStatus: 'Open',
    newStatus: 'Fixed',
    patchEvidenceAttachmentIds: ['att-r021-048-1'],
    retestedAt: '2026-03-13T11:00:00+05:30',
    retestedById: 'u-l3-1',
    notes: 'Telemetry endpoint moved behind mTLS; cert pinning on ground-station agents.',
  },
  {
    id: 'rr-021-1-049',
    roundId: 'r-021-1',
    vulnerabilityId: 'v-049',
    previousStatus: 'Open',
    newStatus: 'Fixed',
    patchEvidenceAttachmentIds: ['att-r021-049-1'],
    retestedAt: '2026-03-14T16:20:00+05:30',
    retestedById: 'u-l3-1',
    notes:
      'NTP signing keys rotated + role separation enforced. During retest spotted a related schedule-drift handler with the old logic — opened VULN-2026-0050 as a net-new Stage 2 finding.',
  },
];

// ── Lookups ────────────────────────────────────────────────────────────────

export const roundsById: Record<string, Stage2Round | undefined> = Object.fromEntries(
  mockStage2Rounds.map((r) => [r.id, r] as const),
);

export const retestsById: Record<string, RevalidationResult | undefined> = Object.fromEntries(
  mockRevalidationResults.map((r) => [r.id, r] as const),
);

export function roundsByProjectId(projectId: string): Stage2Round[] {
  return mockStage2Rounds
    .filter((r) => r.projectId === projectId)
    .sort((a, b) => a.roundNumber - b.roundNumber);
}

export function roundsByAssessmentId(assessmentId: string): Stage2Round[] {
  return mockStage2Rounds
    .filter((r) => r.assessmentId === assessmentId)
    .sort((a, b) => a.roundNumber - b.roundNumber);
}

export function retestsByRoundId(roundId: string): RevalidationResult[] {
  return mockRevalidationResults
    .filter((r) => r.roundId === roundId)
    .sort((a, b) => a.retestedAt.localeCompare(b.retestedAt));
}

export function retestsByVulnId(vulnerabilityId: string): RevalidationResult[] {
  return mockRevalidationResults
    .filter((r) => r.vulnerabilityId === vulnerabilityId)
    .sort((a, b) => a.retestedAt.localeCompare(b.retestedAt));
}

export function latestRetestForVuln(vulnerabilityId: string): RevalidationResult | undefined {
  const list = retestsByVulnId(vulnerabilityId);
  return list.length > 0 ? list[list.length - 1] : undefined;
}

// ── Project-level helpers ──────────────────────────────────────────────────

export function eligibleForStage2(project: Project): boolean {
  return STAGE2_LIFECYCLE_STATUSES.includes(project.status);
}

/**
 * The "current" round for the project — most recent non-closed round if one
 * exists, else the most recent closed round (so historical projects still show
 * something useful). Returns undefined for awaiting_patch projects with no round.
 */
export function currentRoundForProject(project: Project): Stage2Round | undefined {
  const rounds = roundsByProjectId(project.id);
  if (rounds.length === 0) return undefined;
  const open = rounds.filter((r) => r.status !== 'closed');
  if (open.length > 0) return open[open.length - 1];
  return rounds[rounds.length - 1];
}

// ── Outcome / closure logic ────────────────────────────────────────────────

export interface OutcomeSplit {
  fixed: number;
  partial: number;
  openOrReopened: number;
  risk: number; // Risk Accepted + False Positive
  pending: number; // in-scope but no retest result yet
}

/**
 * Bucket the round's in-scope vulnerabilities by their latest known status
 * (retest result if one exists for this round, else the vulnerability's
 * current `status`).
 */
export function outcomeSplitForRound(
  round: Stage2Round,
  vulnsById: Record<string, Vulnerability | undefined>,
  retests: RevalidationResult[] = retestsByRoundId(round.id),
): OutcomeSplit {
  const retestByVuln = new Map(retests.map((r) => [r.vulnerabilityId, r] as const));
  const split: OutcomeSplit = { fixed: 0, partial: 0, openOrReopened: 0, risk: 0, pending: 0 };
  for (const vulnId of round.vulnerabilityIdsInScope) {
    const retest = retestByVuln.get(vulnId);
    const status: VulnStatus | undefined = retest?.newStatus ?? vulnsById[vulnId]?.status;
    if (!status) {
      split.pending += 1;
    } else if (status === 'Fixed') {
      split.fixed += 1;
    } else if (status === 'Partially Fixed') {
      split.partial += 1;
    } else if (status === 'Risk Accepted' || status === 'False Positive') {
      split.risk += 1;
    } else {
      split.openOrReopened += 1;
    }
  }
  return split;
}

/**
 * Human-readable reasons the round can't be closed yet. Empty array means the
 * "Mark round closed" button should be enabled.
 */
export function closureBlockersForRound(
  round: Stage2Round,
  vulnsById: Record<string, Vulnerability | undefined>,
  retests: RevalidationResult[] = retestsByRoundId(round.id),
): string[] {
  if (round.status === 'closed') return [];
  const blockers: string[] = [];
  const retestByVuln = new Map(retests.map((r) => [r.vulnerabilityId, r] as const));
  const unretested: string[] = [];
  for (const vulnId of round.vulnerabilityIdsInScope) {
    if (!retestByVuln.has(vulnId)) unretested.push(vulnId);
  }
  if (unretested.length > 0) {
    blockers.push(
      `${unretested.length} of ${round.vulnerabilityIdsInScope.length} in-scope findings have no retest result yet.`,
    );
  }
  if (round.status === 'open') {
    blockers.push('Round has not been started — set status to In Progress first.');
  }
  return blockers;
}

/**
 * Project-level closure: all Stage-1 critical/high findings must be terminal
 * (Fixed / Risk Accepted / False Positive), every Stage 2 round must be closed,
 * and no net-new Stage 2 finding may still be open at critical/high.
 */
export function projectReadyForClosure(
  project: Project,
  vulns: Vulnerability[] = vulnsByProjectId(project.id),
  rounds: Stage2Round[] = roundsByProjectId(project.id),
): { ready: boolean; blockers: string[] } {
  const blockers: string[] = [];
  const TERMINAL: VulnStatus[] = ['Fixed', 'Risk Accepted', 'False Positive'];
  const blockingSeverities: Severity[] = ['Critical', 'High'];
  const blockingOpen = vulns.filter(
    (v) => blockingSeverities.includes(v.severity) && !TERMINAL.includes(v.status),
  );
  if (blockingOpen.length > 0) {
    blockers.push(
      `${blockingOpen.length} critical/high finding${blockingOpen.length === 1 ? '' : 's'} still open or partially fixed.`,
    );
  }
  if (rounds.length === 0 && project.status !== 'awaiting_patch') {
    blockers.push('No Stage 2 round exists yet.');
  }
  const openRounds = rounds.filter((r) => r.status !== 'closed');
  if (openRounds.length > 0) {
    blockers.push(
      `${openRounds.length} Stage 2 round${openRounds.length === 1 ? '' : 's'} still open.`,
    );
  }
  return { ready: blockers.length === 0, blockers };
}

// ── Cross-portfolio KPI counts (cheap, recomputed on each call) ────────────

export function stage2KpiCounts(): {
  inRevalidation: number; // projects with at least one non-closed round
  awaitingPatch: number; // patch window open, no round yet
  readyToClose: number; // projects whose blockers list is empty + status not yet closed
  reopened: number; // vulns currently in Reopened status
} {
  let inRevalidation = 0;
  let awaitingPatch = 0;
  let readyToClose = 0;
  const counted = new Set<string>();
  for (const project of mockProjects) {
    if (!eligibleForStage2(project)) continue;
    if (counted.has(project.id)) continue;
    counted.add(project.id);
    if (project.status === 'awaiting_patch') {
      awaitingPatch += 1;
      continue;
    }
    const rounds = roundsByProjectId(project.id);
    const hasOpen = rounds.some((r) => r.status !== 'closed');
    if (hasOpen) inRevalidation += 1;
    if (project.status !== 'closed') {
      const { ready } = projectReadyForClosure(project, undefined, rounds);
      if (ready && rounds.length > 0) readyToClose += 1;
    }
  }
  const reopened = mockVulnerabilities.filter((v) => v.status === 'Reopened').length;
  return { inRevalidation, awaitingPatch, readyToClose, reopened };
}

/**
 * Sanity: every round's assessmentId must reference an assessment with
 * stage === 'stage2'. We can't import from `./assessments` at module top
 * without risking circulars in some bundlers, but the sort is cheap.
 */
export function _stage2RoundAssessmentLinks(): {
  roundId: string;
  ok: boolean;
}[] {
  return mockStage2Rounds.map((round) => {
    const a = mockAssessments.find((x) => x.id === round.assessmentId);
    return { roundId: round.id, ok: a?.stage === 'stage2' };
  });
}
