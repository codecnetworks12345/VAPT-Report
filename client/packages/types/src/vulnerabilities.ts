export type Severity = 'Critical' | 'High' | 'Medium' | 'Low' | 'Informational';

export type VulnStatus =
  | 'Open'
  | 'Partially Fixed'
  | 'Fixed'
  | 'Risk Accepted'
  | 'False Positive'
  | 'Reopened';

export type VulnerabilityType =
  | 'Coding Error'
  | 'Configuration Error'
  | 'Deployment Error'
  | 'Design Error'
  | 'Operation Error'
  | 'Vulnerable Software Versions';

export interface CvssVector {
  version: '3.1' | '4.0';
  vector: string;
  score: number;
}

export interface Evidence {
  id: string;
  type: 'screenshot' | 'request' | 'response' | 'log' | 'video' | 'note';
  caption?: string;
  attachmentId?: string;
  createdAt: string;
}

export interface Vulnerability {
  id: string;
  projectId: string;
  assessmentId: string;
  identifier: string; // VULN-2026-0001
  title: string;
  description: string;
  affectedAsset: string;
  vulnerabilityType: VulnerabilityType;
  severity: Severity;
  status: VulnStatus;
  cvss?: CvssVector;
  cweId?: string; // CWE-79
  cveIds?: string[];
  owaspCategory?: string; // A03:2021 - Injection
  mitreTechnique?: string; // T1190
  reproductionSteps: string[];
  impact: string;
  recommendation: string;
  references: string[];
  discoveredById: string;
  discoveredAt: string;
  assignedToClientContactId?: string;
  closedAt?: string;
  closedById?: string;
  evidence: Evidence[];
  tags: string[];
}
