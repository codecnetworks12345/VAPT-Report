'use client';

import { use, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  FileImage,
  FileSpreadsheet,
  FileText,
  Loader2,
  RotateCcw,
  Save,
  ShieldAlert,
} from 'lucide-react';
import {
  hasCapability,
  STANDARD_SCANNING_PHASES,
  STANDARD_SCANNING_HTML,
  type Stage1Methodology,
  type Stage1ReportData,
  type Stage1ReportFinding,
} from '@cyberops/types';
import { useCurrentSession } from '@/lib/session-context';
import { useConfirm } from '@/components/ui/confirm-dialog';
import { CoverDocumentControl } from '@/components/report/cover-document-control';
import { MethodologyCard } from '@/components/report/methodology-card';
import { ScopeAssetsCard } from '@/components/report/scope-assets-card';
import { TeamCard } from '@/components/report/team-card';
import { ToolsCard } from '@/components/report/tools-card';
import { SeverityCountsCard } from '@/components/report/severity-counts-card';
import { FindingsCard, emptyFinding } from '@/components/report/findings-card';
import {
  useReportPersistence,
  type SaveState,
  type ReportSection,
} from '@/lib/reports/use-report-persistence';
import { exportReportDocx } from '@/lib/api/reports';
import { fetchProjects, type ApiProject } from '@/lib/api/projects';
import { cn } from '@/lib/utils';

/** Empty Stage 1 template for a real (non-mock) project — everything blank,
 *  ready for the user to fill in. Cover details rehydrate from any saved report. */
/** Coerce a legacy Approach value (once a string[] of bullet lines) to HTML. */
function coerceApproach(value: unknown): string {
  if (typeof value === 'string') return value;
  if (Array.isArray(value)) {
    const esc = (s: string) =>
      s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    return value
      .filter((x): x is string => typeof x === 'string' && x.trim().length > 0)
      .map((line) => `<p>${esc(line)}</p>`)
      .join('');
  }
  return '';
}

function emptyStage1ReportData(project: { code: string; name: string }): Stage1ReportData {
  return {
    client: { name: '', address: '', spoc_name: '', spoc_designation: '', spoc_email: '' },
    scope: project.name,
    type_of_assessment: '',
    report_type: 'First Audit Report',
    document_id: '',
    report_release_date: '',
    release_date: '',
    period: { start: '', end: '' },
    audit_timeline: {
      stage1: { start: '', end: '', days: 0 },
      stage2: { start: '', end: '', days: 0 },
    },
    counts: { critical: 0, high: 0, medium: 0, low: 0, info: 0 },
    scope_assets: [],
    team_members: [],
    tools: [],
    methodology: {
      summary: '',
      objective: '',
      approach: '',
      framework: '',
      activity_type: '',
      audit_approach: '',
      scanning_intro: '',
      scanning_html: STANDARD_SCANNING_HTML,
    },
    scanning_phases: STANDARD_SCANNING_PHASES.map((p) => ({ ...p, points: [...p.points] })),
    findings: [],
  };
}

interface PageProps {
  params: Promise<{ projectId: string }>;
}

type ExportFormat = 'docx' | 'pdf' | 'xlsx';
type ExportState =
  | { kind: 'idle' }
  | { kind: 'running'; format: ExportFormat }
  | { kind: 'done'; format: ExportFormat; fileName: string }
  | { kind: 'error'; format: ExportFormat; message: string };

function storageKey(projectId: string): string {
  return `cyberops:report:stage1:${projectId}:v2`;
}

