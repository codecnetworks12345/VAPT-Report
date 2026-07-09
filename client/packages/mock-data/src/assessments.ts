import type { Assessment, AssessmentStatus, Project } from '@cyberops/types';
import { mockProjects } from './projects';

/**
 * Assessment lifecycle ordering — used by the list page status filter and
 * for sorting. `not_started` first, `closed` last. Out-of-order statuses
 * (none currently) would slot before `closed`.
 */
export const ASSESSMENT_STATUS_ORDER: AssessmentStatus[] = [
  'not_started',
  'in_progress',
  'under_review',
  'qa_review',
  'sent_to_client',
  'awaiting_patch',
  'closed',
];

/**
 * One Assessment record per (project, stage, iteration) tuple. Stage 1 is
 * always iteration 1; Stage 2 may have multiple iterations when revalidation
 * doesn't close everything on the first pass.
 *
 * Status alignment is intentional — an assessment's status should match the
 * parent Project's lifecycle:
 *   project stage1_in_progress  → assessment.stage=stage1, status=in_progress
 *   project stage1_under_review → assessment.stage=stage1, status=under_review
 *   project stage1_qa           → assessment.stage=stage1, status=qa_review
 *   project stage1_sent         → assessment.stage=stage1, status=sent_to_client
 *   project awaiting_patch      → assessment.stage=stage1, status=awaiting_patch
 *   project stage2_pending      → stage1 closed + stage2 not_started
 *   project stage2_in_progress  → stage1 closed + stage2 in_progress
 *   project closed              → stage1 closed (+ optional stage2 closed)
 *   project on_hold             → most recent assessment frozen at hold-time status
 */
