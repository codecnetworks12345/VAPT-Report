import type {
  EmployeeMetric,
  Role,
  SkillMatrixEntry,
  Skill,
  User,
} from '@cyberops/types';
import { mockUsers, usersById } from './users';
import { mockProjects } from './projects';
import { mockAssessments } from './assessments';
import { mockVulnerabilities } from './vulnerabilities';
import { mockStage2Rounds, mockRevalidationResults } from './stage2';

/** Roles that count as Codec internal headcount (everyone but the client portal user). */
export const INTERNAL_ROLES_FOR_EMPLOYEES: Role[] = [
  'business_head',
  'account_manager',
  'technical_head',
  'technical_lead',
  'l3',
  'l2',
  'l1',
  'intern',
  'finance',
  'qa',
];

/** Roles that carry billable auditor utilisation (TL down to intern, plus QA). */
export const AUDITOR_ROLES_FOR_LOAD: Role[] = [
  'technical_lead',
  'l3',
  'l2',
  'l1',
  'intern',
  'qa',
];

export type EmployeeTier = 'leadership' | 'auditors' | 'support' | 'client';

const TIER_BY_ROLE: Record<Role, EmployeeTier> = {
  business_head: 'leadership',
  technical_head: 'leadership',
  account_manager: 'support',
  finance: 'support',
  qa: 'support',
  technical_lead: 'auditors',
  l3: 'auditors',
  l2: 'auditors',
  l1: 'auditors',
  intern: 'auditors',
  client: 'client',
};

export function tierForRole(role: Role): EmployeeTier {
  return TIER_BY_ROLE[role];
}

export function isInternalEmployee(user: User): boolean {
  return INTERNAL_ROLES_FOR_EMPLOYEES.includes(user.role);
}

export function internalUsers(): User[] {
  return mockUsers.filter(isInternalEmployee);
}

export function auditorUsers(): User[] {
  return mockUsers.filter((u) => AUDITOR_ROLES_FOR_LOAD.includes(u.role));
}

export function leadershipUsers(): User[] {
  return mockUsers.filter((u) => tierForRole(u.role) === 'leadership');
}

export function clientUsers(): User[] {
  return mockUsers.filter((u) => u.role === 'client');
}

// ── Utilisation banding ────────────────────────────────────────────────────

export type UtilisationBand = 'idle' | 'under' | 'healthy' | 'over';

export function utilisationBand(util: number): UtilisationBand {
  if (util === 0) return 'idle';
  if (util < 60) return 'under';
  if (util <= 90) return 'healthy';
  return 'over';
}

export function utilisationCounts(): Record<UtilisationBand, number> {
  const counts: Record<UtilisationBand, number> = { idle: 0, under: 0, healthy: 0, over: 0 };
  for (const u of internalUsers()) {
    counts[utilisationBand(u.utilizationPercent)] += 1;
  }
  return counts;
}

export function averageUtilisation(): number {
  const audits = auditorUsers().filter((u) => u.status === 'active');
  if (audits.length === 0) return 0;
  const sum = audits.reduce((acc, u) => acc + u.utilizationPercent, 0);
  return Math.round(sum / audits.length);
}

// ── Current load (derived from mock-data graph) ─────────────────────────────

export interface EmployeeLoad {
  userId: string;
  activeAssessments: number; // not closed, where user is lead/QA/auditor
  activeProjects: number;
  vulnsLogged30d: number;
  vulnsClosed30d: number;
  stage2RoundsLed: number;
  retestsRecorded: number;
  qaReviewedAssessments: number;
}

function withinLast30Days(iso: string, today: Date): boolean {
  const dt = new Date(iso);
  const cutoff = today.getTime() - 30 * 24 * 60 * 60 * 1000;
  return dt.getTime() >= cutoff;
}

