import { getSession } from '@/lib/auth';
import { apiFetch } from './client';
import type { ApiAssessmentType } from './assessment-types';

export const TOOL_SOURCES = ['Open Source', 'Licensed'] as const;
export type ToolSource = (typeof TOOL_SOURCES)[number];

export interface ApiAssessmentTool {
  id: string;
  assessmentTypeId: string;
  name: string;
  version: string | null;
  source: string;
  sortOrder: number;
  assessmentType: ApiAssessmentType;
  createdAt: string;
  updatedAt: string;
}

export interface ToolInput {
  name: string;
  version?: string;
  source: ToolSource;
}

function authHeaders(): Record<string, string> {
  const session = getSession();
  return session ? { Authorization: `Bearer ${session.accessToken}` } : {};
}

export async function fetchAssessmentTools(): Promise<ApiAssessmentTool[]> {
  const res = await apiFetch<{ assessmentTools: ApiAssessmentTool[] }>('/api/assessment-tools', {
    headers: authHeaders(),
  });
  return res.assessmentTools;
}

/** Replace the full tool list for one assessment type. */
export async function saveAssessmentTools(
  assessmentTypeId: string,
  tools: ToolInput[],
): Promise<ApiAssessmentTool[]> {
  const res = await apiFetch<{ tools: ApiAssessmentTool[] }>('/api/assessment-tools', {
    method: 'PUT',
    headers: authHeaders(),
    body: JSON.stringify({ assessmentTypeId, tools }),
  });
  return res.tools;
}
