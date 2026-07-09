export type PrereqStatus = 'pending' | 'received' | 'incomplete' | 'approved' | 'na';

export interface PrereqItem {
  id: string;
  label: string;
  category: 'Scope' | 'Credentials' | 'Access' | 'Documentation' | 'Tools' | 'Approval';
  required: boolean;
  status: PrereqStatus;
  receivedAt?: string;
  notes?: string;
}

export type AttachmentKind =
  | 'scope'
  | 'architecture'
  | 'ip_list'
  | 'apk_ipa'
  | 'vpn'
  | 'credentials'
  | 'api_collection'
  | 'rules_of_engagement'
  | 'sow'
  | 'nda'
  | 'po'
  | 'evidence'
  | 'screenshot'
  | 'report'
  | 'patch_evidence'
  | 'other';

export interface Attachment {
  id: string;
  name: string;
  kind: AttachmentKind;
  sizeBytes: number;
  mimeType: string;
  uploadedById: string;
  uploadedAt: string;
  encrypted: boolean;
  scanStatus: 'pending' | 'clean' | 'infected' | 'unsupported';
  url?: string;
}

export interface ScopeAsset {
  id: string;
  name: string;
  type: 'URL' | 'IP' | 'API Endpoint' | 'Repository' | 'Mobile App' | 'Network Range' | 'Cloud Account';
  value: string;
  environment: 'production' | 'staging' | 'dev' | 'uat';
  tags?: string[];
}

export type EngagementBlocker =
  | 'nda_pending'
  | 'sow_pending'
  | 'po_pending'
  | 'roe_unsigned'
  | 'scope_incomplete'
  | 'credentials_pending'
  | 'access_pending'
  | 'no_lead_assigned'
  | 'no_team_allocated';

/**
 * Sidecar fact set for a project in the intake phase (status `lead`,
 * `onboarding`, `prereq_pending`, or `allocated`). Not a stored entity in
 * its own right — the engagement *view* joins this onto Project. Age and
 * staleness are derived from the underlying Project.createdAt at render time,
 * not cached here, so a single `today` parameter drives every list / widget.
 */
export interface EngagementSummary {
  projectId: string;
  prereqsTotal: number;
  prereqsReceived: number;
  prereqsApproved: number;
  attachmentsCount: number;
  scopeAssetsCount: number;
  roeSigned: boolean;
  blockers: EngagementBlocker[];
}