export function deriveCurrentLoad(userId: string, today: Date = new Date('2026-05-25')): EmployeeLoad {
  const activeAssessmentIds = new Set<string>();
  const activeProjectIds = new Set<string>();
  let qaReviewed = 0;

  for (const a of mockAssessments) {
    const isLead = a.leadAuditorId === userId;
    const isQa = a.qaReviewerId === userId;
    const isAuditor = a.auditorIds.includes(userId);
    if (a.status === 'closed') {
      if (isQa) qaReviewed += 1;
      continue;
    }
    if (isLead || isQa || isAuditor) {
      activeAssessmentIds.add(a.id);
      activeProjectIds.add(a.projectId);
    }
  }

  let vulnsLogged30d = 0;
  let vulnsClosed30d = 0;
  for (const v of mockVulnerabilities) {
    if (v.discoveredById === userId && withinLast30Days(v.discoveredAt, today)) {
      vulnsLogged30d += 1;
    }
    if (v.closedById === userId && v.closedAt && withinLast30Days(v.closedAt, today)) {
      vulnsClosed30d += 1;
    }
  }

  const stage2RoundsLed = mockStage2Rounds.filter((r) => r.leadAuditorId === userId).length;
  const retestsRecorded = mockRevalidationResults.filter((r) => r.retestedById === userId).length;

  return {
    userId,
    activeAssessments: activeAssessmentIds.size,
    activeProjects: activeProjectIds.size,
    vulnsLogged30d,
    vulnsClosed30d,
    stage2RoundsLed,
    retestsRecorded,
    qaReviewedAssessments: qaReviewed,
  };
}

/** Projects the user is currently allocated to (assignees / lead / AM / TL). */
export function currentProjectsForUser(userId: string): typeof mockProjects {
  return mockProjects.filter((p) => {
    if (p.status === 'closed') return false;
    if (p.accountManagerId === userId) return true;
    if (p.technicalLeadId === userId) return true;
    if (p.assigneeIds.includes(userId)) return true;
    return false;
  });
}

// ── Skill matrix ────────────────────────────────────────────────────────────

/**
 * Skill level by role-tier — each user's declared skills are assigned a level
 * by their role. Senior/TH/BH = expert (5), TL = senior (4), L3 = senior (4),
 * L2 = practitioner (3), L1 = beginner (2), intern = novice (1), QA = practitioner (3).
 */
const SKILL_LEVEL_BY_ROLE: Record<Role, 1 | 2 | 3 | 4 | 5> = {
  business_head: 5,
  technical_head: 5,
  technical_lead: 4,
  l3: 4,
  l2: 3,
  l1: 2,
  intern: 1,
  qa: 3,
  finance: 1,
  account_manager: 1,
  client: 1,
};

function projectsTouchedBySkill(userId: string, skill: Skill): number {
  // Map each project's scopeTypes to a skill — rough approximation good enough
  // for the matrix display.
  const SKILL_SCOPE_MAP: Partial<Record<Skill, string[]>> = {
    'Web App VAPT': ['Web Application'],
    'API VAPT': ['API'],
    'Mobile VAPT': ['Mobile Application'],
    'Network VAPT': ['Network'],
    'Cloud Security': ['Cloud'],
    'Red Team': ['Red Team'],
    'Active Directory': ['Active Directory'],
    Wireless: ['Wireless'],
    'SCADA/ICS/OT': ['SCADA/ICS/OT'],
    'SOC / Threat Hunting': ['SOC / Threat Hunting'],
    'Source Code Review': ['Source Code Review'],
    'Config Review': ['Config Review'],
  };
  const targets = SKILL_SCOPE_MAP[skill];
  if (!targets) return 0;
  let count = 0;
  for (const p of mockProjects) {
    if (p.accountManagerId !== userId && p.technicalLeadId !== userId && !p.assigneeIds.includes(userId)) {
      continue;
    }
    if (p.scopeTypes.some((t) => targets.includes(t))) count += 1;
  }
  return count;
}

export const mockSkillMatrix: SkillMatrixEntry[] = mockUsers.flatMap((u) =>
  u.skills.map((skill) => ({
    userId: u.id,
    skill,
    level: SKILL_LEVEL_BY_ROLE[u.role],
    projectsCount: projectsTouchedBySkill(u.id, skill),
  })),
);

export function skillsForUser(userId: string): SkillMatrixEntry[] {
  return mockSkillMatrix.filter((s) => s.userId === userId);
}

// ── Monthly employee metrics (3-month history) ──────────────────────────────

/**
 * Three months of synthetic but coherent monthly metrics for the auditing roles.
 * Numbers slope toward today's utilisation declared on each user. Past months
 * use plausible offsets so the historical sparkline tells a story.
 */
