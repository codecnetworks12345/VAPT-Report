export interface SlaTarget {
  id: string;
  name: string;
  appliesTo: 'project' | 'engagement' | 'vulnerability_response';
  thresholdHours: number;
}

export type SlaState = 'on_track' | 'at_risk' | 'breached';

export interface SlaSnapshot {
  id: string;
  projectId: string;
  target: string;
  dueAt: string;
  state: SlaState;
  hoursRemaining: number;
}
