'use client';

import { useEffect, useState } from 'react';
import type { Stage1Methodology, Stage1ReportData, Stage1ReportFinding, Stage1Tool } from '@cyberops/types';
import { DateField } from '@/components/ui/date-field';
import { SectionSaveButton } from '@/components/report/section-save-button';
import { fetchReportByProject, type ApiReport } from '@/lib/api/reports';
import type { SaveState } from '@/lib/reports/use-report-persistence';
import { fetchAssessmentTypes } from '@/lib/api/assessment-types';
import { fetchAssessmentDetails, type ApiAssessmentDetail } from '@/lib/api/assessment-details';
import { fetchAssessmentTools, type ApiAssessmentTool } from '@/lib/api/assessment-tools';
import { fetchReportTypes } from '@/lib/api/report-types';
import { cn } from '@/lib/utils';

/* ─────────── Option vocabularies ─────────── */

export const STAGE1_STATUS_OPTIONS = ['Ongoing', 'Completed'] as const;
type Stage1Status = (typeof STAGE1_STATUS_OPTIONS)[number];

export const STAGE2_STATUS_OPTIONS = ['Due', 'Ongoing', 'Completed'] as const;
type Stage2Status = (typeof STAGE2_STATUS_OPTIONS)[number];

/* ─────────── Date / value helpers ─────────── */

function generateDocumentId(date = new Date()): string {
  const dd = String(date.getDate()).padStart(2, '0');
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const yyyy = date.getFullYear();
  return `CNPL-${dd}${mm}${yyyy}`;
}

/** "2026-05-28" → "28.05.2026" (report data stores DD.MM.YYYY). */
function isoToDmy(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso.trim());
  return m ? `${m[3]}.${m[2]}.${m[1]}` : '';
}

/** "28.05.2026" → "2026-05-28" (DateField needs YYYY-MM-DD). */
function dmyToIso(dmy: string): string {
  const m = /^(\d{2})\.(\d{2})\.(\d{4})$/.exec((dmy ?? '').trim());
  return m ? `${m[3]}-${m[2]}-${m[1]}` : '';
}

/** Inclusive day count between two YYYY-MM-DD dates (same start/end = 1 day). */
function durationDays(startIso: string, endIso: string): number {
  if (!startIso || !endIso) return 0;
  const s = new Date(startIso).getTime();
  const e = new Date(endIso).getTime();
  if (Number.isNaN(s) || Number.isNaN(e) || e < s) return 0;
  return Math.floor((e - s) / 86_400_000) + 1;
}

function toNum(v: number | string): number {
  const n = typeof v === 'number' ? v : parseInt(v, 10);
  return Number.isFinite(n) ? n : 0;
}

/* ─────────── Component ─────────── */

/**
 * Fill `{Client Name}` / `[Scope]`-style placeholders in catalog boilerplate
 * with the cover's values so the editor shows the real text. A still-blank
 * value keeps its placeholder — the server fills those at export time.
 */
function fillCatalogPlaceholders(text: string, clientName: string, scope: string): string {
  return text
    .replace(/[{[]\s*client[\s_]*name\s*[}\]]/gi, (m) => clientName.trim() || m)
    .replace(/[{[]\s*scope\s*[}\]]/gi, (m) => scope.trim() || m);
}

/**
 * Flatten a rich-text (HTML) value from the Assessment-details catalog to plain
 * text — block boundaries and <br> become newlines. Used to fill the report's
 * plain Summary/Objective fields (which the .docx prints as plain text).
 */
function htmlToPlainText(html: string): string {
  if (!html) return '';
  if (typeof window === 'undefined') return html.replace(/<[^>]+>/g, '');
  let doc: Document;
  try {
    doc = new DOMParser().parseFromString(html, 'text/html');
  } catch {
    return html.replace(/<[^>]+>/g, '');
  }
  doc.querySelectorAll('br').forEach((br) => br.replaceWith('\n'));
  doc
    .querySelectorAll('p, div, li, h1, h2, h3, h4, h5, h6')
    .forEach((el) => el.append('\n'));
  return (doc.body.textContent ?? '').replace(/\n{3,}/g, '\n\n').trim();
}

