import type {
  ExecutiveKpis,
  TechnicalKpis,
  FinanceKpis,
  EmployeeKpis,
} from '@cyberops/types';
import { mockProjects } from './projects';
import { clientsById } from './clients';
import {
  STAGE2_LIFECYCLE_STATUSES,
  currentRoundForProject,
  roundsByProjectId,
  stage2KpiCounts,
} from './stage2';

export const executiveKpis: ExecutiveKpis = {
  activeRevenueINR: 10_480_000,
  pipelineINR: 1_550_000,
  activeProjects: 20,
  onTimePercent: 67,
  projectStatusMix: [
    { status: 'lead', count: 1 },
    { status: 'onboarding', count: 1 },
    { status: 'prereq_pending', count: 1 },
    { status: 'allocated', count: 2 },
    { status: 'stage1_in_progress', count: 5 },
    { status: 'stage1_under_review', count: 1 },
    { status: 'stage1_qa', count: 2 },
    { status: 'stage1_sent', count: 1 },
    { status: 'awaiting_patch', count: 2 },
    { status: 'stage2_pending', count: 1 },
    { status: 'stage2_in_progress', count: 1 },
    { status: 'closed', count: 3 },
    { status: 'on_hold', count: 2 },
  ],
  topClients: [
    { clientName: 'Indus Cyber Defence', activeProjects: 2, revenueINR: 2_300_000 },
    { clientName: 'Sahyadri Aerospace', activeProjects: 2, revenueINR: 2_250_000 },
    { clientName: 'Bharat Energy Corp', activeProjects: 2, revenueINR: 1_900_000 },
    { clientName: 'Ministry of Power', activeProjects: 1, revenueINR: 1_800_000 },
    { clientName: 'Pioneer Space Systems', activeProjects: 1, revenueINR: 1_450_000 },
  ],
};

/**
 * Stage 2 queue and counts are derived from the live data graph so they stay
 * in sync as round + retest mock records change. Date math anchors to the
 * project createdAt because we don't have a Stage-1-sent timestamp in the
 * domain model yet — close enough for the dashboard until billing/sla land.
 */
const stage2Counts = stage2KpiCounts();
const stage2QueueRows = mockProjects
  .filter((p) => STAGE2_LIFECYCLE_STATUSES.includes(p.status) && p.status !== 'closed')
  .map((p) => {
    const round = currentRoundForProject(p);
    const rounds = roundsByProjectId(p.id);
    const anchor = round?.startDate ?? rounds[rounds.length - 1]?.startDate ?? p.createdAt;
    const ageDays = Math.max(
      0,
      Math.round((new Date('2026-05-25').getTime() - new Date(anchor).getTime()) / 86_400_000),
    );
    return {
      projectId: p.id,
      projectCode: p.code,
      clientName: clientsById[p.clientId]?.name ?? p.clientId,
      ageDays,
    };
  })
  .sort((a, b) => b.ageDays - a.ageDays);

export const technicalKpis: TechnicalKpis = {
  activeAssessments: 13,
  totalVulnBacklog: 184,
  slaAtRisk: 4,
  vulnBySeverity: {
    Critical: 7,
    High: 42,
    Medium: 78,
    Low: 51,
    Informational: 6,
  },
  stage2Queue: stage2QueueRows,
  stage2InRevalidation: stage2Counts.inRevalidation,
  reopenedCount: stage2Counts.reopened,
  stage2ReadyToClose: stage2Counts.readyToClose,
};

export const financeKpis: FinanceKpis = {
  invoicedThisQuarterINR: 22_400_000,
  outstandingINR: 8_150_000,
  overdueCount: 3,
  amcsRenewing30dCount: 5,
  recentInvoices: [
    {
      number: 'INV-2026-0142',
      clientName: 'Bharat Energy Corp',
      amountINR: 1_240_000,
      status: 'paid',
      issuedAt: '2026-05-12',
    },
    {
      number: 'INV-2026-0141',
      clientName: 'Shivalik SMB Bank',
      amountINR: 875_000,
      status: 'sent',
      issuedAt: '2026-05-10',
    },
    {
      number: 'INV-2026-0140',
      clientName: 'Aravali Health Network',
      amountINR: 690_000,
      status: 'sent',
      issuedAt: '2026-05-06',
    },
    {
      number: 'INV-2026-0138',
      clientName: 'Vindhya Telecom Ltd',
      amountINR: 540_000,
      status: 'overdue',
      issuedAt: '2026-04-18',
    },
    {
      number: 'INV-2026-0135',
      clientName: 'Sahyadri Aerospace',
      amountINR: 1_020_000,
      status: 'paid',
      issuedAt: '2026-04-09',
    },
    {
      number: 'INV-2026-0132',
      clientName: 'Konkan Logistics',
      amountINR: 410_000,
      status: 'overdue',
      issuedAt: '2026-03-28',
    },
  ],
};

/**
 * Per-user workload snapshots. Keyed by `User.id` from `mockUsers`.
 * Users absent from this map (Finance, QA, Client, Account Manager) get the
 * zero values returned by `getEmployeeKpis()`.
 */
const employeeKpisByUserId: Record<string, EmployeeKpis> = {
  'u-ph': { activeAssessments: 2, draftReports: 1, vulnsLogged: 14 },
  'u-th': { activeAssessments: 3, draftReports: 2, vulnsLogged: 21 },
  'u-tl-1': { activeAssessments: 5, draftReports: 3, vulnsLogged: 38 },
  'u-tl-2': { activeAssessments: 4, draftReports: 2, vulnsLogged: 26 },
  'u-l3-1': { activeAssessments: 4, draftReports: 2, vulnsLogged: 42 },
  'u-l3-2': { activeAssessments: 3, draftReports: 1, vulnsLogged: 31 },
  'u-l2-1': { activeAssessments: 3, draftReports: 1, vulnsLogged: 24 },
  'u-l2-2': { activeAssessments: 2, draftReports: 1, vulnsLogged: 19 },
  'u-l1-1': { activeAssessments: 2, draftReports: 0, vulnsLogged: 11 },
  'u-l1-2': { activeAssessments: 0, draftReports: 0, vulnsLogged: 0 },
  'u-intern-1': { activeAssessments: 1, draftReports: 0, vulnsLogged: 4 },
};

export function getEmployeeKpis(userId: string): EmployeeKpis {
  return (
    employeeKpisByUserId[userId] ?? {
      activeAssessments: 0,
      draftReports: 0,
      vulnsLogged: 0,
    }
  );
}