export default function Stage1ReportPage({ params }: PageProps) {
  const { projectId } = use(params);
  const { session } = useCurrentSession();
  const confirm = useConfirm();
  const role = session.role;

  if (!hasCapability(role, 'report:read')) return <Forbidden />;
  const canWrite = hasCapability(role, 'report:write');

  const [realProject, setRealProject] = useState<ApiProject | null>(null);
  const [projectResolved, setProjectResolved] = useState<boolean>(false);
  const [data, setData] = useState<Stage1ReportData | undefined>(undefined);
  const [edited, setEdited] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const [exportState, setExportState] = useState<ExportState>({ kind: 'idle' });
  const [storageWarning, setStorageWarning] = useState<string | null>(null);

  // Shared report persistence (one report id across every section) + the
  // stage-status UI state the cover payload needs.
  const persistence = useReportPersistence(projectId);
  const [stage1Status, setStage1Status] = useState<'Ongoing' | 'Completed'>('Ongoing');
  const [stage2Status, setStage2Status] = useState<'Due' | 'Ongoing' | 'Completed'>('Due');

  // Resolve the project from the backend and give it a blank report template.
  useEffect(() => {
    let cancelled = false;
    fetchProjects()
      .then((ps) => {
        if (cancelled) return;
        setRealProject(ps.find((p) => p.id === projectId) ?? null);
        setProjectResolved(true);
      })
      .catch(() => {
        if (!cancelled) setProjectResolved(true);
      });
    return () => {
      cancelled = true;
    };
  }, [projectId]);

  const autoData = useMemo<Stage1ReportData | undefined>(
    () => (realProject ? emptyStage1ReportData(realProject) : undefined),
    [realProject],
  );

  // Restore any locally-saved edits for this project.
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(storageKey(projectId));
      if (raw) {
        const parsed = JSON.parse(raw) as { v: 2; data: Stage1ReportData };
        if (parsed.v === 2 && parsed.data) {
          // Backfill fields added after this report was last autosaved.
          setData({
            ...parsed.data,
            scanning_phases:
              parsed.data.scanning_phases ??
              STANDARD_SCANNING_PHASES.map((p) => ({ ...p, points: [...p.points] })),
            methodology: {
              ...parsed.data.methodology,
              summary: parsed.data.methodology?.summary ?? '',
              // Migrate legacy Approach (a string[] of bullet lines) to HTML.
              approach: coerceApproach(parsed.data.methodology?.approach),
              scanning_html: parsed.data.methodology?.scanning_html || STANDARD_SCANNING_HTML,
            },
          });
          setEdited(true);
        }
      }
    } catch {
      // ignore
    }
    setHydrated(true);
  }, [projectId]);

  // Seed from the auto-derived template once available (real projects resolve
  // async), unless local edits were restored.
  useEffect(() => {
    if (hydrated && !edited && !data && autoData) setData(autoData);
  }, [hydrated, edited, data, autoData]);

  useEffect(() => {
    if (!hydrated || !edited || !data) return;
    try {
      window.localStorage.setItem(
        storageKey(projectId),
        JSON.stringify({ v: 2, data, savedAt: new Date().toISOString() }),
      );
      setStorageWarning(null);
    } catch {
      setStorageWarning(
        'Local storage is full — image evidence is too large to autosave. Recent changes may not persist on refresh.',
      );
    }
  }, [hydrated, edited, data, projectId]);

  const projectMeta = realProject
    ? { code: realProject.code, name: realProject.name }
    : null;

  if (!projectResolved || !hydrated) return <LoadingState />;
  if (!projectMeta) return <NotFound projectId={projectId} />;
  if (!data && !autoData) return <NotEligible projectId={projectId} />;
  if (!data) return <LoadingState />;

  /* ─── Updaters ─── */
  function update<K extends keyof Stage1ReportData>(key: K, value: Stage1ReportData[K]) {
    setData((d) => (d ? { ...d, [key]: value } : d));
    setEdited(true);
  }
  function updateClient(patch: Partial<Stage1ReportData['client']>) {
    setData((d) => (d ? { ...d, client: { ...d.client, ...patch } } : d));
    setEdited(true);
  }
  function updatePeriod(patch: Partial<Stage1ReportData['period']>) {
    setData((d) => (d ? { ...d, period: { ...d.period, ...patch } } : d));
    setEdited(true);
  }
  function updateTimeline(
    stage: 'stage1' | 'stage2',
    patch: Partial<Stage1ReportData['audit_timeline']['stage1']>,
  ) {
    setData((d) =>
      d
        ? {
            ...d,
            audit_timeline: {
              ...d.audit_timeline,
              [stage]: { ...d.audit_timeline[stage], ...patch },
            },
          }
        : d,
    );
    setEdited(true);
  }
  function updateCounts(patch: Partial<Stage1ReportData['counts']>) {
    setData((d) => (d ? { ...d, counts: { ...d.counts, ...patch } } : d));
    setEdited(true);
  }
  function updateMethodology(patch: Partial<Stage1Methodology>) {
    setData((d) => (d ? { ...d, methodology: { ...d.methodology, ...patch } } : d));
    setEdited(true);
  }
  function updateFinding(idx: number, patch: Partial<Stage1ReportFinding>) {
    setData((d) => {
      if (!d) return d;
      const next = [...d.findings];
      next[idx] = { ...next[idx]!, ...patch };
      return { ...d, findings: next };
    });
    setEdited(true);
  }
  function addFinding() {
    setData((d) => (d ? { ...d, findings: [...d.findings, emptyFinding()] } : d));
    setEdited(true);
  }
  function deleteFinding(idx: number) {
    setData((d) => (d ? { ...d, findings: d.findings.filter((_, i) => i !== idx) } : d));
    setEdited(true);
  }
  function addEvidenceImage(findingIdx: number, dataUrl: string) {
    setData((d) => {
      if (!d) return d;
      const next = [...d.findings];
      const f = next[findingIdx];
      if (!f) return d;
      next[findingIdx] = { ...f, evidence_images: [...f.evidence_images, dataUrl] };
      return { ...d, findings: next };
    });
    setEdited(true);
  }
  function deleteEvidenceImage(findingIdx: number, imgIdx: number) {
    setData((d) => {
      if (!d) return d;
      const next = [...d.findings];
      const f = next[findingIdx];
      if (!f) return d;
      next[findingIdx] = {
        ...f,
        evidence_images: f.evidence_images.filter((_, i) => i !== imgIdx),
      };
      return { ...d, findings: next };
    });
    setEdited(true);
  }

  async function resetToAuto() {
    const ok = await confirm({
      title: 'Discard ALL edits?',
      description: 'The whole report form resets to auto-derived data. This cannot be undone.',
      confirmLabel: 'Discard everything',
    });
    if (!ok) return;
    setData(autoData);
    setEdited(false);
    try {
      window.localStorage.removeItem(storageKey(projectId));
    } catch {
      // ignore
    }
  }

  /* ─── Persistence (per-section + whole document) ─── */
  const syncDocId = (id: string) => {
    if (id && id !== data.document_id) update('document_id', id);
  };
  const saveCoverSection = () =>
    persistence.saveCover(data, stage1Status, stage2Status, syncDocId);
  const saveSection = (section: ReportSection) => persistence.saveSection(section, data);
  const saveDocument = () =>
    persistence.saveAll(data, stage1Status, stage2Status, syncDocId);

  // .docx uses the real backend: it fills the Word template's cover page from
  // the saved "Cover & Document Control" record (keyed by the report id the
  // CoverDocumentControl card stashed in localStorage on save).
  async function handleDocxExport() {
    let reportId: string | null = null;
    try {
      reportId = window.localStorage.getItem(`cyberops:report:stage1:${projectId}:reportId`);
    } catch {
      // ignore
    }
    if (!reportId) {
      setExportState({
        kind: 'error',
        format: 'docx',
        message: 'Save the Cover & Document Control section first, then try again.',
      });
      return;
    }
    setExportState({ kind: 'running', format: 'docx' });
    try {
      const { blob, fileName } = await exportReportDocx(reportId);
      triggerDownload(blob, fileName);
      setExportState({ kind: 'done', format: 'docx', fileName });
    } catch (err) {
      setExportState({ kind: 'error', format: 'docx', message: (err as Error).message });
    }
  }

  async function handleExport(format: ExportFormat) {
    if (!canWrite || !data) return;
    setExportState({ kind: 'running', format });
    try {
      const ext = format;
      const fileName = `First Audit Report - ${data.scope} ${data.client.name} v1.0.${ext}`;
      const url =
        format === 'docx'
          ? '/api/reports/stage1/export'
          : format === 'pdf'
            ? '/api/reports/stage1/export-pdf'
            : '/api/reports/stage1/export-xlsx';
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ data, fileName }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({ error: 'Unknown error' }));
        throw new Error(body.error ?? `HTTP ${res.status}`);
      }
      const blob = await res.blob();
      const out = extractFilename(res.headers.get('content-disposition')) ?? fileName;
      triggerDownload(blob, out);
      setExportState({ kind: 'done', format, fileName: out });
    } catch (err) {
      setExportState({ kind: 'error', format, message: (err as Error).message });
    }
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6 animate-fade-in">
      <Link
        href="/reports"
        className="inline-flex items-center gap-1.5 text-xs text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="h-3 w-3" /> All reports
      </Link>

      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
            {projectMeta.code} · Stage 1 Audit Report
          </p>
          <h1 className="flex items-center gap-2 text-3xl font-semibold tracking-tight">
            <FileText className="h-7 w-7 text-primary/80" /> First Audit Report
          </h1>
          <p className="text-sm text-muted-foreground">{projectMeta.name}</p>
          {edited && (
            <p className="inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider text-neon-amber">
              <Save className="h-2.5 w-2.5" /> edited — autosaved to this browser
            </p>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <GlobalSaveButton state={persistence.docState} onClick={saveDocument} />
          <button
            type="button"
            onClick={resetToAuto}
            className="inline-flex items-center gap-1.5 rounded-md border border-border bg-background/60 px-3 py-2 text-xs font-medium text-muted-foreground hover:text-foreground"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reset
          </button>
          <DownloadBtn
            label=".docx"
            icon={<FileText className="h-4 w-4" />}
            running={exportState.kind === 'running' && exportState.format === 'docx'}
            disabled={false}
            onClick={handleDocxExport}
          />
          <DownloadBtn
            label=".pdf"
            icon={<FileImage className="h-4 w-4" />}
            running={exportState.kind === 'running' && exportState.format === 'pdf'}
            disabled={!canWrite}
            onClick={() => handleExport('pdf')}
          />
          <DownloadBtn
            label=".xlsx"
            icon={<FileSpreadsheet className="h-4 w-4" />}
            running={exportState.kind === 'running' && exportState.format === 'xlsx'}
            disabled={!canWrite}
            onClick={() => handleExport('xlsx')}
          />
        </div>
      </header>

      {storageWarning && (
        <div className="flex items-start gap-3 rounded-md border border-neon-amber/40 bg-neon-amber/5 p-3">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-neon-amber" />
          <p className="text-xs text-muted-foreground">{storageWarning}</p>
        </div>
      )}
      {exportState.kind === 'error' && (
        <div className="flex items-start gap-3 rounded-md border border-severity-critical/40 bg-severity-critical/5 p-4">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-severity-critical" />
          <div className="text-sm">
            <p className="font-semibold text-severity-critical">
              {exportState.format.toUpperCase()} export failed
            </p>
            <p className="text-muted-foreground">{exportState.message}</p>
          </div>
        </div>
      )}
      {exportState.kind === 'done' && (
        <div className="flex items-start gap-3 rounded-md border border-neon-green/40 bg-neon-green/5 p-4">
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-neon-green" />
          <div className="text-sm">
            <p className="font-semibold text-neon-green">Downloaded ({exportState.format.toUpperCase()})</p>
            <p className="font-mono text-xs text-muted-foreground">{exportState.fileName}</p>
          </div>
        </div>
      )}

      <CoverDocumentControl
        projectId={projectId}
        data={data}
        onUpdate={update}
        onUpdateClient={updateClient}
        onUpdatePeriod={updatePeriod}
        onUpdateTimeline={updateTimeline}
        onUpdateMethodology={updateMethodology}
        reportId={persistence.reportId}
        onReportId={persistence.setReportId}
        stage1Status={stage1Status}
        stage2Status={stage2Status}
        onStage1Status={setStage1Status}
        onStage2Status={setStage2Status}
        coverSaveState={persistence.sectionState.cover}
        onSaveCover={saveCoverSection}
      />
      <MethodologyCard
        methodology={data.methodology}
        onUpdate={updateMethodology}
        saveState={persistence.sectionState.methodology}
        onSave={() => saveSection('methodology')}
      />
      <ScopeAssetsCard
        rows={data.scope_assets}
        onChange={(rows) => update('scope_assets', rows)}
        saveState={persistence.sectionState.scope}
        onSave={() => saveSection('scope')}
      />
      <TeamCard
        rows={data.team_members}
        onChange={(rows) => update('team_members', rows)}
        saveState={persistence.sectionState.team}
        onSave={() => saveSection('team')}
      />
      <ToolsCard
        rows={data.tools}
        onChange={(rows) => update('tools', rows)}
        saveState={persistence.sectionState.tools}
        onSave={() => saveSection('tools')}
      />
      <SeverityCountsCard counts={data.counts} onChange={updateCounts} />
      <FindingsCard
        findings={data.findings}
        onUpdate={updateFinding}
        onAdd={addFinding}
        onDelete={deleteFinding}
        onAddImage={addEvidenceImage}
        onDeleteImage={deleteEvidenceImage}
        saveState={persistence.sectionState.findings}
        onSave={() => saveSection('findings')}
      />
    </div>
  );
}

