export type NotificationKind =
  | 'sla'
  | 'mention'
  | 'assignment'
  | 'qa_required'
  | 'client_message'
  | 'invoice'
  | 'metadata'
  | 'audit'
  | 'system';

export interface NotificationItem {
  id: string;
  kind: NotificationKind;
  title: string;
  body?: string;
  createdAt: string;
  read: boolean;
  href?: string;
  actorId?: string;
  severity?: 'info' | 'warning' | 'critical' | 'success';
}
