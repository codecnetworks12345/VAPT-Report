/**
 * Shapes that map 1:1 to the CERT-In Audit_Metadata_Format.xlsx sheets we auto-fill.
 * Field names mirror the spreadsheet column headers — see
 * memory/reference_cert_in_metadata.md for column inventory.
 */

import type { OrgCategory, Sector, IndianStateUT } from './clients';
import type { Severity } from './vulnerabilities';

export type CertInTypeOfAudit =
  | 'API Security Audit'
  | 'Cloud Security Audit '
  | 'Compliance to Standard/Framework/Policies Related Audit'
  | 'Digital Forensic Readiness Assessment'
  | 'Industrial Control Systems (ICS) / SCADA Audit '
  | 'IoT Security Assessment '
  | 'Mobile Application Audit'
  | 'Network Infrastructure Audits '
  | 'Process Audit'
  | 'Red Team Assessment'
  | 'Source Code Review'
  | 'VAPT-Infrastructure'
  | 'VAPT-Application'
  | 'Website /Web Application Audit  '
  | 'Wireless security audit '
  | 'Any other(Pls specify in adjacent column)';

export type CertInAuditReportType = 'First Audit Report' | 'Follow up Report';

export interface CertInSheet2Row {
  sno: number;
  auditeeOrganization: string;
  categoryOfOrganization: OrgCategory;
  sectorOfOrganization: Sector;
  subSector?: string;
  typeOfAudit: CertInTypeOfAudit;
  pleaseSpecifyTypeOfAudit?: string;
  detailsOfWebsiteOrApplication: string;
  reasonForConductingAudit: string;
  standardsUsed: string;
  challengesInConductingAudit?: string;
  complianceFinancialSectorRegulator?: string;
  complianceRegulatorOther?: string;
  complianceCertInDirections?: string;
  complianceCEAPowerSector?: string;
  anyOtherDomesticRegulation?: string;
  typeOfAuditReport: CertInAuditReportType;
  noOfVulnerabilitiesReported: number;
  noOfDaysToPatch?: number;
  daysBetweenFirstAndFollowup?: number;
  noOfOpenIssuesAfterFollowup?: number;
  geographicalDetail: IndianStateUT;
  dateOfAuditCompletion: string;
  dateOfLastAuditOfSameInfra?: string;
}

export interface CertInSheet3Row {
  sno: number;
  auditeeOrganization: string;
  auditedInfrastructureDetails: string;
  nameOfVulnerability: string;
  cveCweReferenceNumber: string;
  severity: Severity;
  reference?: string;
}

/**
 * Certifications tracked by the CERT-In manpower sheet (sheet 4) — the column
 * headers in the template are exactly these seven, each accepting "Yes" / "No".
 * Order matters: it is the order columns D through J appear in the workbook.
 */
export const CERT_IN_CERTIFICATIONS = [
  'CISSP',
  'CISA',
  'CISM',
  'ISO',
  'DISA',
  'OSCP',
  'CEH',
] as const;

export type CertInCertification = (typeof CERT_IN_CERTIFICATIONS)[number];

export interface CertInSheet4Row {
  sno: number;
  employeeName: string;
  email: string;
  /** Yes/No flags for the 7 CERT-In certifications, in column order. */
  certifications: Record<CertInCertification, 'Yes' | 'No'>;
  yearsOfCyberAuditExperience: number;
}

export type ExportStatus = 'queued' | 'generating' | 'ready' | 'failed';

export interface MetadataExport {
  id: string;
  generatedAt: string;
  generatedById: string;
  periodStart: string;
  periodEnd: string;
  sheet2Rows: number;
  sheet3Rows: number;
  status: ExportStatus;
  downloadUrl?: string;
  scheduled: boolean;
}