/* ─────────── Download button ─────────── */

function DownloadBtn({
  label,
  icon,
  running,
  disabled,
  onClick,
}: {
  label: string;
  icon: React.ReactNode;
  running: boolean;
  disabled: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled || running}
      className={cn(
        'inline-flex items-center gap-1.5 rounded-md border px-3 py-2 text-sm font-medium transition-colors',
        disabled || running
          ? 'border-border bg-card/60 text-muted-foreground opacity-60'
          : 'border-primary/40 bg-primary/10 text-primary hover:bg-primary/15',
      )}
    >
      {running ? <Loader2 className="h-4 w-4 animate-spin" /> : icon}
      {label}
    </button>
  );
}

/* ─────────── Global save control ─────────── */

function GlobalSaveButton({ state, onClick }: { state: SaveState; onClick: () => void }) {
  const saving = state.kind === 'saving';
  return (
    <div className="flex items-center gap-2">
      {state.kind === 'error' && (
        <span
          title={state.message}
          className="max-w-[220px] truncate font-mono text-[10px] uppercase tracking-wider text-severity-critical"
        >
          {state.message}
        </span>
      )}
      {state.kind === 'saved' && (
        <span className="inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider text-neon-green">
          <CheckCircle2 className="h-3 w-3" /> All saved
        </span>
      )}
      <button
        type="button"
        onClick={onClick}
        disabled={saving}
        className="inline-flex items-center gap-1.5 rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground shadow-sm transition-colors hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
        Save document
      </button>
    </div>
  );
}

