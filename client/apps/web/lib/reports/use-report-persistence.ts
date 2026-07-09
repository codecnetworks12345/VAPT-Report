'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { Stage1ReportData } from '@cyberops/types';
import {
  createReport,
  updateReport,
  saveReportTools,
  saveReportMethodology,
  saveReportScope,
  saveReportTeam,
  saveReportScanningPhases,
  saveReportFindings,
  type ApiReport,
  type SaveReportInput,
} from '@/lib/api/reports';

/** Every persistable section of the Stage 1 report. */
export type ReportSection =
  | 'cover'
  | 'methodology'
  | 'scope'
  | 'team'
  | 'tools'
  | 'scanning'
  | 'findings';

export const REPORT_SECTIONS: ReportSection[] = [
  'cover',
  'methodology',
  'scope',
  'team',
  'tools',
  'scanning',
  'findings',
];

export type SaveState =
  | { kind: 'idle' }
  | { kind: 'saving' }
  | { kind: 'saved' }
  | { kind: 'error'; message: string };

const IDLE: SaveState = { kind: 'idle' };

function toNum(v: number | string): number {
  const n = typeof v === 'number' ? v : parseInt(v, 10);
  return Number.isFinite(n) ? n : 0;
}

function auditTypesOf(data: Stage1ReportData): string[] {
  return data.type_of_assessment
    ? data.type_of_assessment
        .split(', ')
        .map((s) => s.trim())
        .filter(Boolean)
    : [];
}

/* ─────────── Pure payload builders (shared by every save path) ─────────── */

export function buildCoverPayload(
  projectId: string,
  data: Stage1ReportData,
  stage1Status: string,
  stage2Status: string,
): SaveReportInput {
  return {
    projectId,
    documentId: data.document_id,
    reportType: data.report_type ?? '',
    clientName: data.client.name,
    clientAddress: data.client.address || undefined,
    spocName: data.client.spoc_name || undefined,
    spocDesignation: data.client.spoc_designation || undefined,
    spocEmail: data.client.spoc_email || undefined,
    scope: data.scope || undefined,
    auditTypes: auditTypesOf(data),
    reportReleaseDate: data.report_release_date || undefined,
    releaseDate: data.release_date || undefined,
    periodStart: data.period.start || undefined,
    periodEnd: data.period.end || undefined,
    stage1Status,
    stage1Start: data.audit_timeline.stage1.start || undefined,
    stage1End: data.audit_timeline.stage1.end || undefined,
    stage1Days: toNum(data.audit_timeline.stage1.days),
    stage2Status,
    stage2Start: data.audit_timeline.stage2.start || undefined,
    stage2End: data.audit_timeline.stage2.end || undefined,
    stage2Days: toNum(data.audit_timeline.stage2.days),
  };
}

/** Returns a human-readable error if the required cover fields aren't filled. */
export function coverValidationError(data: Stage1ReportData): string | null {
  if (!data.client.name.trim()) return 'Client name is required.';
  if (!data.report_type) return 'Report type is required.';
  if (!auditTypesOf(data).length) return 'Select at least one assessment type.';
  if (!data.period.start) return 'Period start date is required.';
  if (!data.period.end) return 'Period end date is required.';
  if (!data.audit_timeline.stage1.start) return 'Stage 1 start date is required.';
  return null;
}

const mapMethodology = (d: Stage1ReportData) => ({
  summary: d.methodology.summary || undefined,
  objective: d.methodology.objective || undefined,
  approach: d.methodology.approach || undefined,
  framework: d.methodology.framework || undefined,
  activityType: d.methodology.activity_type || undefined,
  auditApproach: d.methodology.audit_approach || undefined,
  scanningIntro: d.methodology.scanning_intro || undefined,
  scanningHtml: d.methodology.scanning_html || undefined,
});

const mapTools = (d: Stage1ReportData) =>
  d.tools
    .filter((t) => t.name.trim())
    .map((t) => ({ name: t.name.trim(), version: t.version, source: t.source }));

const mapScope = (d: Stage1ReportData) =>
  d.scope_assets
    .filter((a) => a.description.trim() && a.criticality.trim())
    .map((a) => ({
      description: a.description.trim(),
      criticality: a.criticality.trim(),
      internalIp: a.internal_ip || undefined,
      url: a.url || undefined,
      publicIp: a.public_ip || undefined,
      location: a.location || undefined,
      hash: a.hash || undefined,
      version: a.version || undefined,
      other: a.other || undefined,
    }));

const mapTeam = (d: Stage1ReportData) =>
  d.team_members
    .filter((m) => m.name.trim())
    .map((m) => ({
      name: m.name.trim(),
      designation: m.designation || undefined,
      email: m.email || undefined,
      quals: m.quals || undefined,
      certInListed: m.cert_in_listed || undefined,
    }));

const mapPhases = (d: Stage1ReportData) =>
  d.scanning_phases
    .filter((p) => p.title.trim())
    .map((p) => ({
      title: p.title.trim(),
      points: p.points.map((x) => x.trim()).filter(Boolean).join('\n') || undefined,
    }));

const mapFindings = (d: Stage1ReportData) =>
  d.findings
    .filter((f) => f.title.trim())
    .map((f) => ({
      title: f.title.trim(),
      affectedAsset: f.affected_asset || undefined,
      cveCwe: f.cve_cwe || undefined,
      cvss: f.cvss || undefined,
      severity: f.severity || undefined,
      newOrRepeat: f.new_or_repeat || undefined,
      reference: f.reference || undefined,
      actionableOneLiner: f.actionable_one_liner || undefined,
      description: f.description || undefined,
      impact: f.impact || undefined,
      recommendation: f.recommendation || undefined,
      detailedRecommendation: f.detailed_recommendation || undefined,
      pocText: f.poc_text || undefined,
      evidenceImages: f.evidence_images ?? [],
    }));