export const mockAssessments: Assessment[] = [
  // p-001 Internet Banking Stack VAPT (stage1_in_progress)
  {
    id: 'a-001-s1-1',
    projectId: 'p-001',
    stage: 'stage1',
    iteration: 1,
    status: 'in_progress',
    startDate: '2026-05-08',
    endDate: '2026-05-29',
    leadAuditorId: 'u-tl-1',
    auditorIds: ['u-l3-1', 'u-l2-1'],
    testingDays: 15,
    vulnerabilitiesIdentified: 5,
    checklist: [
      {
        id: 'c-001-1',
        category: 'OWASP Top 10',
        label: 'A01 Broken Access Control',
        ref: 'OWASP-A01',
        status: 'in_progress',
        evidenceCount: 4,
      },
      {
        id: 'c-001-2',
        category: 'OWASP Top 10',
        label: 'A03 Injection',
        ref: 'OWASP-A03',
        status: 'pass',
        evidenceCount: 6,
      },
      {
        id: 'c-001-3',
        category: 'OWASP API Top 10',
        label: 'API1 BOLA',
        ref: 'OWASP-API1',
        status: 'fail',
        notes: 'Account number IDOR on /accounts/{id}/transactions.',
        evidenceCount: 3,
      },
      {
        id: 'c-001-4',
        category: 'OWASP API Top 10',
        label: 'API3 Broken Property-level Auth',
        ref: 'OWASP-API3',
        status: 'in_progress',
        evidenceCount: 2,
      },
    ],
    notes: 'Mid-engagement; API surface partly exercised.',
  },

  // p-003 HMS Web Application VAPT (stage1_qa)
  {
    id: 'a-003-s1-1',
    projectId: 'p-003',
    stage: 'stage1',
    iteration: 1,
    status: 'qa_review',
    startDate: '2026-05-12',
    endDate: '2026-05-26',
    leadAuditorId: 'u-tl-1',
    auditorIds: ['u-l2-1', 'u-l1-1'],
    qaReviewerId: 'u-qa',
    testingDays: 12,
    vulnerabilitiesIdentified: 4,
    checklist: [
      {
        id: 'c-003-1',
        category: 'OWASP Top 10',
        label: 'A01 Broken Access Control',
        ref: 'OWASP-A01',
        status: 'fail',
        notes: 'OPD nurse can view IPD discharge summaries.',
        evidenceCount: 5,
      },
      {
        id: 'c-003-2',
        category: 'OWASP Top 10',
        label: 'A02 Cryptographic Failures',
        ref: 'OWASP-A02',
        status: 'fail',
        notes: 'Patient PII written to debug logs.',
        evidenceCount: 4,
      },
      {
        id: 'c-003-3',
        category: 'OWASP Top 10',
        label: 'A07 Identification & Authentication',
        ref: 'OWASP-A07',
        status: 'pass',
        evidenceCount: 7,
      },
      {
        id: 'c-003-4',
        category: 'ISO 27001',
        label: 'A.9 Access Control',
        ref: 'ISO-A.9',
        status: 'pass',
        evidenceCount: 6,
      },
    ],
  },

  // p-004 Tri-Service Red Team Engagement (stage1_in_progress, overdue)
  {
    id: 'a-004-s1-1',
    projectId: 'p-004',
    stage: 'stage1',
    iteration: 1,
    status: 'in_progress',
    startDate: '2026-04-01',
    endDate: '2026-05-16',
    leadAuditorId: 'u-tl-2',
    auditorIds: ['u-l3-2', 'u-l3-1'],
    testingDays: 30,
    vulnerabilitiesIdentified: 4,
    checklist: [
      {
        id: 'c-004-1',
        category: 'MITRE ATT&CK',
        label: 'T1078 Valid Accounts',
        ref: 'T1078',
        status: 'fail',
        notes: 'Domain admin reuse across 3 tier-0 boxes.',
        evidenceCount: 6,
      },
      {
        id: 'c-004-2',
        category: 'MITRE ATT&CK',
        label: 'T1003 OS Credential Dumping',
        ref: 'T1003',
        status: 'fail',
        evidenceCount: 4,
      },
      {
        id: 'c-004-3',
        category: 'MITRE ATT&CK',
        label: 'T1059 Command Interpreter',
        ref: 'T1059',
        status: 'in_progress',
        evidenceCount: 3,
      },
      {
        id: 'c-004-4',
        category: 'Active Directory',
        label: 'Kerberoasting',
        status: 'pass',
        evidenceCount: 2,
      },
    ],
    notes: 'Onsite; report deadline at risk — schedule slipped due to physical-access delays.',
  },

  // p-005 Cloud Workload Config Audit (stage1_under_review)
  {
    id: 'a-005-s1-1',
    projectId: 'p-005',
    stage: 'stage1',
    iteration: 1,
    status: 'under_review',
    startDate: '2026-05-15',
    endDate: '2026-05-29',
    leadAuditorId: 'u-tl-2',
    auditorIds: ['u-l3-2'],
    testingDays: 10,
    vulnerabilitiesIdentified: 3,
    checklist: [
      {
        id: 'c-005-1',
        category: 'CIS AWS Foundations',
        label: '1.x IAM hardening',
        ref: 'CIS-1',
        status: 'fail',
        notes: '4 production IAM users with console access and no MFA.',
        evidenceCount: 4,
      },
      {
        id: 'c-005-2',
        category: 'CIS AWS Foundations',
        label: '2.x S3 logging + encryption',
        ref: 'CIS-2',
        status: 'fail',
        evidenceCount: 3,
      },
      {
        id: 'c-005-3',
        category: 'CIS AWS Foundations',
        label: '3.x VPC controls',
        ref: 'CIS-3',
        status: 'pass',
        evidenceCount: 5,
      },
      {
        id: 'c-005-4',
        category: 'CIS AWS Foundations',
        label: '4.x KMS rotation',
        ref: 'CIS-4',
        status: 'pass',
        evidenceCount: 2,
      },
    ],
  },

  // p-006 Annual Portal VAPT (on_hold — paused mid-Stage 1)
  {
    id: 'a-006-s1-1',
    projectId: 'p-006',
    stage: 'stage1',
    iteration: 1,
    status: 'in_progress',
    startDate: '2026-02-10',
    endDate: '2026-03-03',
    leadAuditorId: 'u-tl-1',
    auditorIds: ['u-l2-2'],
    testingDays: 14,
    vulnerabilitiesIdentified: 1,
    checklist: [
      {
        id: 'c-006-1',
        category: 'OWASP Top 10',
        label: 'A01 Broken Access Control',
        ref: 'OWASP-A01',
        status: 'pass',
        evidenceCount: 3,
      },
      {
        id: 'c-006-2',
        category: 'OWASP Top 10',
        label: 'A03 Injection',
        ref: 'OWASP-A03',
        status: 'fail',
        notes: 'Search field reflected XSS on shipper lookup.',
        evidenceCount: 2,
      },
      {
        id: 'c-006-3',
        category: 'OWASP Top 10',
        label: 'A05 Security Misconfiguration',
        ref: 'OWASP-A05',
        status: 'in_progress',
        evidenceCount: 1,
      },
      {
        id: 'c-006-4',
        category: 'OWASP Top 10',
        label: 'A07 Identification & Authentication',
        ref: 'OWASP-A07',
        status: 'pending',
        evidenceCount: 0,
      },
    ],
    notes: 'Frozen on 2026-04-15 after AMC lapse. Findings unreleased pending renewal.',
  },

  // p-007 CERT-In Quarterly Compliance Audit (awaiting_patch)
  {
    id: 'a-007-s1-1',
    projectId: 'p-007',
    stage: 'stage1',
    iteration: 1,
    status: 'awaiting_patch',
    startDate: '2026-04-10',
    endDate: '2026-05-10',
    leadAuditorId: 'u-tl-1',
    auditorIds: ['u-l3-1', 'u-l2-1'],
    qaReviewerId: 'u-qa',
    testingDays: 18,
    vulnerabilitiesIdentified: 6,
    checklist: [
      {
        id: 'c-007-1',
        category: 'CERT-In Directions',
        label: 'Log retention (180-day)',
        ref: 'CERT-IN-2022.2',
        status: 'fail',
        notes: 'Application logs purged at 30 days; CERT-In mandates 180.',
        evidenceCount: 5,
      },
      {
        id: 'c-007-2',
        category: 'CERT-In Directions',
        label: 'Time sync to NPL',
        ref: 'CERT-IN-2022.3',
        status: 'pass',
        evidenceCount: 2,
      },
      {
        id: 'c-007-3',
        category: 'OWASP Top 10',
        label: 'A02 Cryptographic Failures',
        ref: 'OWASP-A02',
        status: 'fail',
        evidenceCount: 6,
      },
      {
        id: 'c-007-4',
        category: 'OWASP Top 10',
        label: 'A05 Security Misconfiguration',
        ref: 'OWASP-A05',
        status: 'fail',
        evidenceCount: 4,
      },
    ],
    sentToClientAt: '2026-05-09T17:30:00+05:30',
    acknowledgedByClientAt: '2026-05-12T10:15:00+05:30',
  },

  // p-008 Consumer Portal VAPT — Stage 1 closed
  {
    id: 'a-008-s1-1',
    projectId: 'p-008',
    stage: 'stage1',
    iteration: 1,
    status: 'closed',
    startDate: '2026-03-15',
    endDate: '2026-04-12',
    leadAuditorId: 'u-tl-1',
    auditorIds: ['u-l3-1'],
    qaReviewerId: 'u-qa',
    testingDays: 14,
    vulnerabilitiesIdentified: 3,
    checklist: [
      {
        id: 'c-008s1-1',
        category: 'OWASP Top 10',
        label: 'A01 Broken Access Control',
        ref: 'OWASP-A01',
        status: 'fail',
        evidenceCount: 5,
      },
      {
        id: 'c-008s1-2',
        category: 'OWASP Top 10',
        label: 'A03 Injection',
        ref: 'OWASP-A03',
        status: 'fail',
        evidenceCount: 4,
      },
      {
        id: 'c-008s1-3',
        category: 'OWASP API Top 10',
        label: 'API1 BOLA',
        ref: 'OWASP-API1',
        status: 'fail',
        evidenceCount: 4,
      },
      {
        id: 'c-008s1-4',
        category: 'CERT-In Directions',
        label: 'Incident response timeline (6h)',
        ref: 'CERT-IN-2022.4',
        status: 'pass',
        evidenceCount: 3,
      },
    ],
    sentToClientAt: '2026-04-13T16:00:00+05:30',
    acknowledgedByClientAt: '2026-04-15T11:00:00+05:30',
  },
  // p-008 Consumer Portal VAPT — Stage 2 in_progress (project status)
  {
    id: 'a-008-s2-1',
    projectId: 'p-008',
    stage: 'stage2',
    iteration: 1,
    status: 'in_progress',
    startDate: '2026-05-05',
    endDate: '2026-05-14',
    leadAuditorId: 'u-tl-1',
    auditorIds: ['u-l3-1'],
    testingDays: 5,
    vulnerabilitiesIdentified: 2,
    checklist: [
      {
        id: 'c-008s2-1',
        category: 'Revalidation',
        label: 'Re-test all 23 Stage-1 findings',
        status: 'in_progress',
        evidenceCount: 12,
      },
      {
        id: 'c-008s2-2',
        category: 'Revalidation',
        label: 'Regression test on auth surface',
        status: 'in_progress',
        evidenceCount: 3,
      },
      {
        id: 'c-008s2-3',
        category: 'Revalidation',
        label: 'Spot-check new code since patch',
        status: 'pending',
        evidenceCount: 0,
      },
    ],
    notes: '4 of 23 issues re-opened; rest confirmed remediated so far.',
  },

  // p-009 SOC Threat Hunt Engagement (stage1_sent)
  {
    id: 'a-009-s1-1',
    projectId: 'p-009',
    stage: 'stage1',
    iteration: 1,
    status: 'sent_to_client',
    startDate: '2026-05-12',
    endDate: '2026-05-22',
    leadAuditorId: 'u-tl-2',
    auditorIds: ['u-l3-2', 'u-l2-2'],
    qaReviewerId: 'u-qa',
    testingDays: 15,
    vulnerabilitiesIdentified: 3,
    checklist: [
      {
        id: 'c-009-1',
        category: 'MITRE ATT&CK',
        label: 'T1078 Valid Accounts (dwell-time hunt)',
        ref: 'T1078',
        status: 'fail',
        notes: 'Two stale admin accounts active >120d with no auth events.',
        evidenceCount: 3,
      },
      {
        id: 'c-009-2',
        category: 'MITRE ATT&CK',
        label: 'T1021 Remote Services',
        ref: 'T1021',
        status: 'pass',
        evidenceCount: 4,
      },
      {
        id: 'c-009-3',
        category: 'MITRE ATT&CK',
        label: 'T1486 Data Encrypted for Impact',
        ref: 'T1486',
        status: 'pass',
        evidenceCount: 2,
      },
      {
        id: 'c-009-4',
        category: 'SOC Detection',
        label: 'Alert coverage on critical TTPs',
        status: 'fail',
        notes: 'No detection for LSASS dumping or scheduled-task persistence.',
        evidenceCount: 3,
      },
    ],
    sentToClientAt: '2026-05-22T17:45:00+05:30',
  },

  // p-010 Satellite Telemetry Source Code Review (stage1_in_progress)
  {
    id: 'a-010-s1-1',
    projectId: 'p-010',
    stage: 'stage1',
    iteration: 1,
    status: 'in_progress',
    startDate: '2026-04-28',
    endDate: '2026-05-28',
    leadAuditorId: 'u-tl-1',
    auditorIds: ['u-l3-1', 'u-l2-1'],
    testingDays: 20,
    vulnerabilitiesIdentified: 1,
    checklist: [
      {
        id: 'c-010-1',
        category: 'Source Review',
        label: 'SAST critical findings triaged',
        status: 'in_progress',
        evidenceCount: 8,
      },
      {
        id: 'c-010-2',
        category: 'Source Review',
        label: 'Hardcoded credentials scan',
        status: 'pass',
        evidenceCount: 2,
      },
      {
        id: 'c-010-3',
        category: 'Source Review',
        label: 'Dependency CVEs (Go modules + Python)',
        status: 'fail',
        notes: '1 critical CVE in protobuf runtime + 3 high in stdlib backports.',
        evidenceCount: 4,
      },
      {
        id: 'c-010-4',
        category: 'Source Review',
        label: 'Manual review of uplink command path',
        status: 'pending',
        evidenceCount: 0,
      },
    ],
  },

  // p-013 AMC Quarterly VAPT Q1 (closed)
  {
    id: 'a-013-s1-1',
    projectId: 'p-013',
    stage: 'stage1',
    iteration: 1,
    status: 'closed',
    startDate: '2026-01-10',
    endDate: '2026-01-24',
    leadAuditorId: 'u-tl-1',
    auditorIds: ['u-l3-1', 'u-l2-1'],
    qaReviewerId: 'u-qa',
    testingDays: 12,
    vulnerabilitiesIdentified: 2,
    checklist: [
      {
        id: 'c-013s1-1',
        category: 'OWASP Top 10',
        label: 'A01 Broken Access Control',
        ref: 'OWASP-A01',
        status: 'fail',
        evidenceCount: 3,
      },
      {
        id: 'c-013s1-2',
        category: 'OWASP Top 10',
        label: 'A03 Injection',
        ref: 'OWASP-A03',
        status: 'pass',
        evidenceCount: 4,
      },
      {
        id: 'c-013s1-3',
        category: 'OWASP API Top 10',
        label: 'API2 Broken Authentication',
        ref: 'OWASP-API2',
        status: 'fail',
        evidenceCount: 2,
      },
      {
        id: 'c-013s1-4',
        category: 'ISO 27001',
        label: 'A.12 Operations Security',
        ref: 'ISO-A.12',
        status: 'pass',
        evidenceCount: 5,
      },
    ],
    sentToClientAt: '2026-01-26T10:00:00+05:30',
    acknowledgedByClientAt: '2026-01-27T09:30:00+05:30',
  },
  {
    id: 'a-013-s2-1',
    projectId: 'p-013',
    stage: 'stage2',
    iteration: 1,
    status: 'closed',
    startDate: '2026-02-05',
    endDate: '2026-02-11',
    leadAuditorId: 'u-tl-1',
    auditorIds: ['u-l2-1'],
    qaReviewerId: 'u-qa',
    testingDays: 4,
    vulnerabilitiesIdentified: 0,
    checklist: [
      {
        id: 'c-013s2-1',
        category: 'Revalidation',
        label: 'Re-test all 12 Stage-1 findings',
        status: 'pass',
        evidenceCount: 12,
      },
      {
        id: 'c-013s2-2',
        category: 'Revalidation',
        label: 'Regression test on patched modules',
        status: 'pass',
        evidenceCount: 4,
      },
    ],
    sentToClientAt: '2026-02-11T15:00:00+05:30',
    acknowledgedByClientAt: '2026-02-12T08:30:00+05:30',
    notes: 'All 12 issues confirmed remediated; closure certificate issued.',
  },

  // p-014 Mobile Banking VAPT (stage2_pending) — Stage 1 closed, Stage 2 not_started
  {
    id: 'a-014-s1-1',
    projectId: 'p-014',
    stage: 'stage1',
    iteration: 1,
    status: 'closed',
    startDate: '2026-04-22',
    endDate: '2026-05-12',
    leadAuditorId: 'u-tl-1',
    auditorIds: ['u-l2-2', 'u-l1-1'],
    qaReviewerId: 'u-qa',
    testingDays: 14,
    vulnerabilitiesIdentified: 4,
    checklist: [
      {
        id: 'c-014s1-1',
        category: 'OWASP MASVS',
        label: 'M2 Insecure Data Storage',
        ref: 'MASVS-M2',
        status: 'fail',
        notes: 'Auth token cached in plaintext on Android internal storage.',
        evidenceCount: 4,
      },
      {
        id: 'c-014s1-2',
        category: 'OWASP MASVS',
        label: 'M4 Insecure Authentication',
        ref: 'MASVS-M4',
        status: 'fail',
        evidenceCount: 3,
      },
      {
        id: 'c-014s1-3',
        category: 'OWASP MASVS',
        label: 'M5 Insufficient Cryptography',
        ref: 'MASVS-M5',
        status: 'pass',
        evidenceCount: 5,
      },
      {
        id: 'c-014s1-4',
        category: 'OWASP MASVS',
        label: 'M9 Reverse Engineering',
        ref: 'MASVS-M9',
        status: 'fail',
        evidenceCount: 2,
      },
    ],
    sentToClientAt: '2026-05-12T18:00:00+05:30',
    acknowledgedByClientAt: '2026-05-13T10:00:00+05:30',
  },
  {
    id: 'a-014-s2-1',
    projectId: 'p-014',
    stage: 'stage2',
    iteration: 1,
    status: 'not_started',
    startDate: '2026-05-26',
    leadAuditorId: 'u-tl-1',
    auditorIds: ['u-l2-2'],
    testingDays: 4,
    vulnerabilitiesIdentified: 0,
    checklist: [
      {
        id: 'c-014s2-1',
        category: 'Revalidation',
        label: 'Re-test all 19 Stage-1 findings',
        status: 'pending',
        evidenceCount: 0,
      },
      {
        id: 'c-014s2-2',
        category: 'Revalidation',
        label: 'Regression test on auth + storage paths',
        status: 'pending',
        evidenceCount: 0,
      },
    ],
    notes: 'Waiting on client patch window — earliest start 2026-05-26.',
  },

  // p-016 Patient App Mobile VAPT (stage1_qa)
  {
    id: 'a-016-s1-1',
    projectId: 'p-016',
    stage: 'stage1',
    iteration: 1,
    status: 'qa_review',
    startDate: '2026-05-09',
    endDate: '2026-05-29',
    leadAuditorId: 'u-tl-1',
    auditorIds: ['u-l2-2'],
    qaReviewerId: 'u-qa',
    testingDays: 12,
    vulnerabilitiesIdentified: 3,
    checklist: [
      {
        id: 'c-016-1',
        category: 'OWASP MASVS',
        label: 'M1 Platform Usage',
        ref: 'MASVS-M1',
        status: 'pass',
        evidenceCount: 3,
      },
      {
        id: 'c-016-2',
        category: 'OWASP MASVS',
        label: 'M2 Insecure Data Storage',
        ref: 'MASVS-M2',
        status: 'fail',
        evidenceCount: 4,
      },
      {
        id: 'c-016-3',
        category: 'OWASP MASVS',
        label: 'M4 Insecure Authentication',
        ref: 'MASVS-M4',
        status: 'fail',
        evidenceCount: 3,
      },
      {
        id: 'c-016-4',
        category: 'OWASP MASVS',
        label: 'M7 Client Code Quality',
        ref: 'MASVS-M7',
        status: 'pass',
        evidenceCount: 2,
      },
    ],
  },

  // p-017 Annual ISO 27001 Audit (closed)
  {
    id: 'a-017-s1-1',
    projectId: 'p-017',
    stage: 'stage1',
    iteration: 1,
    status: 'closed',
    startDate: '2025-11-01',
    endDate: '2025-12-28',
    leadAuditorId: 'u-tl-2',
    auditorIds: ['u-l3-2', 'u-l3-1'],
    qaReviewerId: 'u-qa',
    testingDays: 35,
    vulnerabilitiesIdentified: 1,
    checklist: [
      {
        id: 'c-017-1',
        category: 'ISO 27001',
        label: 'A.5 Information Security Policies',
        ref: 'ISO-A.5',
        status: 'pass',
        evidenceCount: 4,
      },
      {
        id: 'c-017-2',
        category: 'ISO 27001',
        label: 'A.9 Access Control',
        ref: 'ISO-A.9',
        status: 'pass',
        evidenceCount: 6,
      },
      {
        id: 'c-017-3',
        category: 'ISO 27001',
        label: 'A.12 Operations Security',
        ref: 'ISO-A.12',
        status: 'fail',
        notes: 'Backup restore drill not performed in last 12 months (minor NC).',
        evidenceCount: 2,
      },
      {
        id: 'c-017-4',
        category: 'ISO 27001',
        label: 'A.16 Incident Management',
        ref: 'ISO-A.16',
        status: 'pass',
        evidenceCount: 3,
      },
    ],
    sentToClientAt: '2025-12-28T16:00:00+05:30',
    acknowledgedByClientAt: '2025-12-29T11:00:00+05:30',
  },

  // p-018 Campus Wireless Penetration Test (stage1_in_progress, overdue)
  {
    id: 'a-018-s1-1',
    projectId: 'p-018',
    stage: 'stage1',
    iteration: 1,
    status: 'in_progress',
    startDate: '2026-05-05',
    endDate: '2026-05-19',
    leadAuditorId: 'u-tl-2',
    auditorIds: ['u-l2-2'],
    testingDays: 8,
    vulnerabilitiesIdentified: 2,
    checklist: [
      {
        id: 'c-018-1',
        category: 'Wireless',
        label: 'WPA3-Enterprise auth integrity',
        status: 'pass',
        evidenceCount: 2,
      },
      {
        id: 'c-018-2',
        category: 'Wireless',
        label: 'Rogue AP sweep',
        status: 'fail',
        notes: '2 unmanaged APs found broadcasting on campus SSID.',
        evidenceCount: 3,
      },
      {
        id: 'c-018-3',
        category: 'Wireless',
        label: 'Guest network isolation',
        status: 'fail',
        evidenceCount: 2,
      },
      {
        id: 'c-018-4',
        category: 'Wireless',
        label: 'Radius logging + monitoring',
        status: 'in_progress',
        evidenceCount: 1,
      },
    ],
  },

  // p-019 Distribution Network Config Review (stage1_in_progress)
  {
    id: 'a-019-s1-1',
    projectId: 'p-019',
    stage: 'stage1',
    iteration: 1,
    status: 'in_progress',
    startDate: '2026-05-10',
    endDate: '2026-05-31',
    leadAuditorId: 'u-tl-2',
    auditorIds: ['u-l1-1'],
    testingDays: 10,
    vulnerabilitiesIdentified: 3,
    checklist: [
      {
        id: 'c-019-1',
        category: 'CIS Benchmarks',
        label: 'Cisco IOS hardening baseline',
        status: 'in_progress',
        evidenceCount: 6,
      },
      {
        id: 'c-019-2',
        category: 'CIS Benchmarks',
        label: 'Firewall ruleset review',
        status: 'pass',
        evidenceCount: 4,
      },
      {
        id: 'c-019-3',
        category: 'CIS Benchmarks',
        label: 'SNMPv3 enforcement',
        status: 'fail',
        notes: 'SNMPv2 with default community on 14 distribution switches.',
        evidenceCount: 3,
      },
      {
        id: 'c-019-4',
        category: 'CIS Benchmarks',
        label: 'Management VLAN segmentation',
        status: 'pending',
        evidenceCount: 0,
      },
    ],
  },

  // p-021 Ground Station VAPT (closed)
  {
    id: 'a-021-s1-1',
    projectId: 'p-021',
    stage: 'stage1',
    iteration: 1,
    status: 'closed',
    startDate: '2026-02-15',
    endDate: '2026-03-08',
    leadAuditorId: 'u-tl-1',
    auditorIds: ['u-l3-1', 'u-l2-1'],
    qaReviewerId: 'u-qa',
    testingDays: 16,
    vulnerabilitiesIdentified: 2,
    checklist: [
      {
        id: 'c-021s1-1',
        category: 'OWASP Top 10',
        label: 'A01 Broken Access Control',
        ref: 'OWASP-A01',
        status: 'fail',
        evidenceCount: 4,
      },
      {
        id: 'c-021s1-2',
        category: 'OWASP API Top 10',
        label: 'API1 BOLA',
        ref: 'OWASP-API1',
        status: 'fail',
        evidenceCount: 3,
      },
      {
        id: 'c-021s1-3',
        category: 'OWASP API Top 10',
        label: 'API4 Unrestricted Resource Consumption',
        ref: 'OWASP-API4',
        status: 'pass',
        evidenceCount: 2,
      },
      {
        id: 'c-021s1-4',
        category: 'Network',
        label: 'Uplink command channel isolation',
        status: 'pass',
        evidenceCount: 5,
      },
    ],
    sentToClientAt: '2026-03-08T17:00:00+05:30',
    acknowledgedByClientAt: '2026-03-09T10:30:00+05:30',
  },
  {
    id: 'a-021-s2-1',
    projectId: 'p-021',
    stage: 'stage2',
    iteration: 1,
    status: 'closed',
    startDate: '2026-03-12',
    endDate: '2026-03-15',
    leadAuditorId: 'u-tl-1',
    auditorIds: ['u-l3-1'],
    qaReviewerId: 'u-qa',
    testingDays: 3,
    vulnerabilitiesIdentified: 1,
    checklist: [
      {
        id: 'c-021s2-1',
        category: 'Revalidation',
        label: 'Re-test all 13 Stage-1 findings',
        status: 'pass',
        evidenceCount: 13,
      },
      {
        id: 'c-021s2-2',
        category: 'Revalidation',
        label: 'Regression test on auth path',
        status: 'fail',
        notes: '1 new session-fixation issue introduced during patch.',
        evidenceCount: 2,
      },
    ],
    sentToClientAt: '2026-03-15T15:30:00+05:30',
    acknowledgedByClientAt: '2026-03-16T09:00:00+05:30',
  },

  // p-022 Port-side WMS Bug Hunt (on_hold — paused mid-Stage 1)
  {
    id: 'a-022-s1-1',
    projectId: 'p-022',
    stage: 'stage1',
    iteration: 1,
    status: 'in_progress',
    startDate: '2026-03-01',
    endDate: '2026-03-22',
    leadAuditorId: 'u-tl-1',
    auditorIds: ['u-l1-1'],
    testingDays: 10,
    vulnerabilitiesIdentified: 1,
    checklist: [
      {
        id: 'c-022-1',
        category: 'OWASP Top 10',
        label: 'A01 Broken Access Control',
        ref: 'OWASP-A01',
        status: 'fail',
        evidenceCount: 2,
      },
      {
        id: 'c-022-2',
        category: 'OWASP Top 10',
        label: 'A03 Injection',
        ref: 'OWASP-A03',
        status: 'in_progress',
        evidenceCount: 1,
      },
      {
        id: 'c-022-3',
        category: 'OWASP Top 10',
        label: 'A05 Security Misconfiguration',
        ref: 'OWASP-A05',
        status: 'pending',
        evidenceCount: 0,
      },
      {
        id: 'c-022-4',
        category: 'OWASP Top 10',
        label: 'A07 Identification & Authentication',
        ref: 'OWASP-A07',
        status: 'pending',
        evidenceCount: 0,
      },
    ],
    notes: 'Frozen on 2026-04-15 along with AMC pause.',
  },

  // p-023 AMC Quarterly VAPT Q2 (awaiting_patch, just overdue)
  {
    id: 'a-023-s1-1',
    projectId: 'p-023',
    stage: 'stage1',
    iteration: 1,
    status: 'awaiting_patch',
    startDate: '2026-04-25',
    endDate: '2026-05-16',
    leadAuditorId: 'u-tl-1',
    auditorIds: ['u-l2-1', 'u-l1-1'],
    qaReviewerId: 'u-qa',
    testingDays: 12,
    vulnerabilitiesIdentified: 5,
    checklist: [
      {
        id: 'c-023-1',
        category: 'OWASP Top 10',
        label: 'A01 Broken Access Control',
        ref: 'OWASP-A01',
        status: 'fail',
        evidenceCount: 4,
      },
      {
        id: 'c-023-2',
        category: 'OWASP Top 10',
        label: 'A02 Cryptographic Failures',
        ref: 'OWASP-A02',
        status: 'fail',
        evidenceCount: 3,
      },
      {
        id: 'c-023-3',
        category: 'OWASP Top 10',
        label: 'A05 Security Misconfiguration',
        ref: 'OWASP-A05',
        status: 'pass',
        evidenceCount: 3,
      },
      {
        id: 'c-023-4',
        category: 'OWASP API Top 10',
        label: 'API2 Broken Authentication',
        ref: 'OWASP-API2',
        status: 'fail',
        evidenceCount: 4,
      },
    ],
    sentToClientAt: '2026-05-16T18:30:00+05:30',
    acknowledgedByClientAt: '2026-05-18T09:45:00+05:30',
  },
];

