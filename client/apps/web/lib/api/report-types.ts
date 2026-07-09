import { getSession } from '@/lib/auth';
import { apiFetch, API_URL, ApiError } from './client';

/** A "Type of Audit Report" option in the master catalog. */
export interface ApiReportType {
  id: string;
  name: string;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

function authHeaders(): Record<string, string> {
  const session = getSession();
  return session ? { Authorization: `Bearer ${session.accessToken}` } : {};
}

export async function fetchReportTypes(): Promise<ApiReportType[]> {
  const res = await apiFetch<{ reportTypes: ApiReportType[] }>('/api/report-types', {
    headers: authHeaders(),
  });
  return res.reportTypes;
}

export async function createReportType(name: string): Promise<ApiReportType> {
  const res = await apiFetch<{ reportType: ApiReportType }>('/api/report-types', {
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify({ name }),
  });
  return res.reportType;
}

export async function updateReportType(id: string, name: string): Promise<ApiReportType> {
  const res = await apiFetch<{ reportType: ApiReportType }>(`/api/report-types/${id}`, {
    method: 'PUT',
    headers: authHeaders(),
    body: JSON.stringify({ name }),
  });
  return res.reportType;
}

export async function deleteReportType(id: string): Promise<void> {
  const res = await fetch(`${API_URL}/api/report-types/${id}`, {
    method: 'DELETE',
    headers: authHeaders(),
  });
  if (!res.ok) {
    let message = `Delete failed (${res.status})`;
    try {
      const body = (await res.json()) as { error?: { message?: string } };
      if (body.error?.message) message = body.error.message;
    } catch {
      // not JSON
    }
    throw new ApiError(res.status, 'DELETE_FAILED', message);
  }
}