/** Persist a single non-cover section against an existing report id. */
async function persistSection(section: ReportSection, reportId: string, data: Stage1ReportData) {
  switch (section) {
    case 'methodology':
      await saveReportMethodology(reportId, mapMethodology(data));
      return;
    case 'scope':
      await saveReportScope(reportId, mapScope(data));
      return;
    case 'team':
      await saveReportTeam(reportId, mapTeam(data));
      return;
    case 'tools':
      await saveReportTools(reportId, mapTools(data));
      return;
    case 'scanning':
      await saveReportScanningPhases(reportId, mapPhases(data));
      return;
    case 'findings':
      await saveReportFindings(reportId, mapFindings(data));
      return;
    case 'cover':
      return; // cover is saved via ensureReport, not here
  }
}

/* ─────────── Hook ─────────── */

/**
 * Owns the report id (shared across every section) and orchestrates saves.
 * Provides one entry point per section plus a whole-document save, each with
 * its own status so buttons can show independent spinners.
 */
export function useReportPersistence(projectId: string) {
  const reportIdKey = `cyberops:report:stage1:${projectId}:reportId`;
  const [reportId, setReportIdState] = useState<string | null>(null);
  const reportIdRef = useRef<string | null>(null);
  const [sectionState, setSectionState] = useState<Record<ReportSection, SaveState>>(() =>
    Object.fromEntries(REPORT_SECTIONS.map((s) => [s, IDLE])) as Record<ReportSection, SaveState>,
  );
  const [docState, setDocState] = useState<SaveState>(IDLE);

  // Restore a previously saved report id for this project.
  useEffect(() => {
    try {
      const id = window.localStorage.getItem(reportIdKey);
      if (id) {
        reportIdRef.current = id;
        setReportIdState(id);
      }
    } catch {
      // ignore
    }
  }, [reportIdKey]);

  const setReportId = useCallback(
    (id: string | null) => {
      reportIdRef.current = id;
      setReportIdState(id);
      try {
        if (id) window.localStorage.setItem(reportIdKey, id);
      } catch {
        // ignore
      }
    },
    [reportIdKey],
  );

  const setSection = useCallback((section: ReportSection, state: SaveState) => {
    setSectionState((prev) => ({ ...prev, [section]: state }));
  }, []);

  /** Create the report (first save) or update its cover. Returns the saved row. */
  const ensureReport = useCallback(
    async (cover: SaveReportInput): Promise<ApiReport> => {
      const current = reportIdRef.current;
      const saved = current ? await updateReport(current, cover) : await createReport(cover);
      setReportId(saved.id);
      return saved;
    },
    [setReportId],
  );

  /** Save the cover section (creates the report if it doesn't exist yet). */
  const saveCover = useCallback(
    async (
      data: Stage1ReportData,
      stage1Status: string,
      stage2Status: string,
      onDocumentId?: (id: string) => void,
    ): Promise<ApiReport | null> => {
      const invalid = coverValidationError(data);
      if (invalid) {
        setSection('cover', { kind: 'error', message: invalid });
        return null;
      }
      setSection('cover', { kind: 'saving' });
      try {
        const saved = await ensureReport(buildCoverPayload(projectId, data, stage1Status, stage2Status));
        if (saved.documentId) onDocumentId?.(saved.documentId);
        setSection('cover', { kind: 'saved' });
        return saved;
      } catch (e) {
        setSection('cover', { kind: 'error', message: e instanceof Error ? e.message : 'Save failed' });
        return null;
      }
    },
    [ensureReport, projectId, setSection],
  );

  /** Save one non-cover section. Requires the report to exist already. */
  const saveSection = useCallback(
    async (section: ReportSection, data: Stage1ReportData): Promise<void> => {
      if (section === 'cover') return;
      if (!reportIdRef.current) {
        setSection(section, {
          kind: 'error',
          message: 'Save the Cover & Document Control section first.',
        });
        return;
      }
      setSection(section, { kind: 'saving' });
      try {
        await persistSection(section, reportIdRef.current, data);
        setSection(section, { kind: 'saved' });
      } catch (e) {
        setSection(section, {
          kind: 'error',
          message: e instanceof Error ? e.message : 'Save failed',
        });
      }
    },
    [setSection],
  );

  /** Save the whole document — cover first, then every section. */
  const saveAll = useCallback(
    async (
      data: Stage1ReportData,
      stage1Status: string,
      stage2Status: string,
      onDocumentId?: (id: string) => void,
    ): Promise<void> => {
      const invalid = coverValidationError(data);
      if (invalid) {
        setDocState({ kind: 'error', message: invalid });
        setSection('cover', { kind: 'error', message: invalid });
        return;
      }
      setDocState({ kind: 'saving' });
      REPORT_SECTIONS.forEach((s) => setSection(s, { kind: 'saving' }));
      try {
        const saved = await ensureReport(
          buildCoverPayload(projectId, data, stage1Status, stage2Status),
        );
        if (saved.documentId) onDocumentId?.(saved.documentId);
        setSection('cover', { kind: 'saved' });
        for (const s of REPORT_SECTIONS) {
          if (s === 'cover') continue;
          await persistSection(s, saved.id, data);
          setSection(s, { kind: 'saved' });
        }
        setDocState({ kind: 'saved' });
      } catch (e) {
        const message = e instanceof Error ? e.message : 'Save failed';
        setDocState({ kind: 'error', message });
      }
    },
    [ensureReport, projectId, setSection],
  );

  return {
    reportId,
    setReportId,
    sectionState,
    docState,
    saveCover,
    saveSection,
    saveAll,
  };
}
