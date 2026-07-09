import { z } from 'zod';

export const AUDIT_TYPES = [
  'Web Application',
  'Web Services (API Endpoint)',
  'Mobile Application (Build: Android)',
  'Mobile Application (Build: iOS)',
  'Thick Client/Desktop Based Application',
  'Network Components (Internal)',
  'Network Components (Internal & External)',
  'Network Components (External)',
  'Source Code Review',
] as const;

export const REPORT_TYPES = [
  'First Audit Report',
  'Follow-up Audit Report',
  'Closure Audit Report',
] as const;

export const REPORT_STATUSES = ['draft', 'final'] as const;
export const STAGE1_STATUSES = ['Ongoing', 'Completed'] as const;
export const STAGE2_STATUSES = ['Due', 'Ongoing', 'Completed'] as const;

// DD.MM.YYYY, or an empty string (field cleared in the form).
const dmyOptional = z
  .union([z.string().regex(/^\d{2}\.\d{2}\.\d{4}$/, 'Expected DD.MM.YYYY'), z.literal('')])
  .optional();

export const createReportSchema = z.object({
  // Optional link to a project (kept as a loose id — front-end may pass a
  // mock/slug id until projects are persisted server-side).
  projectId: z.string().trim().min(1).max(64).optional(),

  // Document control. The server assigns the authoritative sequenced id
  // (CNPL-DDMMYYYY-NNN) on create, so we accept either the date-only preview the
  // client sends or the full sequenced form sent back on update.
  documentId: z
    .string()
    .regex(/^CNPL-\d{8}(-\d{3})?$/, 'Expected CNPL-DDMMYYYY or CNPL-DDMMYYYY-NNN'),
  // Report types are user-managed (see the ReportType table), so this accepts
  // any catalog name rather than the old fixed REPORT_TYPES enum.
  reportType: z.string().trim().min(1, 'Report type is required').max(200),
  status: z.enum(REPORT_STATUSES).default('draft'),

  // Cover · client & point of contact
  clientName: z.string().trim().min(1, 'Client name is required').max(200),
  clientAddress: z.string().trim().max(500).optional(),
  spocName: z.string().trim().max(200).optional(),
  spocDesignation: z.string().trim().max(200).optional(),
  // SPOC "email" is printed verbatim in the report — accept free text (a name,
  // an email, or a contact), not a strict email address.
  spocEmail: z.string().trim().max(200).optional(),
  scope: z.string().trim().max(500).optional(),
  // Assessment types are now user-managed (see the AssessmentType table), so this
  // is a free-form string list rather than the old fixed AUDIT_TYPES enum.
  auditTypes: z.array(z.string().trim().min(1)).min(1, 'Select at least one assessment type'),

  // Cover · dates
  reportReleaseDate: dmyOptional,
  releaseDate: dmyOptional,
  periodStart: dmyOptional,
  periodEnd: dmyOptional,

  // Audit timeline
  stage1Status: z.enum(STAGE1_STATUSES).default('Ongoing'),
  stage1Start: dmyOptional,
  stage1End: dmyOptional,
  stage1Days: z.number().int().min(0).default(0),
  stage2Status: z.enum(STAGE2_STATUSES).default('Due'),
  stage2Start: dmyOptional,
  stage2End: dmyOptional,
  stage2Days: z.number().int().min(0).default(0),
});

// Partial for PATCH/PUT-style updates — every field optional, undefined keys
// are ignored by the service so callers can save one section at a time.
export const updateReportSchema = createReportSchema.partial();

export type CreateReportInput = z.infer<typeof createReportSchema>;
export type UpdateReportInput = z.infer<typeof updateReportSchema>;

// "Objective, Approach & Methodology" section for a report (1:1 upsert).
export const saveReportMethodologySchema = z.object({
  summary: z.string().trim().max(10000).optional().default(''),
  objective: z.string().trim().max(10000).optional().default(''),
  // Approach is now a rich-text (HTML) field like the others.
  approach: z.string().trim().max(20000).optional().default(''),
  // Framework / Activity Type / Audit Approach are now rich-text (HTML) fields.
  framework: z.string().trim().max(20000).optional().default(''),
  activityType: z.string().trim().max(20000).optional().default(''),
  auditApproach: z.string().trim().max(20000).optional().default(''),
  scanningIntro: z.string().trim().max(10000).optional().default(''),
  // Rich-text Scanning Methodology body (page 11) — may embed base64 images.
  scanningHtml: z.string().max(20_000_000).optional().default(''),
});

