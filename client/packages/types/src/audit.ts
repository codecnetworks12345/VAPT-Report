export type AuditAction =
  | 'login'
  | 'logout'
  | 'mfa_enrolled'
  | 'role_changed'
  | 'project_created'
  | 'project_updated'
  | 'vulnerability_created'
  | 'vulnerability_updated'
  | 'stage2_round_opened'
  | 'stage2_round_closed'
  | 'report_generated'
  | 'metadata_exported'
  | 'attachment_uploaded'
  | 'attachment_downloaded'
  | 'invoice_created'
  | 'settings_updated';

export interface AuditLogEntry {
  id: string;
  at: string;
  actorId: string;
  actorRole: string;
  action: AuditAction;
  resourceType: string;
  resourceId?: string;
  ip?: string;
  userAgent?: string;
  diffSummary?: string;
  status: 'success' | 'denied' | 'error';
}