function metricsFor(userId: string, period: string, offset: number): EmployeeMetric | undefined {
  const u = usersById[userId];
  if (!u) return undefined;
  const util = Math.max(0, Math.min(100, u.utilizationPercent + offset));
  const base = SKILL_LEVEL_BY_ROLE[u.role];
  const projectsAllocated = Math.max(0, Math.round(util / 20));
  const projectsCompleted = Math.max(0, Math.round(projectsAllocated * (base / 6)));
  const vulnTotal = Math.max(0, Math.round((util / 10) * (base / 2)));
  return {
    userId,
    period,
    projectsAllocated,
    projectsCompleted,
    timelineAdherencePercent: Math.max(60, Math.min(100, 70 + base * 5 + offset / 2)),
    slaCompliancePercent: Math.max(60, Math.min(100, 75 + base * 4 + offset / 2)),
    averageClosureDays: Math.max(2, 10 - base),
    vulnerabilitiesCritical: Math.round(vulnTotal * 0.08),
    vulnerabilitiesHigh: Math.round(vulnTotal * 0.22),
    vulnerabilitiesMedium: Math.round(vulnTotal * 0.32),
    vulnerabilitiesLow: Math.round(vulnTotal * 0.28),
    vulnerabilitiesInfo: Math.round(vulnTotal * 0.1),
    reopenRatio: Math.max(0, Math.min(0.3, 0.1 - base * 0.015)),
    qaRejectionRate: Math.max(0, Math.min(0.4, 0.18 - base * 0.025)),
    billableUtilizationPercent: util,
    scoreOutOfHundred: Math.max(50, Math.min(98, 60 + base * 7 + util / 10 + offset / 4)),
  };
}

const METRIC_USERS = AUDITOR_ROLES_FOR_LOAD;
const METRIC_PERIODS = ['2026-03', '2026-04', '2026-05'] as const;
const METRIC_OFFSETS: Record<(typeof METRIC_PERIODS)[number], number> = {
  '2026-03': -12,
  '2026-04': -6,
  '2026-05': 0,
};

export const mockEmployeeMetrics: EmployeeMetric[] = mockUsers
  .filter((u) => METRIC_USERS.includes(u.role))
  .flatMap((u) =>
    METRIC_PERIODS.map((p) => metricsFor(u.id, p, METRIC_OFFSETS[p])).filter(
      (m): m is EmployeeMetric => Boolean(m),
    ),
  );

export function metricsByUserId(userId: string): EmployeeMetric[] {
  return mockEmployeeMetrics
    .filter((m) => m.userId === userId)
    .sort((a, b) => a.period.localeCompare(b.period));
}

export function currentMetricsForUser(userId: string): EmployeeMetric | undefined {
  const list = metricsByUserId(userId);
  return list.length > 0 ? list[list.length - 1] : undefined;
}

// ── Top performers ──────────────────────────────────────────────────────────

export function topPerformers(limit = 5): Array<User & { score: number }> {
  return auditorUsers()
    .filter((u) => u.status === 'active')
    .map((u) => {
      const m = currentMetricsForUser(u.id);
      return { ...u, score: m?.scoreOutOfHundred ?? 0 };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}

export function topLoadedAuditors(limit = 5): User[] {
  return auditorUsers()
    .filter((u) => u.status === 'active')
    .sort((a, b) => b.utilizationPercent - a.utilizationPercent)
    .slice(0, limit);
}

export function overUtilisedAuditors(): User[] {
  return auditorUsers().filter((u) => utilisationBand(u.utilizationPercent) === 'over');
}

// ── Misc ────────────────────────────────────────────────────────────────────

export function tenureDays(user: User, today: Date = new Date('2026-05-25')): number {
  const joined = new Date(user.joinedAt).getTime();
  return Math.round((today.getTime() - joined) / (1000 * 60 * 60 * 24));
}

export function tenureLabel(user: User, today: Date = new Date('2026-05-25')): string {
  const days = tenureDays(user, today);
  if (days < 60) return `${days}d`;
  const months = Math.round(days / 30);
  if (months < 24) return `${months} mo`;
  const years = (days / 365).toFixed(1);
  return `${years} yr`;
}
