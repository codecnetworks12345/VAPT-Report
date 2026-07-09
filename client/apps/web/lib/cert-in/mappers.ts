/**
 * Pure-data mappers from the in-app domain model to the CERT-In Audit Metadata
 * Format (sheets 3 and 4). These functions are used both by the preview UI on
 * `/metadata` and by the export route — same source of truth so the preview
 * matches the file the user downloads.
 *
 * The CERT-In column inventory is in `memory/reference_cert_in_metadata.md`
 * and the type contracts are in `packages/types/src/metadata.ts`.
 */

import {
  CERT_IN_CERTIFICATIONS,
  type CertInCertification,
  type CertInSheet2Row,
  type CertInSheet3Row,
  type CertInSheet4Row,
  type Role,
} from '@cyberops/types';
import {
  clientsById,
  mockAssessments,
  mockUsers,
  mockVulnerabilities,
  projectsById,
} from '@cyberops/mock-data';
import { projectTypeToCertInAuditType } from './vocab';

/**
 * Roles that may appear on the CERT-In manpower sheet (sheet 4). Excludes
 * sales/finance/client roles. Includes `business_head` because the Head of
 * Projects is typically listed as the audit-team lead in CERT-In submissions.
 */
const MANPOWER_ROLES = new Set<Role>([
  'business_head',
  'technical_head',
  'technical_lead',
  'l3',
  'l2',
  'l1',
  'intern',
  'qa',
]);

const SEVERITY_RANK = {
  Critical: 0,
  High: 1,
  Medium: 2,
  Low: 3,
  Informational: 4,
} as const;

/**
 * Sheet 2 = Audits Completed. One row per assessment whose audit work is
 * "completed enough" to report on (status past `under_review`) and whose
 * report-delivery date falls inside the period.
 *
 * Stage 1 → "First Audit Report"; Stage 2 → "Follow up Report" — Sheet 2
 * tracks iterations, so a project with both stages contributes 2 rows.
 */
export function toSheet2Rows(periodStart: Date, periodEnd: Date): CertInSheet2Row[] {
  const startMs = periodStart.getTime();
  const endMs = periodEnd.getTime();

  const completed = mockAssessments.filter((a) => {
    if (a.status === 'not_started' || a.status === 'in_progress') return false;
    const dateStr = a.sentToClientAt ?? a.endDate;
    if (!dateStr) return false;
    const t = new Date(dateStr).getTime();
    return Number.isFinite(t) && t >= startMs && t <= endMs;
  });

  const sorted = [...completed].sort((a, b) => {
    const ta = new Date(a.sentToClientAt ?? a.endDate ?? a.startDate).getTime();
    const tb = new Date(b.sentToClientAt ?? b.endDate ?? b.startDate).getTime();
    return ta - tb;
  });

  return sorted.map((a, idx): CertInSheet2Row => {
    const project = projectsById[a.projectId];
    const client = project ? clientsById[project.clientId] : undefined;

    // Standards: project.standards joined; map our domain labels to vocab forms where possible.
    const standardsUsed = project ? project.standards.join(', ') : '';

    // Patch-cycle metrics (only meaningful once stage 2 has happened).
    let patchDays: number | undefined;
    let gapDays: number | undefined;
    let openIssues: number | undefined;
    if (a.stage === 'stage2' && a.startDate && project) {
      const stage1 = mockAssessments.find(
        (x) => x.projectId === a.projectId && x.stage === 'stage1',
      );
      if (stage1?.sentToClientAt && a.startDate) {
        const sent = new Date(stage1.sentToClientAt).getTime();
        const s2Start = new Date(a.startDate).getTime();
        if (Number.isFinite(sent) && Number.isFinite(s2Start)) {
          gapDays = Math.max(0, Math.round((s2Start - sent) / 86_400_000));
        }
      }
      if (stage1?.sentToClientAt && stage1?.acknowledgedByClientAt) {
        const sent = new Date(stage1.sentToClientAt).getTime();
        const ack = new Date(stage1.acknowledgedByClientAt).getTime();
        if (Number.isFinite(sent) && Number.isFinite(ack)) {
          patchDays = Math.max(0, Math.round((ack - sent) / 86_400_000));
        }
      }
      if (a.status === 'closed') {
        openIssues = a.vulnerabilitiesIdentified;
      }
    }

    const completionDate =
      a.endDate ?? project?.actualEndDate ?? a.sentToClientAt ?? a.startDate;

    return {
      sno: idx + 1,
      auditeeOrganization: client?.name ?? a.projectId,
      categoryOfOrganization: client?.category ?? 'Private Sector',
      sectorOfOrganization: client?.sector ?? 'Information_and_Communication_Technology',
      subSector: client?.subSector,
      typeOfAudit: project ? projectTypeToCertInAuditType(project.type) : 'Any other(Pls specify in adjacent column)',
      pleaseSpecifyTypeOfAudit: undefined,
      detailsOfWebsiteOrApplication: project
        ? `${project.code} — ${project.name}${project.scopeNotes ? ` (${project.scopeNotes})` : ''}`
        : a.projectId,
      reasonForConductingAudit: project?.reason ?? 'Not Known',
      standardsUsed,
      challengesInConductingAudit: undefined,
      complianceFinancialSectorRegulator: client?.sector === 'Finance' ? 'Yes' : 'Not Applicable',
      complianceRegulatorOther: undefined,
      complianceCertInDirections: project?.standards.includes('CERT-In Directions') ? 'Yes' : 'No',
      complianceCEAPowerSector: client?.sector === 'Energy' ? 'Yes' : 'No',
      anyOtherDomesticRegulation: undefined,
      typeOfAuditReport: a.stage === 'stage1' ? 'First Audit Report' : 'Follow up Report',
      noOfVulnerabilitiesReported: a.vulnerabilitiesIdentified,
      noOfDaysToPatch: patchDays,
      daysBetweenFirstAndFollowup: gapDays,
      noOfOpenIssuesAfterFollowup: openIssues,
      geographicalDetail: client?.stateUT ?? 'Delhi',
      dateOfAuditCompletion: completionDate,
      dateOfLastAuditOfSameInfra: undefined,
    };
  });
}

