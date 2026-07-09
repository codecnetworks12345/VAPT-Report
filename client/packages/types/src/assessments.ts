export type AssessmentStage = 'stage1' | 'stage2';

export type AssessmentStatus =
  | 'not_started'
  | 'in_progress'
  | 'under_review'
  | 'qa_review'
  | 'sent_to_client'
  | 'awaiting_patch'
  | 'closed';

export interface ChecklistItem {
  id: string;
  category: string;
  label: string;
  ref?: string;
  status: 'pending' | 'in_progress' | 'pass' | 'fail' | 'na';
  notes?: string;
  evidenceCount: number;
}

export interface Assessment {
  id: string;
  projectId: string;
  stage: AssessmentStage;
  iteration: number; // 1 for stage1, 1..N for stage2
  status: AssessmentStatus;
  startDate: string;
  endDate?: string;
  leadAuditorId: string;
  auditorIds: string[];
  qaReviewerId?: string;
  testingDays: number;
  vulnerabilitiesIdentified: number;
  checklist: ChecklistItem[];
  notes?: string;
  draftReportAttachmentId?: string;
  finalReportAttachmentId?: string;
  sentToClientAt?: string;
  acknowledgedByClientAt?: string;
}
