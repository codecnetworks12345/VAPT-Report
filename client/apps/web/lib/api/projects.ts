import type { Project, ProjectStatus, ProjectType } from '@cyberops/types';
import { getSession } from '@/lib/auth';
import { apiFetch } from './client';

export interface ApiProject {
  id: string;
  code: string;
  name: string;
  type: string;
  status: string;
  targetEndDate: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateProjectInput {
  code: string;
  name: string;
  type: ProjectType;
  status: ProjectStatus;
  targetEndDate?: string; // YYYY-MM-DD
}

function authHeaders(): Record<string, string> {
  const session = getSession();
  return session ? { Authorization: `Bearer ${session.accessToken}` } : {};
}

export async function fetchProjects(): Promise<ApiProject[]> {
  const res = await apiFetch<{ projects: ApiProject[] }>('/api/projects', {
    headers: authHeaders(),
  });
  return res.projects;
}

export async function createProject(input: CreateProjectInput): Promise<ApiProject> {
  const res = await apiFetch<{ project: ApiProject }>('/api/projects', {
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify(input),
  });
  return res.project;
}

export interface UpdateProjectInput {
  code: string;
  name: string;
  type: ProjectType;
  status: ProjectStatus;
  targetEndDate?: string; // YYYY-MM-DD, or '' to clear
}

export async function updateProject(
  id: string,
  input: UpdateProjectInput,
): Promise<ApiProject> {
  const res = await apiFetch<{ project: ApiProject }>(`/api/projects/${id}`, {
    method: 'PUT',
    headers: authHeaders(),
    body: JSON.stringify(input),
  });
  return res.project;
}

/**
 * Map a backend project (minimal shape) into the rich frontend `Project` type
 * used by the table. Fields the backend doesn't store yet get sensible defaults.
 */
export function toProject(api: ApiProject): Project {
  return {
    id: api.id,
    code: api.code,
    name: api.name,
    clientId: '',
    type: api.type as ProjectType,
    scopeTypes: [],
    status: api.status as ProjectStatus,
    reason: 'Not Known',
    standards: [],
    targetEndDate: api.targetEndDate ? api.targetEndDate.slice(0, 10) : undefined,
    accountManagerId: '',
    assigneeIds: [],
    slaDays: 0,
    isOnsite: false,
    riskScore: 0,
    progressPercent: 0,
    createdAt: api.createdAt,
    updatedAt: api.updatedAt,
  };
}
