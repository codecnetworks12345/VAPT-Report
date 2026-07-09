import { getSession } from '@/lib/auth';
import { apiFetch, API_URL, ApiError } from './client';
import type { ApiAssessmentType } from './assessment-types';

/** Introduction + Audit Methodology fields for one assessment type, joined with its type. */
export interface ApiAssessmentDetail {
  id: string;
  assessmentTypeId: string;
  // Introduction
  summary: string | null;
  objective: string | null;
  approach: string | null;
  // Audit Methodology / Framework
  framework: string | null;
  activityType: string | null;
  auditApproach: string | null;
  scanningHtml: string | null;
  assessmentType: ApiAssessmentType;
  createdAt: string;
  updatedAt: string;
}

export interface SaveAssessmentDetailInput {
  assessmentTypeId: string;
  summary?: string;
  objective?: string;
  approach?: string;
  framework?: string;
  activityType?: string;
  auditApproach?: string;
  scanningHtml?: string;
}

/** The editable content of one assessment type (all rich-text / HTML). */
export interface AssessmentDetailContent {
  // Introduction
  summary: string;
  objective: string;
  approach: string;
  // Audit Methodology / Framework
  framework: string;
  activityType: string;
  auditApproach: string;
  scanningHtml: string;
}

export const EMPTY_ASSESSMENT_DETAIL_CONTENT: AssessmentDetailContent = {
  summary: '',
  objective: '',
  approach: '',
  framework: '',
  activityType: '',
  auditApproach: '',
  scanningHtml: '',
};

/** Extract the content fields from a fetched detail row. */
export function contentFromDetail(r: ApiAssessmentDetail): AssessmentDetailContent {
  return {
    summary: r.summary ?? '',
    objective: r.objective ?? '',
    approach: r.approach ?? '',
    framework: r.framework ?? '',
    activityType: r.activityType ?? '',
    auditApproach: r.auditApproach ?? '',
    scanningHtml: r.scanningHtml ?? '',
  };
}

function authHeaders(): Record<string, string> {
  const session = getSession();
  return session ? { Authorization: `Bearer ${session.accessToken}` } : {};
}

export async function fetchAssessmentDetails(): Promise<ApiAssessmentDetail[]> {
  const res = await apiFetch<{ assessmentDetails: ApiAssessmentDetail[] }>(
    '/api/assessment-details',
    { headers: authHeaders() },
  );
  return res.assessmentDetails;
}

export async function saveAssessmentDetail(
  input: SaveAssessmentDetailInput,
): Promise<ApiAssessmentDetail> {
  const res = await apiFetch<{ assessmentDetail: ApiAssessmentDetail }>('/api/assessment-details', {
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify(input),
  });
  return res.assessmentDetail;
}

export async function deleteAssessmentDetail(id: string): Promise<void> {
  // DELETE returns 204 (no body), so we can't go through apiFetch's res.json().
  const res = await fetch(`${API_URL}/api/assessment-details/${id}`, {
    method: 'DELETE',
    headers: authHeaders(),
  });
  if (!res.ok) {
    let message = `Delete failed (${res.status})`;
    try {
      const body = (await res.json()) as { error?: { message?: string } };
      if (body.error?.message) message = body.error.message;
    } catch {
      // response was not JSON
    }
    throw new ApiError(res.status, 'DELETE_FAILED', message);
  }
}
