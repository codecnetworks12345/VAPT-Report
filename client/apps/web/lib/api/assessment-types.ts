import { getSession } from '@/lib/auth';
import { apiFetch, API_URL, ApiError } from './client';

/** A "type of assessment" / service (e.g. "Web Application"). */
export interface ApiAssessmentType {
  id: string;
  name: string;
  description: string | null;
  createdAt: string;
  updatedAt: string;
}

function authHeaders(): Record<string, string> {
  const session = getSession();
  return session ? { Authorization: `Bearer ${session.accessToken}` } : {};
}

export async function fetchAssessmentTypes(): Promise<ApiAssessmentType[]> {
  const res = await apiFetch<{ assessmentTypes: ApiAssessmentType[] }>('/api/assessment-types', {
    headers: authHeaders(),
  });
  return res.assessmentTypes;
}

export async function createAssessmentType(
  name: string,
  description?: string,
): Promise<ApiAssessmentType> {
  const res = await apiFetch<{ assessmentType: ApiAssessmentType }>('/api/assessment-types', {
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify({ name, description }),
  });
  return res.assessmentType;
}

export async function updateAssessmentType(
  id: string,
  name: string,
  description?: string,
): Promise<ApiAssessmentType> {
  const res = await apiFetch<{ assessmentType: ApiAssessmentType }>(
    `/api/assessment-types/${id}`,
    { method: 'PATCH', headers: authHeaders(), body: JSON.stringify({ name, description }) },
  );
  return res.assessmentType;
}

export async function deleteAssessmentType(id: string): Promise<void> {
  // DELETE returns 204 (no body), so we can't go through apiFetch's res.json().
  const res = await fetch(`${API_URL}/api/assessment-types/${id}`, {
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