export function toSheet3Rows(periodStart: Date, periodEnd: Date): CertInSheet3Row[] {
  const startMs = periodStart.getTime();
  const endMs = periodEnd.getTime();

  const inWindow = mockVulnerabilities.filter((v) => {
    const t = new Date(v.discoveredAt).getTime();
    return Number.isFinite(t) && t >= startMs && t <= endMs;
  });

  const sorted = [...inWindow].sort((a, b) => {
    const sa = SEVERITY_RANK[a.severity];
    const sb = SEVERITY_RANK[b.severity];
    if (sa !== sb) return sa - sb;
    return a.identifier.localeCompare(b.identifier);
  });

  return sorted.map((v, idx) => {
    const project = projectsById[v.projectId];
    const client = project ? clientsById[project.clientId] : undefined;

    const refParts: string[] = [];
    if (v.cveIds && v.cveIds.length > 0) refParts.push(v.cveIds.join(', '));
    if (v.cweId) refParts.push(v.cweId);
    if (v.mitreTechnique) refParts.push(`MITRE ${v.mitreTechnique}`);
    if (v.owaspCategory) refParts.push(v.owaspCategory);

    const infraDetails = project
      ? `${project.code} — ${project.name} (${v.affectedAsset})`
      : v.affectedAsset;

    return {
      sno: idx + 1,
      auditeeOrganization: client?.name ?? v.projectId,
      auditedInfrastructureDetails: infraDetails,
      nameOfVulnerability: v.title,
      cveCweReferenceNumber: refParts.length > 0 ? refParts.join(' · ') : '—',
      severity: v.severity,
      reference: v.references[0],
    };
  });
}

export function toSheet4Rows(): CertInSheet4Row[] {
  const qualified = mockUsers.filter((u) => MANPOWER_ROLES.has(u.role));

  const sorted = [...qualified].sort((a, b) => {
    if (a.yearsOfExperience !== b.yearsOfExperience) {
      return b.yearsOfExperience - a.yearsOfExperience;
    }
    return a.name.localeCompare(b.name);
  });

  return sorted.map((u, idx) => {
    const certs = {} as Record<CertInCertification, 'Yes' | 'No'>;
    for (const cert of CERT_IN_CERTIFICATIONS) {
      certs[cert] = u.certifications.includes(cert) ? 'Yes' : 'No';
    }
    return {
      sno: idx + 1,
      employeeName: u.name,
      email: u.email,
      certifications: certs,
      yearsOfCyberAuditExperience: u.yearsOfExperience,
    };
  });
}

/**
 * Default reporting window for the UI — the most recent finished calendar
 * quarter, computed against the supplied date. Pure for testability.
 */
export function defaultReportingPeriod(today: Date = new Date()): {
  start: Date;
  end: Date;
} {
  const y = today.getFullYear();
  const q = Math.floor(today.getMonth() / 3); // 0..3 for current quarter
  // We want the *most recent finished* quarter — i.e. the one before `q`.
  const prevQ = q === 0 ? 3 : q - 1;
  const prevY = q === 0 ? y - 1 : y;
  const startMonth = prevQ * 3;
  const start = new Date(prevY, startMonth, 1, 0, 0, 0, 0);
  const end = new Date(prevY, startMonth + 3, 0, 23, 59, 59, 999);
  return { start, end };
}
