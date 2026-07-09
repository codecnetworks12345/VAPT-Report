import { getSession } from '@/lib/auth';
import { apiFetch, API_URL, ApiError } from './client';

/** A reusable team member in the master catalog. */
export interface ApiTeamMember {
  id: string;
  name: string;
  designation: string | null;
  email: string | null;
  quals: string | null;
  certInListed: string | null;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface TeamMemberInput {
  name: string;
  designation?: string;
  email?: string;
  quals?: string;
  certInListed?: string;
}

function authHeaders(): Record<string, string> {
  const session = getSession();
  return session ? { Authorization: `Bearer ${session.accessToken}` } : {};
}

export async function fetchTeamMembers(): Promise<ApiTeamMember[]> {
  const res = await apiFetch<{ teamMembers: ApiTeamMember[] }>('/api/team-members', {
    headers: authHeaders(),
  });
  return res.teamMembers;
}

export async function createTeamMember(input: TeamMemberInput): Promise<ApiTeamMember> {
  const res = await apiFetch<{ teamMember: ApiTeamMember }>('/api/team-members', {
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify(input),
  });
  return res.teamMember;
}

export async function updateTeamMember(
  id: string,
  input: TeamMemberInput,
): Promise<ApiTeamMember> {
  const res = await apiFetch<{ teamMember: ApiTeamMember }>(`/api/team-members/${id}`, {
    method: 'PUT',
    headers: authHeaders(),
    body: JSON.stringify(input),
  });
  return res.teamMember;
}

export async function deleteTeamMember(id: string): Promise<void> {
  // DELETE returns 204 (no body), so we can't go through apiFetch's res.json().
  const res = await fetch(`${API_URL}/api/team-members/${id}`, {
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
