/**
 * RBAC role definitions matching CyberOps spec.
 * Order roughly reflects seniority — used for "minimum role" gates.
 */
export const ROLES = [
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
  'client',
] as const;

export type Role = (typeof ROLES)[number];

export const ROLE_LABELS: Record<Role, string> = {
  business_head: 'Business Head',
  account_manager: 'Account Manager',
  technical_head: 'Technical Head',
  technical_lead: 'Technical Lead',
  l3: 'L3 Auditor',
  l2: 'L2 Auditor',
  l1: 'L1 Auditor',
  intern: 'Intern',
  finance: 'Finance',
  qa: 'QA',
  client: 'Client',
};

export const ROLE_DESCRIPTIONS: Record<Role, string> = {
  business_head: 'Owns revenue, executive view, and final approvals.',
  account_manager: 'Owns client relationship and sales handoff.',
  technical_head: 'Oversees the audit org, signs off on critical findings.',
  technical_lead: 'Allocates assessments, runs QA on draft reports.',
  l3: 'Senior auditor — leads complex engagements.',
  l2: 'Mid-level auditor — runs Stage 1 / Stage 2 testing.',
  l1: 'Junior auditor — supports senior auditors.',
  intern: 'Read-mostly access, supervised contributions only.',
  finance: 'Invoices, POs, payments, AMC tracking.',
  qa: 'Independent QA review of draft reports.',
  client: 'Restricted portal — own org only.',
};

/**
 * "Internal" roles see the whole platform; the client role is sandboxed.
 */
export const INTERNAL_ROLES: readonly Role[] = ROLES.filter((r) => r !== 'client');

/**
 * Auditor roles for skill matrix / allocation engine.
 */
export const AUDITOR_ROLES: readonly Role[] = ['technical_lead', 'l3', 'l2', 'l1', 'intern'];

/**
 * Senior roles (used as "at least this role" gates).
 */
export const SENIOR_ROLES: readonly Role[] = [
  'business_head',
  'technical_head',
  'technical_lead',
  'account_manager',
];