interface CoverDocumentControlProps {
  projectId: string;
  data: Stage1ReportData;
  onUpdate: <K extends keyof Stage1ReportData>(key: K, value: Stage1ReportData[K]) => void;
  onUpdateClient: (patch: Partial<Stage1ReportData['client']>) => void;
  onUpdatePeriod: (patch: Partial<Stage1ReportData['period']>) => void;
  onUpdateTimeline: (
    stage: 'stage1' | 'stage2',
    patch: Partial<Stage1ReportData['audit_timeline']['stage1']>,
  ) => void;
  /** Auto-fills Objective + Approach when an assessment type is selected. */
  onUpdateMethodology: (patch: Partial<Stage1Methodology>) => void;
  // ── Persistence (owned by the page's useReportPersistence hook) ──
  reportId: string | null;
  onReportId: (id: string) => void;
  stage1Status: Stage1Status;
  stage2Status: Stage2Status;
  onStage1Status: (s: Stage1Status) => void;
  onStage2Status: (s: Stage2Status) => void;
  coverSaveState: SaveState;
  /** Saves just the cover section (creates the report on first save). */
  onSaveCover: () => void;
}

export function CoverDocumentControl({
  projectId,
  data,
  onUpdate,
  onUpdateClient,
  onUpdatePeriod,
  onUpdateTimeline,
  onUpdateMethodology,
  reportId,
  onReportId,
  stage1Status,
  stage2Status,
  onStage1Status,
  onStage2Status,
  coverSaveState,
  onSaveCover,
}: CoverDocumentControlProps) {
  // "Type of Audit / Assessment" options come from the saved Assessment
  // types (DB); empty until the catalog loads.
  const [typeOptions, setTypeOptions] = useState<string[]>([]);
  // "Type of Audit Report" options come from the managed Report Types
  // catalog (Assessment Details screen); empty until the catalog loads.
  const [reportTypeOptions, setReportTypeOptions] = useState<string[]>([]);
  const [detailByType, setDetailByType] = useState<Record<string, ApiAssessmentDetail>>({});
  // Saved tools per assessment-type name — appended to the report's Tools
  // section when that type is selected.
  const [toolsByType, setToolsByType] = useState<Record<string, ApiAssessmentTool[]>>({});

  useEffect(() => {
    let cancelled = false;
    fetchReportTypes()
      .then((rts) => {
        if (!cancelled) setReportTypeOptions(rts.map((r) => r.name));
      })
      .catch(() => {
        // backend unavailable — leave the list empty
      });
    Promise.all([fetchAssessmentTypes(), fetchAssessmentDetails(), fetchAssessmentTools()])
      .then(([types, details, tools]) => {
        if (cancelled) return;
        setTypeOptions(types.map((t) => t.name));
        const detailMap: Record<string, ApiAssessmentDetail> = {};
        for (const d of details) detailMap[d.assessmentType.name] = d;
        setDetailByType(detailMap);
        const toolMap: Record<string, ApiAssessmentTool[]> = {};
        for (const t of tools) (toolMap[t.assessmentType.name] ??= []).push(t);
        for (const k of Object.keys(toolMap))
          toolMap[k]!.sort((a, b) => a.sortOrder - b.sortOrder);
        setToolsByType(toolMap);
      })
      .catch(() => {
        // backend unavailable — leave the lists empty
      });
    return () => {
      cancelled = true;
    };
  }, []);
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const touch = (key: string) => setTouched((t) => ({ ...t, [key]: true }));

  // The report id is owned by the page's persistence hook. We only read the
  // localStorage cache here to decide whether to fetch-and-hydrate on mount.
  const reportIdKey = `cyberops:report:stage1:${projectId}:reportId`;

  // Push a saved (project-mapped) report's fields back into the form.
  function hydrateFromReport(r: ApiReport) {
    if (r.documentId) onUpdate('document_id', r.documentId);
    onUpdate('report_type', r.reportType ?? '');
    if (r.scope != null) onUpdate('scope', r.scope);
    if (r.auditTypes.length) onUpdate('type_of_assessment', r.auditTypes.join(', '));
    if (r.reportReleaseDate != null) onUpdate('report_release_date', r.reportReleaseDate);
    if (r.releaseDate != null) onUpdate('release_date', r.releaseDate);
    onUpdateClient({
      name: r.clientName ?? '',
      address: r.clientAddress ?? '',
      spoc_name: r.spocName ?? '',
      spoc_designation: r.spocDesignation ?? '',
      spoc_email: r.spocEmail ?? '',
    });
    onUpdatePeriod({ start: r.periodStart ?? '', end: r.periodEnd ?? '' });
    onUpdateTimeline('stage1', {
      start: r.stage1Start ?? '',
      end: r.stage1End ?? '',
      days: r.stage1Days ?? 0,
    });
    onUpdateTimeline('stage2', {
      start: r.stage2Start ?? '',
      end: r.stage2End ?? '',
      days: r.stage2Days ?? 0,
    });
    if (r.methodology) {
      const m = r.methodology;
      onUpdateMethodology({
        summary: m.summary ?? '',
        objective: m.objective ?? '',
        approach: m.approach ?? '',
        framework: m.framework ?? '',
        activity_type: m.activityType ?? '',
        audit_approach: m.auditApproach ?? '',
        scanning_intro: m.scanningIntro ?? '',
        ...(m.scanningHtml ? { scanning_html: m.scanningHtml } : {}),
      });
    }
    // Restore the report's saved Tools / Software Used list.
    if (r.tools) {
      onUpdate(
        'tools',
        r.tools.map((t) => ({ name: t.name, version: t.version ?? '', source: t.source })),
      );
    }
    // Restore the report's saved Engagement Scope assets.
    if (r.scopeAssets) {
      onUpdate(
        'scope_assets',
        r.scopeAssets.map((a) => ({
          description: a.description,
          criticality: a.criticality,
          internal_ip: a.internalIp ?? '',
          url: a.url ?? '',
          public_ip: a.publicIp ?? '',
          location: a.location ?? '',
          hash: a.hash ?? '',
          version: a.version ?? '',
          other: a.other ?? '',
        })),
      );
    }
    // Restore the report's saved Auditing team members.
    if (r.teamMembers) {
      onUpdate(
        'team_members',
        r.teamMembers.map((m) => ({
          name: m.name,
          designation: m.designation ?? '',
          email: m.email ?? '',
          quals: m.quals ?? '',
          cert_in_listed: m.certInListed ?? 'No',
        })),
      );
    }
    // Restore the report's saved Scanning Methodology phases.
    if (r.scanningPhases && r.scanningPhases.length) {
      onUpdate(
        'scanning_phases',
        r.scanningPhases.map((p) => ({
          title: p.title,
          points: p.points ? p.points.split('\n') : [],
        })),
      );
    }
    // Restore the report's saved Findings.
    if (r.findings) {
      onUpdate(
        'findings',
        r.findings.map(
          (f): Stage1ReportFinding => ({
            title: f.title ?? '',
            affected_asset: f.affectedAsset ?? '',
            cve_cwe: f.cveCwe ?? '',
            cvss: f.cvss ?? '',
            severity: f.severity ?? 'Medium',
            new_or_repeat: f.newOrRepeat ?? 'New',
            reference: f.reference ?? '',
            actionable_one_liner: f.actionableOneLiner ?? '',
            description: f.description ?? '',
            impact: f.impact ?? '',
            recommendation: f.recommendation ?? '',
            detailed_recommendation: f.detailedRecommendation ?? '',
            poc_text: f.pocText ?? '',
            evidence_images: f.evidenceImages ?? [],
          }),
        ),
      );
    }
  }

  useEffect(() => {
    let cancelled = false;
    let existingId: string | null = null;
    try {
      existingId = window.localStorage.getItem(reportIdKey);
    } catch {
      // ignore
    }
    if (existingId) {
      // Local edits exist for this project — they're authoritative.
      onReportId(existingId);
      return;
    }
    // No local record yet — fetch the project's saved report of this type (if
    // any) so the form re-hydrates with the correct, project-mapped details.
    fetchReportByProject(projectId, data.report_type || 'First Audit Report')
      .then((r) => {
        if (cancelled || !r) return;
        onReportId(r.id);
        hydrateFromReport(r);
      })
      .catch(() => {
        // no saved report / backend unreachable — keep the auto-derived form
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reportIdKey, projectId]);

  // Show a preview Document ID (CNPL-DDMMYYYY) until the report is saved — the
  // server then assigns the authoritative daily-sequenced id (CNPL-DDMMYYYY-NNN).
  // Accept the sequenced form too so a saved id survives reloads unchanged.
  useEffect(() => {
    if (!/^CNPL-\d{8}(-\d{3})?$/.test(data.document_id)) {
      onUpdate('document_id', generateDocumentId());
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const auditTypes = data.type_of_assessment
    ? data.type_of_assessment
        .split(', ')
        .map((s) => s.trim())
        .filter(Boolean)
    : [];

  const s1Start = dmyToIso(data.audit_timeline.stage1.start);
  const s1End = dmyToIso(data.audit_timeline.stage1.end);
  const s2Start = dmyToIso(data.audit_timeline.stage2.start);
  const s2End = dmyToIso(data.audit_timeline.stage2.end);

  const stage1Complete = stage1Status === 'Completed';
  const stage2Disabled = !stage1Complete;

  const totalDays =
    toNum(data.audit_timeline.stage1.days) + toNum(data.audit_timeline.stage2.days);

  const errors: Record<string, string> = {
    clientName: data.client.name.trim() ? '' : 'Required',
    auditTypes: auditTypes.length ? '' : 'Select at least one type',
    reportType: data.report_type ? '' : 'Required',
    periodStart: data.period.start ? '' : 'Required',
    periodEnd: data.period.end ? '' : 'Required',
    stage1Start: data.audit_timeline.stage1.start ? '' : 'Required',
  };
  const err = (key: string) => (touched[key] ? errors[key] : '');

  /* ── timeline / period setters with auto day-count + clamping ── */

  function setStageStart(stage: 'stage1' | 'stage2', iso: string) {
    const endIso = dmyToIso(data.audit_timeline[stage].end);
    const clampedEnd = endIso && iso && endIso < iso ? iso : endIso;
    const patch: Partial<Stage1ReportData['audit_timeline']['stage1']> = {
      start: isoToDmy(iso),
      days: durationDays(iso, clampedEnd),
    };
    if (clampedEnd !== endIso) patch.end = isoToDmy(clampedEnd);
    onUpdateTimeline(stage, patch);
  }

  function setStageEnd(stage: 'stage1' | 'stage2', iso: string) {
    const startIso = dmyToIso(data.audit_timeline[stage].start);
    onUpdateTimeline(stage, { end: isoToDmy(iso), days: durationDays(startIso, iso) });
  }

  function setPeriodStart(iso: string) {
    const endIso = dmyToIso(data.period.end);
    const patch: Partial<Stage1ReportData['period']> = { start: isoToDmy(iso) };
    if (endIso && iso && endIso < iso) patch.end = isoToDmy(iso);
    onUpdatePeriod(patch);
  }

  // Mark required fields touched (so inline errors show) then save the cover.
  function handleSaveCover() {
    setTouched((t) => ({
      ...t,
      clientName: true,
      reportType: true,
      auditTypes: true,
      periodStart: true,
      periodEnd: true,
      stage1Start: true,
    }));
    onSaveCover();
  }

  return (
    <details className="rounded-lg border border-border bg-card/60 p-6 backdrop-blur" open>
      <summary className="cursor-pointer text-sm font-semibold">Cover &amp; Document Control</summary>

      <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
        <Field label="Client name" required error={err('clientName')}>
          <input
            type="text"
            value={data.client.name}
            onChange={(e) => onUpdateClient({ name: e.target.value })}
            onBlur={() => touch('clientName')}
            className={inputClass}
          />
        </Field>
        <Field label="Client address">
          <input
            type="text"
            value={data.client.address}
            onChange={(e) => onUpdateClient({ address: e.target.value })}
            className={inputClass}
          />
        </Field>
        <Field label="SPOC name">
          <input
            type="text"
            value={data.client.spoc_name}
            onChange={(e) => onUpdateClient({ spoc_name: e.target.value })}
            className={inputClass}
          />
        </Field>
        <Field label="SPOC designation">
          <input
            type="text"
            value={data.client.spoc_designation}
            onChange={(e) => onUpdateClient({ spoc_designation: e.target.value })}
            className={inputClass}
          />
        </Field>
        <Field label="SPOC email">
          <input
            type="text"
            value={data.client.spoc_email}
            onChange={(e) => onUpdateClient({ spoc_email: e.target.value })}
            className={inputClass}
          />
        </Field>

        <Field label="Document ID" hint="auto-generated · CNPL-DDMMYYYY-NNN on save">
          <input
            type="text"
            value={data.document_id}
            readOnly
            className={cn(inputClass, 'cursor-default bg-secondary/30 font-mono tabular-nums')}
          />
        </Field>

        <Field label="Scope">
          <input
            type="text"
            value={data.scope}
            onChange={(e) => onUpdate('scope', e.target.value)}
            className={inputClass}
          />
        </Field>

        <Field
          label="Type of Audit / Assessment"
          required
          error={err('auditTypes')}
          hint="from Assessment types — selecting one fills the Objective, Approach & Methodology section below"
        >
          <select
            value={auditTypes[0] ?? ''}
            onChange={(e) => {
              // Single-select: model the choice as a one-element list and diff
              // against the previous selection (one added, one removed).
              const v = e.target.value ? [e.target.value] : [];
              const added = v.find((x) => !auditTypes.includes(x));
              const removed = auditTypes.find((x) => !v.includes(x));
              const toolKey = (name: string, version: string | null | undefined) =>
                `${name}|${version ?? ''}`.toLowerCase();

              onUpdate('type_of_assessment', v.join(', '));
              touch('auditTypes');

              // Selecting a type: fill the whole "Objective, Approach &
              // Methodology" section from the saved Assessment details (with the
              // cover's client & scope substituted in) and append its tools.
              // Summary/Objective/Approach are plain in the report, so the
              // catalog's rich text is flattened; the four Methodology fields
              // are rich (HTML) and carry over as-is.
              if (added) {
                const detail = detailByType[added];
                const fill = (t: string | null | undefined) =>
                  fillCatalogPlaceholders(t ?? '', data.client.name, data.scope);
                // Always refill from the selected type — clear the fields when it
                // has no saved details, so the previous type's values don't linger.
                onUpdateMethodology({
                  summary: detail ? htmlToPlainText(fill(detail.summary)) : '',
                  objective: detail ? htmlToPlainText(fill(detail.objective)) : '',
                  approach: detail ? fill(detail.approach) : '',
                  framework: detail ? fill(detail.framework) : '',
                  activity_type: detail ? fill(detail.activityType) : '',
                  audit_approach: detail ? fill(detail.auditApproach) : '',
                  scanning_html: detail ? fill(detail.scanningHtml) : '',
                });
                const mapped = toolsByType[added] ?? [];
                if (mapped.length) {
                  const seen = new Set(data.tools.map((t) => toolKey(t.name, t.version)));
                  const toAppend: Stage1Tool[] = [];
                  for (const t of mapped) {
                    const key = toolKey(t.name, t.version);
                    if (!seen.has(key)) {
                      seen.add(key);
                      toAppend.push({ name: t.name, version: t.version ?? '', source: t.source });
                    }
                  }
                  if (toAppend.length) onUpdate('tools', [...data.tools, ...toAppend]);
                }
              }

              // Unselecting a type: remove the tools it had contributed — but keep
              // any that another still-selected type also provides, and never touch
              // manually added/edited rows (those won't match a mapped tool).
              if (removed) {
                const removedTools = toolsByType[removed] ?? [];
                if (removedTools.length) {
                  const removedKeys = new Set(removedTools.map((t) => toolKey(t.name, t.version)));
                  const stillKeys = new Set<string>();
                  for (const name of v)
                    for (const t of toolsByType[name] ?? [])
                      stillKeys.add(toolKey(t.name, t.version));
                  const next = data.tools.filter((t) => {
                    const key = toolKey(t.name, t.version);
                    return !removedKeys.has(key) || stillKeys.has(key);
                  });
                  if (next.length !== data.tools.length) onUpdate('tools', next);
                }
              }
            }}
            onBlur={() => touch('auditTypes')}
            className={inputClass}
          >
            <option value="" disabled>
              Select type of assessment…
            </option>
            {typeOptions.map((o) => (
              <option key={o} value={o}>
                {o}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Type of Audit Report" required error={err('reportType')}>
          <select
            value={data.report_type ?? ''}
            onChange={(e) => onUpdate('report_type', e.target.value)}
            onBlur={() => touch('reportType')}
            className={inputClass}
          >
            <option value="" disabled>
              Select report type…
            </option>
            {reportTypeOptions.map((o) => (
              <option key={o} value={o}>
                {o}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Report release date">
          <DateField
            value={dmyToIso(data.report_release_date)}
            onChange={(v) => onUpdate('report_release_date', isoToDmy(v))}
            aria-label="Report release date"
          />
        </Field>
        <Field label="Release date">
          <DateField
            value={dmyToIso(data.release_date)}
            onChange={(v) => onUpdate('release_date', isoToDmy(v))}
            aria-label="Release date"
          />
        </Field>

        <Field label="Period Start Date" required error={err('periodStart')}>
          <DateField
            value={dmyToIso(data.period.start)}
            onChange={(v) => {
              setPeriodStart(v);
              touch('periodStart');
            }}
            onBlur={() => touch('periodStart')}
            aria-label="Period start date"
          />
        </Field>
        <Field label="Period End Date" required error={err('periodEnd')}>
          <DateField
            value={dmyToIso(data.period.end)}
            onChange={(v) => {
              onUpdatePeriod({ end: isoToDmy(v) });
              touch('periodEnd');
            }}
            onBlur={() => touch('periodEnd')}
            min={dmyToIso(data.period.start) || undefined}
            aria-label="Period end date"
          />
        </Field>
      </div>

      {/* Audit timeline — same table design, with date pickers + Stage 2 gating */}
      <div className="mt-5">
        <p className="mb-2 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
          Audit timeline
        </p>
        <div className="overflow-hidden rounded-md border border-border/70">
          <table className="w-full text-sm">
            <thead className="bg-secondary/30 text-left">
              <tr className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                <th className="px-3 py-2 font-medium">Details</th>
                <th className="px-3 py-2 font-medium">Stage 1 (First Audit)</th>
                <th className="px-3 py-2 font-medium">Stage 2 (Follow Up)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              <tr>
                <td className="px-3 py-2 text-sm font-medium text-foreground/90">Start Date</td>
                <td className="px-3 py-1.5">
                  <DateField
                    value={s1Start}
                    onChange={(v) => {
                      setStageStart('stage1', v);
                      touch('stage1Start');
                    }}
                    onBlur={() => touch('stage1Start')}
                    aria-label="Stage 1 start date"
                  />
                  {err('stage1Start') && <RowError>{err('stage1Start')}</RowError>}
                </td>
                <td className="px-3 py-1.5">
                  <DateField
                    value={s2Start}
                    disabled={stage2Disabled}
                    min={s1End || undefined}
                    onChange={(v) => setStageStart('stage2', v)}
                    aria-label="Stage 2 start date"
                  />
                </td>
              </tr>
              <tr>
                <td className="px-3 py-2 text-sm font-medium text-foreground/90">End Date</td>
                <td className="px-3 py-1.5">
                  <DateField
                    value={s1End}
                    min={s1Start || undefined}
                    onChange={(v) => setStageEnd('stage1', v)}
                    aria-label="Stage 1 end date"
                  />
                </td>
                <td className="px-3 py-1.5">
                  <DateField
                    value={s2End}
                    disabled={stage2Disabled}
                    min={s2Start || s1End || undefined}
                    onChange={(v) => setStageEnd('stage2', v)}
                    aria-label="Stage 2 end date"
                  />
                </td>
              </tr>
              <tr>
                <td className="px-3 py-2 text-sm font-medium text-foreground/90">Status</td>
                <td className="px-3 py-1.5">
                  <select
                    value={stage1Status}
                    onChange={(e) => onStage1Status(e.target.value as Stage1Status)}
                    className={inputClass}
                  >
                    {STAGE1_STATUS_OPTIONS.map((o) => (
                      <option key={o} value={o}>
                        {o}
                      </option>
                    ))}
                  </select>
                </td>
                <td className="px-3 py-1.5">
                  <select
                    value={stage2Status}
                    disabled={stage2Disabled}
                    onChange={(e) => onStage2Status(e.target.value as Stage2Status)}
                    className={inputClass}
                  >
                    {STAGE2_STATUS_OPTIONS.map((o) => (
                      <option key={o} value={o}>
                        {o}
                      </option>
                    ))}
                  </select>
                </td>
              </tr>
              <tr>
                <td className="px-3 py-2 text-sm font-medium text-foreground/90">
                  Assessment Time (days)
                </td>
                <td className="px-3 py-2 font-mono text-sm tabular-nums text-foreground/90">
                  {toNum(data.audit_timeline.stage1.days)}
                </td>
                <td className="px-3 py-2 font-mono text-sm tabular-nums text-foreground/90">
                  {stage2Disabled ? '—' : toNum(data.audit_timeline.stage2.days)}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        {stage2Disabled && (
          <p className="mt-1 font-mono text-[10px] uppercase tracking-wider text-muted-foreground/70">
            Stage 2 unlocks once Stage 1 status is set to Completed.
          </p>
        )}
        <p className="mt-3 text-sm text-foreground/90">
          Total assessment time:{' '}
          <span className="font-mono font-semibold tabular-nums">{totalDays}</span>{' '}
          {totalDays === 1 ? 'day' : 'days'}
        </p>
      </div>

      {/* Save just the cover section */}
      <div className="mt-6 flex items-center justify-end gap-3 border-t border-border/60 pt-4">
        <SectionSaveButton
          state={coverSaveState}
          onClick={handleSaveCover}
          label={reportId ? 'Save cover' : 'Save cover & create report'}
        />
      </div>
    </details>
  );
}

/* ─────────── Field primitives (same design as the original card) ─────────── */

const inputClass =
  'w-full rounded-md border border-border bg-background/60 px-3 py-1.5 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary';

function Field({
  label,
  required,
  error,
  hint,
  children,
}: {
  label: string;
  required?: boolean;
  error?: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="block">
      <span className="mb-1 flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
        {label}
        {required && <span className="text-severity-critical">*</span>}
      </span>
      {children}
      {error ? (
        <p className="mt-1 font-mono text-[10px] uppercase tracking-wider text-severity-critical">
          {error}
        </p>
      ) : hint ? (
        <p className="mt-1 font-mono text-[10px] uppercase tracking-wider text-muted-foreground/70">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

function RowError({ children }: { children: React.ReactNode }) {
  return (
    <p className="mt-1 font-mono text-[10px] uppercase tracking-wider text-severity-critical">
      {children}
    </p>
  );
}