export type SaveReportMethodologyInput = z.infer<typeof saveReportMethodologySchema>;

// "Scanning Methodology" phases for a report (page 11) — bulk-replace.
export const saveReportScanningPhasesSchema = z.object({
  phases: z
    .array(
      z.object({
        title: z.string().trim().min(1, 'Phase title is required').max(300),
        points: z.string().max(8000).optional().default(''), // bullets, one per line
      }),
    )
    .max(100),
});

export type SaveReportScanningPhasesInput = z.infer<typeof saveReportScanningPhasesSchema>;

// "Details of the Auditing team" rows for a report — bulk-replace the whole list.
export const saveReportTeamSchema = z.object({
  members: z
    .array(
      z.object({
        name: z.string().trim().min(1, 'Name is required').max(200),
        designation: z.string().trim().max(200).optional().default(''),
        email: z.string().trim().max(200).optional().default(''),
        quals: z.string().trim().max(2000).optional().default(''),
        certInListed: z.string().trim().max(10).optional().default(''),
      }),
    )
    .max(200),
});

export type SaveReportTeamInput = z.infer<typeof saveReportTeamSchema>;

// "Engagement Scope" asset rows for a report — bulk-replace the whole list.
export const saveReportScopeSchema = z.object({
  assets: z
    .array(
      z.object({
        description: z.string().trim().min(1, 'Asset description is required').max(300),
        criticality: z.string().trim().min(1, 'Criticality is required').max(50),
        internalIp: z.string().trim().max(200).optional().default(''),
        url: z.string().trim().max(500).optional().default(''),
        publicIp: z.string().trim().max(200).optional().default(''),
        location: z.string().trim().max(200).optional().default(''),
        hash: z.string().trim().max(300).optional().default(''),
        version: z.string().trim().max(200).optional().default(''),
        other: z.string().trim().max(500).optional().default(''),
      }),
    )
    .max(500),
});

export type SaveReportScopeInput = z.infer<typeof saveReportScopeSchema>;

// "Tools / Software Used" for a report — bulk-replace the whole list.
export const saveReportToolsSchema = z.object({
  tools: z
    .array(
      z.object({
        name: z.string().trim().min(1, 'Tool name is required').max(200),
        version: z.string().trim().max(100).optional().default(''),
        source: z.string().trim().max(100).optional().default(''),
      }),
    )
    .max(200),
});

export type SaveReportToolsInput = z.infer<typeof saveReportToolsSchema>;

// "Findings" rows for a report — bulk-replace the whole list. Evidence images
// are base64 data URLs, so the per-image / total size caps are generous.
export const saveReportFindingsSchema = z.object({
  findings: z
    .array(
      z.object({
        title: z.string().trim().max(500).optional().default(''),
        affectedAsset: z.string().trim().max(500).optional().default(''),
        cveCwe: z.string().trim().max(300).optional().default(''),
        cvss: z.string().trim().max(100).optional().default(''),
        severity: z.string().trim().max(50).optional().default('Medium'),
        newOrRepeat: z.string().trim().max(50).optional().default('New'),
        reference: z.string().trim().max(1000).optional().default(''),
        actionableOneLiner: z.string().trim().max(2000).optional().default(''),
        description: z.string().max(20000).optional().default(''),
        impact: z.string().max(20000).optional().default(''),
        recommendation: z.string().max(20000).optional().default(''),
        detailedRecommendation: z.string().max(20000).optional().default(''),
        pocText: z.string().max(20000).optional().default(''),
        evidenceImages: z.array(z.string().max(10_000_000)).max(30).optional().default([]),
      }),
    )
    .max(500),
});

export type SaveReportFindingsInput = z.infer<typeof saveReportFindingsSchema>;