/* ─────────── Helpers ─────────── */

function extractFilename(cd: string | null): string | undefined {
  if (!cd) return undefined;
  const m = /filename="?([^"]+)"?/i.exec(cd);
  return m?.[1];
}

function triggerDownload(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = fileName;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}

/* ─────────── Error states ─────────── */

function Forbidden() {
  return (
    <div className="mx-auto max-w-2xl">
      <section className="flex items-start gap-3 rounded-lg border border-severity-critical/40 bg-severity-critical/5 p-6">
        <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-severity-critical" />
        <div className="space-y-1 text-sm">
          <p className="font-semibold text-severity-critical">Access restricted</p>
          <p className="text-muted-foreground">Your role doesn&apos;t hold <code className="font-mono">report:read</code>.</p>
        </div>
      </section>
    </div>
  );
}
function LoadingState() {
  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <Link
        href="/reports"
        className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-3 w-3" /> All reports
      </Link>
      <section className="flex items-center gap-3 rounded-lg border border-border bg-card/60 p-6">
        <Loader2 className="h-5 w-5 animate-spin text-primary" />
        <p className="text-sm text-muted-foreground">Loading report…</p>
      </section>
    </div>
  );
}

function NotFound({ projectId }: { projectId: string }) {
  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <Link href="/reports" className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-3 w-3" /> All reports
      </Link>
      <section className="rounded-lg border border-border bg-card/60 p-6">
        <p className="font-semibold">Project not found</p>
        <p className="mt-1 text-sm text-muted-foreground">No project with id <code className="font-mono">{projectId}</code>.</p>
      </section>
    </div>
  );
}
function NotEligible({ projectId }: { projectId: string }) {
  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <Link href="/reports" className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-3 w-3" /> All reports
      </Link>
      <section className="rounded-lg border border-border bg-card/60 p-6">
        <p className="font-semibold">No Stage 1 assessment yet</p>
        <p className="mt-1 text-sm text-muted-foreground">
          Project <code className="font-mono">{projectId}</code> hasn&apos;t reached Stage 1.
        </p>
      </section>
    </div>
  );
}
