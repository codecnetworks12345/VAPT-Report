/**
 * Controlled vocabularies for the CERT-In Audit Metadata Format dropdowns.
 *
 * Sourced from the Hidden Sheet- Options + sub-sector sheets of
 * Audit_Metadata_Format.xlsx (see memory/reference_cert_in_metadata.md).
 *
 * NOTE: When wiring the xlsx exporter, some CERT-In string values carry
 * trailing whitespace (e.g. `'Karnataka '`, `'Cloud Security Audit\xa0'`).
 * The in-portal UI uses the cleaner forms in `@cyberops/types`; export must
 * normalize to the exact xlsx vocabulary or dropdown validation will fail.
 */

import type {
  CertInAuditReportType,
  CertInTypeOfAudit,
  IndianStateUT,
  OrgCategory,
  Sector,
} from '@cyberops/types';

export type ComplianceYesNoNa = 'Yes' | 'No' | 'Not Applicable';
export const COMPLIANCE_YES_NO_NA: ComplianceYesNoNa[] = ['Yes', 'No', 'Not Applicable'];

export const ORG_CATEGORIES: OrgCategory[] = [
  'Central Ministry/ Department',
  'Organization under Government Department',
  'Private Sector',
  'Public sector organisations',
  'State Government Department',
];

export const SECTORS: Sector[] = [
  'Agriculture',
  'Defence',
  'Education',
  'Energy',
  'Finance',
  'Healthcare',
  'Information_and_Broadcasting',
  'Information_and_Communication_Technology',
  'Law_Enforcement_and_Security',
  'Public_Essential_Services_and_Utilities',
  'Space',
  'Transportation',
];

export const SUB_SECTORS_BY_SECTOR: Record<Sector, string[]> = {
  Agriculture: ['Agriculture'],
  Defence: ['Defence'],
  Education: ['Education'],
  Energy: ['Nuclear Energy', 'Oil and Gas', 'Power', 'Renewable Energy'],
  Finance: [
    'Banking',
    'Financial Services and Tax',
    'Insurance',
    'Market Infrastructure Institutions',
    'PFRDA',
    'NHB',
  ],
  Healthcare: ['Healthcare services', 'Medical devices', 'Pharmaceuticals'],
  Information_and_Broadcasting: ['Information_and_Broadcasting'],
  Information_and_Communication_Technology: ['Information_and_Communication_Technology'],
  Law_Enforcement_and_Security: ['Law_Enforcement_and_Security'],
  Public_Essential_Services_and_Utilities: [
    'Building and Construction',
    'Emergency Services',
    'Food, Textiles and Consumer Goods',
    'Heavy industries',
    'Postal Services',
    'Public administration',
    'Retail services',
    'Sports, cultural activities, Trade Fairs and Entertainment',
    'Tourism & Hospitality',
    'Water and Sewage Utilities',
  ],
  Space: ['Space'],
  Transportation: ['Air Transportation', 'Land Transportation', 'Water Transportation'],
};

export const CERT_IN_AUDIT_TYPES: CertInTypeOfAudit[] = [
  'API Security Audit',
  'Cloud Security Audit ',
  'Compliance to Standard/Framework/Policies Related Audit',
  'Digital Forensic Readiness Assessment',
  'Industrial Control Systems (ICS) / SCADA Audit ',
  'IoT Security Assessment ',
  'Mobile Application Audit',
  'Network Infrastructure Audits ',
  'Process Audit',
  'Red Team Assessment',
  'Source Code Review',
  'VAPT-Infrastructure',
  'VAPT-Application',
  'Website /Web Application Audit  ',
  'Wireless security audit ',
  'Any other(Pls specify in adjacent column)',
];

export const CERT_IN_AUDIT_REPORT_TYPES: CertInAuditReportType[] = [
  'First Audit Report',
  'Follow up Report',
];

export const REASONS_FOR_AUDIT = [
  'Certificate of compliance like ISO 27001',
  'Certificate of safe hosting',
  'Change in process or infrastructure',
  'Government directions',
  'Incident/ Breach in Organisation',
  'Incident/ Breach in Sector',
  'New application/ Infrastructure',
  'Not Known',
  'Periodic Audit as per  Policy of organisation.',
  'Regulatory directions',
  'Third Party Initiated',
] as const;

export const STANDARDS_VOCAB = [
  'GDPR/HIPPA/ENISA',
  'ISACA Guidelines / CIS Benchmarks',
  'ISO 27001, IEC, NERC, COBIT Standards',
  'MITRE ATT&CK framework',
  'Mobile Application Security Verification Standard (MASVS)',
  'National Institute of Standards and Technology (NIST)',
  'Open Web Application Security Project (OWASP)',
  'OSSTMM or PTES',
  'OWASP Mobile Top 10',
  'OWASP Top 10',
  'PCI DSS',
  'Regulatory Bodies Guidelines like RBI, IRDAI, SEBI, NPCI, IDBRT etc',
  'Regulatory Bodies Guidelines like UIDAI, CERT-In, CCA , TRAI etc',
  'SANS 25',
  'UIDAI - AUA and KUA Audits',
  'Web Application Security Consortium (WASC)',
  'Other (Pls specify in adjacent column)',
] as const;

export const STATES_UT: IndianStateUT[] = [
  'Andaman and Nicobar',
  'Andhra Pradesh',
  'Arunachal Pradesh',
  'Assam',
  'Bihar',
  'Chandigarh',
  'Chhattisgarh',
  'Dadra and Nagar Haveli and Daman and Diu',
  'Delhi',
  'Goa',
  'Gujarat',
  'Haryana',
  'Himachal Pradesh',
  'Jammu and Kashmir',
  'Jharkhand',
  'Karnataka',
  'Kerala',
  'Ladakh',
  'Lakshadweep',
  'Madhya Pradesh',
  'Maharashtra',
  'Manipur',
  'Meghalaya',
  'Mizoram',
  'Nagaland',
  'Odisha',
  'Puducherry',
  'Punjab',
  'Rajasthan',
  'Sikkim',
  'Tamil Nadu',
  'Telangana',
  'Tripura',
  'Uttar Pradesh',
  'Uttarakhand',
  'West Bengal',
];

/** Maps a `ProjectType` from our domain to the closest CERT-In audit type. */
export function projectTypeToCertInAuditType(projectType: string): CertInTypeOfAudit {
  switch (projectType) {
    case 'VAPT':
      return 'VAPT-Application';
    case 'PT':
      return 'VAPT-Infrastructure';
    case 'Config Review':
      return 'Network Infrastructure Audits ';
    case 'Compliance Audit':
      return 'Compliance to Standard/Framework/Policies Related Audit';
    case 'Red Team Engagement':
      return 'Red Team Assessment';
    case 'Source Code Audit':
      return 'Source Code Review';
    default:
      return 'Any other(Pls specify in adjacent column)';
  }
}
