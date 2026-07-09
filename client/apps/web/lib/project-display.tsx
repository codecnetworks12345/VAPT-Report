import type { ProjectStatus } from '@cyberops/types';

export const STATUS_LABEL: Record<ProjectStatus, string> = {
  lead: 'Lead',
  onboarding: 'Onboarding',
  prereq_pending: 'Prereq pending',
  allocated: 'Allocated',
  stage1_in_progress: 'Stage 1 · in progress',
  stage1_under_review: 'Stage 1 · review',
  stage1_qa: 'Stage 1 · QA',
  stage1_sent: 'Stage 1 · sent',
  awaiting_patch: 'Awaiting patch',
  stage2_pending: 'Stage 2 · pending',
  stage2_in_progress: 'Stage 2 · in progress',
  closed: 'Closed',
  on_hold: 'On hold',
};

/**
 * Lifecycle order — used for sorting and rendering the progress strip on the
 * detail page. `on_hold` is intentionally last; it isn't part of the linear
 * flow, it's an out-of-band parking state.
 */
export const STATUS_LIFECYCLE_ORDER: ProjectStatus[] = [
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
];

/**
 * Steps shown in the progress strip on the detail page — collapses noisy
 * stage1_* sub-states into a single "Stage 1" step. Used for visual flow,
 * not status accounting.
 */
export const LIFECYCLE_STEPS: Array<{
  key: string;
  label: string;
  statuses: ProjectStatus[];
}> = [
  { key: 'intake', label: 'Intake', statuses: ['lead', 'onboarding', 'prereq_pending'] },
  { key: 'allocated', label: 'Allocated', statuses: ['allocated'] },
  {
    key: 'stage1',
    label: 'Stage 1',
    statuses: ['stage1_in_progress', 'stage1_under_review', 'stage1_qa', 'stage1_sent'],
  },
  { key: 'patch', label: 'Patch', statuses: ['awaiting_patch'] },
  { key: 'stage2', label: 'Stage 2', statuses: ['stage2_pending', 'stage2_in_progress'] },
  { key: 'closed', label: 'Closed', statuses: ['closed'] },
];

/**
 * Returns 0..(LIFECYCLE_STEPS.length-1). `on_hold` returns -1.
 */
export function lifecycleStepIndex(status: ProjectStatus): number {
  if (status === 'on_hold') return -1;
  const idx = LIFECYCLE_STEPS.findIndex((s) => (s.statuses as ProjectStatus[]).includes(status));
  return idx;
}

// Distinct, vivid colour per lifecycle stage (independent of the single-blue
// accent) so the status column reads at a glance: grey intake → cyan allocated
// → violet Stage 1 → amber patch → blue Stage 2 → green closed → red on-hold.
export const STATUS_BADGE: Record<ProjectStatus, { dot: string; text: string }> = {
  lead: { dot: 'bg-slate-400', text: 'text-slate-400' },
  onboarding: { dot: 'bg-slate-400', text: 'text-slate-400' },
  prereq_pending: { dot: 'bg-slate-400', text: 'text-slate-400' },
  allocated: { dot: 'bg-cyan-400', text: 'text-cyan-400' },
  stage1_in_progress: { dot: 'bg-violet-400', text: 'text-violet-400' },
  stage1_under_review: { dot: 'bg-violet-400', text: 'text-violet-400' },
  stage1_qa: { dot: 'bg-violet-400', text: 'text-violet-400' },
  stage1_sent: { dot: 'bg-amber-400', text: 'text-amber-400' },
  awaiting_patch: { dot: 'bg-amber-400', text: 'text-amber-400' },
  stage2_pending: { dot: 'bg-blue-400', text: 'text-blue-400' },
  stage2_in_progress: { dot: 'bg-blue-400', text: 'text-blue-400' },
  closed: { dot: 'bg-emerald-400', text: 'text-emerald-400' },
  on_hold: { dot: 'bg-red-400', text: 'text-red-400' },
};

export function riskBand(score: number): 'low' | 'medium' | 'high' | 'critical' {
  if (score <= 30) return 'low';
  if (score <= 60) return 'medium';
  if (score <= 80) return 'high';
  return 'critical';
}

export const RISK_BAND_CLASS: Record<'low' | 'medium' | 'high' | 'critical', string> = {
  low: 'border-neon-green/40 bg-neon-green/10 text-neon-green',
  medium: 'border-severity-medium/40 bg-severity-medium/10 text-severity-medium',
  high: 'border-severity-high/40 bg-severity-high/10 text-severity-high',
  critical: 'border-severity-critical/40 bg-severity-critical/10 text-severity-critical',
};

export const RISK_BAND_LABEL: Record<'low' | 'medium' | 'high' | 'critical', string> = {
  low: 'Low',
  medium: 'Medium',
  high: 'High',
  critical: 'Critical',
};