export const assessmentsById: Record<string, Assessment> = Object.fromEntries(
  mockAssessments.map((a) => [a.id, a]),
);

/**
 * All assessments for a project, ordered Stage 1 → Stage 2 then by iteration.
 */
export function assessmentsByProjectId(projectId: string): Assessment[] {
  return mockAssessments
    .filter((a) => a.projectId === projectId)
    .sort((a, b) => {
      if (a.stage !== b.stage) return a.stage === 'stage1' ? -1 : 1;
      return a.iteration - b.iteration;
    });
}

/**
 * The "active" assessment for a project — the most recent non-closed one if
 * any, otherwise the most recent record. Useful for list rows that want to
 * surface "what's happening right now" on a given project.
 */
export function currentAssessmentForProject(project: Project): Assessment | undefined {
  const all = assessmentsByProjectId(project.id);
  if (all.length === 0) return undefined;
  const open = all.filter((a) => a.status !== 'closed');
  if (open.length > 0) return open[open.length - 1];
  return all[all.length - 1];
}

/**
 * Assessment is at risk when it has an end date, that date is past `today`,
 * and the assessment is not yet closed. `not_started` assessments scheduled
 * in the future are not at risk.
 */
export function isAssessmentSlaAtRisk(a: Assessment, today: Date = new Date()): boolean {
  if (a.status === 'closed' || a.status === 'not_started') return false;
  if (!a.endDate) return false;
  return new Date(a.endDate) < today;
}
