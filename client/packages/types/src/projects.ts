export type ScopeType =
  | 'Web Application'
  | 'API'
  | 'Mobile Application'
  | 'Network'
  | 'Cloud'
  | 'Red Team'
  | 'Active Directory'
  | 'Wireless'
  | 'SCADA/ICS/OT'
  | 'Source Code Review'
  | 'Config Review'
  | 'SOC / Threat Hunting';

export type ProjectType =
  | 'VAPT'
  | 'PT'
  | 'Config Review'
  | 'Compliance Audit'
  | 'Red Team Engagement'
  | 'Source Code Audit';

export type ProjectStatus =
  | 'lead'
  | 'onboarding'
  | 'prereq_pending'
  | 'allocated'
  | 'stage1_in_progress'
  | 'stage1_under_review'
  | 'stage1_qa'
  | 'stage1_sent'
  | 'awaiting_patch'
  | 'stage2_pending'
  | 'stage2_in_progress'
  | 'closed'
  | 'on_hold';

export type ProjectStandard =
  | 'ISO 27001'
  | 'OWASP Top 10'
  | 'OWASP Mobile Top 10'
  | 'PCI DSS'
  | 'MITRE ATT&CK'
  | 'NIST CSF'
  | 'CIS Benchmarks'
  | 'SEBI CSCRF'
  | 'RBI Cyber Security'
  | 'UIDAI AUA/KUA'
  | 'CERT-In Directions';

export type ReasonForAudit =
  | 'Certificate of compliance like ISO 27001'
  | 'Certificate of safe hosting'
  | 'Change in process or infrastructure'
  | 'Government directions'
  | 'Incident/ Breach in Organisation'
  | 'Incident/ Breach in Sector'
  | 'New application/ Infrastructure'
  | 'Not Known'
  | 'Periodic Audit as per  Policy of organisation.'
  | 'Regulatory directions'
  | 'Third Party Initiated';

export interface Project {
  id: string;
  code: string;
  name: string;
  clientId: string;
  type: ProjectType;
  scopeTypes: ScopeType[];
  status: ProjectStatus;
  reason: ReasonForAudit;
  standards: ProjectStandard[];
  startDate?: string;
  targetEndDate?: string;
  actualEndDate?: string;
  accountManagerId: string;
  technicalLeadId?: string;
  assigneeIds: string[];
  unit?: string;
  slaDays: number;
  isOnsite: boolean;
  poNumber?: string;
  poValue?: number;
  description?: string;
  scopeNotes?: string;
  riskScore: number; // 0–100
  progressPercent: number;
  createdAt: string;
  updatedAt: string;
}
