'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  FileSpreadsheet,
  Info,
  Plus,
  RotateCcw,
  Save,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import {
  CERT_IN_CERTIFICATIONS,
  hasCapability,
  type CertInCertification,
  type CertInSheet2Row,
  type CertInSheet3Row,
  type CertInSheet4Row,
  type Severity,
} from '@cyberops/types';
import { useCurrentSession } from '@/lib/session-context';
import { useConfirm } from '@/components/ui/confirm-dialog';
import {
  defaultReportingPeriod,
  toSheet2Rows,
  toSheet3Rows,
  toSheet4Rows,
} from '@/lib/cert-in/mappers';
import {
  CERT_IN_AUDIT_REPORT_TYPES,
  CERT_IN_AUDIT_TYPES,
  COMPLIANCE_YES_NO_NA,
  ORG_CATEGORIES,
  REASONS_FOR_AUDIT,
  SECTORS,
  STATES_UT,
} from '@/lib/cert-in/vocab';
import { cn } from '@/lib/utils';

/* ─────────────────── Persisted state ─────────────────── */

const STORAGE_KEY = 'cyberops:cert-in-metadata:v1';

interface SavedState {
  v: 1;
  periodStart: string; // YYYY-MM-DD (local-date input format)
  periodEnd: string;
  sheet2?: CertInSheet2Row[];
  sheet3?: CertInSheet3Row[];
  sheet4?: CertInSheet4Row[];
  savedAt?: string;
}

function toIsoDateInput(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function parseDate(s: string, edge: 'start' | 'end'): Date | undefined {
  if (!s) return undefined;
  const [y, m, d] = s.split('-').map((p) => Number.parseInt(p, 10));
  if (!y || !m || !d) return undefined;
  return edge === 'start'
    ? new Date(y, m - 1, d, 0, 0, 0, 0)
    : new Date(y, m - 1, d, 23, 59, 59, 999);
}

/* ─────────────────── Page ─────────────────── */

const SEVERITIES: Severity[] = ['Critical', 'High', 'Medium', 'Low', 'Informational'];

export default function MetadataPage() {
  const { session } = useCurrentSession();
  const confirm = useConfirm();
  const role = session.role;

  if (!hasCapability(role, 'metadata:read')) return <Forbidden />;
  const canWrite = hasCapability(role, 'metadata:export');

  const defaults = useMemo(() => defaultReportingPeriod(new Date()), []);
  const [startDate, setStartDate] = useState(toIsoDateInput(defaults.start));
  const [endDate, setEndDate] = useState(toIsoDateInput(defaults.end));

  // Sheet state — undefined = "use auto-derived from current period".
  const [sheet2, setSheet2] = useState<CertInSheet2Row[] | undefined>(undefined);
  const [sheet3, setSheet3] = useState<CertInSheet3Row[] | undefined>(undefined);
  const [sheet4, setSheet4] = useState<CertInSheet4Row[] | undefined>(undefined);
  const [hydrated, setHydrated] = useState(false);
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const [activeSheet, setActiveSheet] = useState<'sheet2' | 'sheet3' | 'sheet4'>('sheet2');

  // Hydrate from localStorage on mount.
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as SavedState;
        if (parsed.v === 1) {
          if (parsed.periodStart) setStartDate(parsed.periodStart);
          if (parsed.periodEnd) setEndDate(parsed.periodEnd);
          if (parsed.sheet2) setSheet2(parsed.sheet2);
          if (parsed.sheet3) setSheet3(parsed.sheet3);
          if (parsed.sheet4) setSheet4(parsed.sheet4);
          if (parsed.savedAt) setSavedAt(parsed.savedAt);
        }
      }
    } catch {
      // ignore corrupt state
    }
    setHydrated(true);
  }, []);

  const startObj = useMemo(() => parseDate(startDate, 'start'), [startDate]);
  const endObj = useMemo(() => parseDate(endDate, 'end'), [endDate]);
  const rangeValid = startObj && endObj && startObj <= endObj;

  const autoSheet2 = useMemo(
    () => (rangeValid && startObj && endObj ? toSheet2Rows(startObj, endObj) : []),
    [rangeValid, startObj, endObj],
  );
  const autoSheet3 = useMemo(
    () => (rangeValid && startObj && endObj ? toSheet3Rows(startObj, endObj) : []),
    [rangeValid, startObj, endObj],
  );
  const autoSheet4 = useMemo(() => toSheet4Rows(), []);

  const effectiveSheet2 = sheet2 ?? autoSheet2;
  const effectiveSheet3 = sheet3 ?? autoSheet3;
  const effectiveSheet4 = sheet4 ?? autoSheet4;

  // Persist whenever anything changes (only after hydration).
  useEffect(() => {
    if (!hydrated) return;
    const now = new Date().toISOString();
    const payload: SavedState = {
      v: 1,
      periodStart: startDate,
      periodEnd: endDate,
      sheet2,
      sheet3,
      sheet4,
      savedAt: now,
    };
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
      setSavedAt(now);
    } catch {
      // ignore quota
    }
  }, [hydrated, startDate, endDate, sheet2, sheet3, sheet4]);

  async function clearAll() {
    const ok = await confirm({
      title: 'Reset everything?',
      description: 'All manual edits are cleared and every sheet re-derives automatically.',
      confirmLabel: 'Reset all sheets',
    });
    if (!ok) return;
    setSheet2(undefined);
    setSheet3(undefined);
    setSheet4(undefined);
  }

  /* ─── Sheet helpers ─── */

  function updateSheet2Row(idx: number, patch: Partial<CertInSheet2Row>) {
    const next = [...effectiveSheet2];
    next[idx] = { ...next[idx]!, ...patch };
    setSheet2(renumber(next));
  }
  function addSheet2Row() {
    setSheet2(renumber([...effectiveSheet2, emptySheet2Row(effectiveSheet2.length + 1)]));
  }
  function deleteSheet2Row(idx: number) {
    setSheet2(renumber(effectiveSheet2.filter((_, i) => i !== idx)));
  }
  async function resetSheet2() {
    const ok = await confirm({
      title: 'Reset Sheet 2?',
      description: 'Edits are dropped and rows re-derive from assessments in this period.',
      confirmLabel: 'Reset sheet',
    });
    if (!ok) return;
    setSheet2(undefined);
  }

  function updateSheet3Row(idx: number, patch: Partial<CertInSheet3Row>) {
    const next = [...effectiveSheet3];
    next[idx] = { ...next[idx]!, ...patch };
    setSheet3(renumber(next));
  }
  function addSheet3Row() {
    setSheet3(renumber([...effectiveSheet3, emptySheet3Row(effectiveSheet3.length + 1)]));
  }
  function deleteSheet3Row(idx: number) {
    setSheet3(renumber(effectiveSheet3.filter((_, i) => i !== idx)));
  }
  async function resetSheet3() {
    const ok = await confirm({
      title: 'Reset Sheet 3?',
      description: 'Edits are dropped and rows re-derive from vulnerabilities in this period.',
      confirmLabel: 'Reset sheet',
    });
    if (!ok) return;
    setSheet3(undefined);
  }

  function updateSheet4Row(idx: number, patch: Partial<CertInSheet4Row>) {
    const next = [...effectiveSheet4];
    next[idx] = { ...next[idx]!, ...patch };
    setSheet4(renumber(next));
  }
  function updateSheet4Cert(idx: number, cert: CertInCertification, value: 'Yes' | 'No') {
    const row = effectiveSheet4[idx];
    if (!row) return;
    updateSheet4Row(idx, {
      certifications: { ...row.certifications, [cert]: value },
    });
  }
  function addSheet4Row() {
    setSheet4(renumber([...effectiveSheet4, emptySheet4Row(effectiveSheet4.length + 1)]));
  }
  function deleteSheet4Row(idx: number) {
    setSheet4(renumber(effectiveSheet4.filter((_, i) => i !== idx)));
  }
  async function resetSheet4() {
    const ok = await confirm({
      title: 'Reset Sheet 4?',
      description: 'Edits are dropped and rows re-derive from the auditor roster.',
      confirmLabel: 'Reset sheet',
    });
    if (!ok) return;
    setSheet4(undefined);
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6 animate-fade-in">
      <header className="space-y-1">
        <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
          CERT-In Metadata
        </p>
        <h1 className="flex items-center gap-2 text-3xl font-semibold tracking-tight">
          <FileSpreadsheet className="h-7 w-7 text-primary/80" /> Audit Metadata workbench
        </h1>
        <p className="max-w-3xl text-sm text-muted-foreground">
          Editable in-portal worksheets matching CERT-In Audit Metadata Format
          {' '}Sheets 2, 3 and 4. Auto-derived from project + vulnerability + auditor data,
          then editable per-cell. Add / delete / edit rows freely — changes persist to this
          browser. xlsx download is deferred to a later session.
        </p>
        <p className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
          {savedAt ? `Last saved ${new Date(savedAt).toLocaleString()}` : 'Edits autosave to this browser'}
          {!canWrite && ' · read-only for your role'}
        </p>
      </header>

      <PeriodCard
        startDate={startDate}
        endDate={endDate}
        rangeValid={Boolean(rangeValid)}
        onStartChange={setStartDate}
        onEndChange={setEndDate}
        autoCounts={{ s2: autoSheet2.length, s3: autoSheet3.length, s4: autoSheet4.length }}
        editedFlags={{ s2: sheet2 !== undefined, s3: sheet3 !== undefined, s4: sheet4 !== undefined }}
        onClearAll={clearAll}
      />

      <TabBar
        active={activeSheet}
        onChange={setActiveSheet}
        counts={{
          sheet2: effectiveSheet2.length,
          sheet3: effectiveSheet3.length,
          sheet4: effectiveSheet4.length,
        }}
      />

      {activeSheet === 'sheet2' && (
        <Sheet2Editor
          rows={effectiveSheet2}
          edited={sheet2 !== undefined}
          onUpdate={updateSheet2Row}
          onAdd={addSheet2Row}
          onDelete={deleteSheet2Row}
          onReset={resetSheet2}
        />
      )}
      {activeSheet === 'sheet3' && (
        <Sheet3Editor
          rows={effectiveSheet3}
          edited={sheet3 !== undefined}
          onUpdate={updateSheet3Row}
          onAdd={addSheet3Row}
          onDelete={deleteSheet3Row}
          onReset={resetSheet3}
        />
      )}
      {activeSheet === 'sheet4' && (
        <Sheet4Editor
          rows={effectiveSheet4}
          edited={sheet4 !== undefined}
          onUpdate={updateSheet4Row}
          onUpdateCert={updateSheet4Cert}
          onAdd={addSheet4Row}
          onDelete={deleteSheet4Row}
          onReset={resetSheet4}
        />
      )}
    </div>
  );
}

/* ─────────────────── Period card + Tab bar ─────────────────── */

function PeriodCard({
  startDate,
  endDate,
  rangeValid,
  onStartChange,
  onEndChange,
  autoCounts,
  editedFlags,
  onClearAll,
}: {
  startDate: string;
  endDate: string;
  rangeValid: boolean;
  onStartChange: (v: string) => void;
  onEndChange: (v: string) => void;
  autoCounts: { s2: number; s3: number; s4: number };
  editedFlags: { s2: boolean; s3: boolean; s4: boolean };
  onClearAll: () => void;
}) {
  return (
    <section className="rounded-lg border border-border bg-card/60 p-5 backdrop-blur">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="grid flex-1 grid-cols-1 gap-3 sm:grid-cols-2 sm:max-w-md">
          <div>
            <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
              Period from
            </label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => onStartChange(e.target.value)}
              className="w-full rounded-md border border-border bg-background/60 px-3 py-2 text-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
            />
          </div>
          <div>
            <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
              Period to
            </label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => onEndChange(e.target.value)}
              className="w-full rounded-md border border-border bg-background/60 px-3 py-2 text-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
            />
          </div>
        </div>
        <button
          type="button"
          onClick={onClearAll}
          className="inline-flex items-center gap-1.5 rounded-md border border-border bg-background/60 px-3 py-2 text-xs font-medium text-muted-foreground hover:text-foreground"
          title="Discard all manual edits and re-derive every sheet from the current period"
        >
          <RotateCcw className="h-3.5 w-3.5" /> Reset everything
        </button>
      </div>

      {!rangeValid && (
        <p className="mt-3 inline-flex items-center gap-1.5 text-xs text-severity-critical">
          <AlertTriangle className="h-3.5 w-3.5" /> From-date must be on or before to-date.
        </p>
      )}

      <div className="mt-4 grid grid-cols-1 gap-2 text-xs sm:grid-cols-3">
        <DerivationBadge label="Sheet 2 — Audits Completed" count={autoCounts.s2} edited={editedFlags.s2} />
        <DerivationBadge label="Sheet 3 — Security Issues" count={autoCounts.s3} edited={editedFlags.s3} />
        <DerivationBadge label="Sheet 4 — Manpower" count={autoCounts.s4} edited={editedFlags.s4} />
      </div>
    </section>
  );
}

function DerivationBadge({ label, count, edited }: { label: string; count: number; edited: boolean }) {
  return (
    <div className="flex items-center justify-between rounded-md border border-border/70 bg-background/40 px-3 py-2 font-mono text-[10px] uppercase tracking-wider">
      <span className="text-muted-foreground">{label}</span>
      <span className="flex items-center gap-1.5">
        {edited && (
          <span className="inline-flex items-center gap-0.5 rounded border border-neon-amber/40 bg-neon-amber/10 px-1.5 py-px text-neon-amber">
            <Save className="h-2.5 w-2.5" /> edited
          </span>
        )}
        <span className="tabular-nums text-foreground/90">
          {count} {edited ? '(auto: derived from period)' : 'rows'}
        </span>
      </span>
    </div>
  );
}

function TabBar({
  active,
  onChange,
  counts,
}: {
  active: 'sheet2' | 'sheet3' | 'sheet4';
  onChange: (s: 'sheet2' | 'sheet3' | 'sheet4') => void;
  counts: { sheet2: number; sheet3: number; sheet4: number };
}) {
  const tabs: Array<{ id: 'sheet2' | 'sheet3' | 'sheet4'; label: string; count: number }> = [
    { id: 'sheet2', label: 'Sheet 2 — Audits Completed', count: counts.sheet2 },
    { id: 'sheet3', label: 'Sheet 3 — Security Issues', count: counts.sheet3 },
    { id: 'sheet4', label: 'Sheet 4 — Manpower', count: counts.sheet4 },
  ];
  return (
    <div className="flex flex-wrap gap-2">
      {tabs.map((t) => {
        const isActive = t.id === active;
        return (
          <button
            key={t.id}
            type="button"
            onClick={() => onChange(t.id)}
            className={cn(
              'inline-flex items-center gap-2 rounded-md border px-3 py-1.5 text-xs font-medium transition-colors',
              isActive
                ? 'border-primary/60 bg-primary/15 text-primary shadow-glow-sm'
                : 'border-border bg-background/60 text-muted-foreground hover:text-foreground',
            )}
          >
            {t.label}
            <span className="font-mono text-[10px] uppercase tracking-wider tabular-nums opacity-80">
              {t.count}
            </span>
          </button>
        );
      })}
    </div>
  );
}

/* ─────────────────── Cell primitives ─────────────────── */

function TextCell({
  value,
  onChange,
  placeholder,
  long,
}: {
  value: string | undefined;
  onChange: (v: string) => void;
  placeholder?: string;
  long?: boolean;
}) {
  return long ? (
    <textarea
      value={value ?? ''}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      rows={2}
      className="w-full resize-y rounded border border-transparent bg-transparent px-1.5 py-1 text-xs text-foreground/90 placeholder:text-muted-foreground/50 hover:border-border focus:border-primary focus:bg-background/60 focus:outline-none focus:ring-1 focus:ring-primary"
    />
  ) : (
    <input
      type="text"
      value={value ?? ''}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      className="w-full rounded border border-transparent bg-transparent px-1.5 py-1 text-xs text-foreground/90 placeholder:text-muted-foreground/50 hover:border-border focus:border-primary focus:bg-background/60 focus:outline-none focus:ring-1 focus:ring-primary"
    />
  );
}

function NumberCell({
  value,
  onChange,
}: {
  value: number | undefined;
  onChange: (v: number | undefined) => void;
}) {
  return (
    <input
      type="number"
      value={value === undefined ? '' : value}
      onChange={(e) => {
        const v = e.target.value;
        onChange(v === '' ? undefined : Number(v));
      }}
      className="w-full rounded border border-transparent bg-transparent px-1.5 py-1 text-right font-mono text-xs tabular-nums text-foreground/90 hover:border-border focus:border-primary focus:bg-background/60 focus:outline-none focus:ring-1 focus:ring-primary"
    />
  );
}

function DateCell({
  value,
  onChange,
}: {
  value: string | undefined; // ISO or YYYY-MM-DD
  onChange: (v: string | undefined) => void;
}) {
  // Normalize to YYYY-MM-DD for the date input.
  const dateValue = useMemo(() => {
    if (!value) return '';
    if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return '';
    return toIsoDateInput(d);
  }, [value]);
  return (
    <input
      type="date"
      value={dateValue}
      onChange={(e) => onChange(e.target.value || undefined)}
      className="w-full rounded border border-transparent bg-transparent px-1.5 py-1 font-mono text-xs text-foreground/90 hover:border-border focus:border-primary focus:bg-background/60 focus:outline-none focus:ring-1 focus:ring-primary"
    />
  );
}

function SelectCell({
  value,
  options,
  onChange,
  placeholder,
  allowEmpty,
}: {
  value: string | undefined;
  options: readonly string[];
  onChange: (v: string | undefined) => void;
  placeholder?: string;
  allowEmpty?: boolean;
}) {
  return (
    <select
      value={value ?? ''}
      onChange={(e) => {
        const v = e.target.value;
        onChange(v === '' ? undefined : v);
      }}
      className="w-full rounded border border-transparent bg-transparent px-1.5 py-1 text-xs text-foreground/90 hover:border-border focus:border-primary focus:bg-background/60 focus:outline-none focus:ring-1 focus:ring-primary"
    >
      {(allowEmpty || value === undefined) && <option value="">{placeholder ?? '—'}</option>}
      {options.map((o) => (
        <option key={o} value={o}>
          {o}
        </option>
      ))}
    </select>
  );
}

/* ─────────────────── Sheet 2 editor ─────────────────── */

function Sheet2Editor({
  rows,
  edited,
  onUpdate,
  onAdd,
  onDelete,
  onReset,
}: {
  rows: CertInSheet2Row[];
  edited: boolean;
  onUpdate: (idx: number, patch: Partial<CertInSheet2Row>) => void;
  onAdd: () => void;
  onDelete: (idx: number) => void;
  onReset: () => void;
}) {
  return (
    <SheetShell
      title="Sheet 2 — Audits Completed"
      subtitle="One row per completed audit iteration. Stage 1 → First Audit Report; Stage 2 → Follow up Report."
      edited={edited}
      onAdd={onAdd}
      onReset={onReset}
      empty={rows.length === 0 ? 'No assessments in this period meet the “completed” threshold (status past in-progress with an end date).' : undefined}
    >
      {rows.length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-max min-w-full text-sm">
            <thead className="bg-secondary/20 text-left">
              <tr className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                <Th width="46px" sticky>S.NO</Th>
                <Th width="220px" sticky left="46px">Auditee organization</Th>
                <Th width="190px">Category</Th>
                <Th width="180px">Sector</Th>
                <Th width="170px">Sub Sector</Th>
                <Th width="200px">Type of audit</Th>
                <Th width="180px">If "Any other"</Th>
                <Th width="280px">Audited infrastructure</Th>
                <Th width="180px">Reason</Th>
                <Th width="200px">Standards used</Th>
                <Th width="200px">Challenges</Th>
                <Th width="120px">Fin-sector reg.</Th>
                <Th width="170px">Other regulator</Th>
                <Th width="120px">CERT-In dir.</Th>
                <Th width="120px">CEA power</Th>
                <Th width="180px">Other domestic reg.</Th>
                <Th width="160px">Audit report type</Th>
                <Th width="90px">Vulns</Th>
                <Th width="90px">Patch days</Th>
                <Th width="100px">Gap (days)</Th>
                <Th width="100px">Open issues</Th>
                <Th width="170px">State / UT</Th>
                <Th width="140px">Audit completion</Th>
                <Th width="140px">Prior audit date</Th>
                <Th width="48px" />
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {rows.map((r, idx) => (
                <tr key={idx} className="group hover:bg-secondary/15">
                  <Td sticky>
                    <span className="block px-1.5 py-1 font-mono text-[11px] tabular-nums text-muted-foreground">
                      {r.sno}
                    </span>
                  </Td>
                  <Td sticky left="46px">
                    <TextCell
                      value={r.auditeeOrganization}
                      onChange={(v) => onUpdate(idx, { auditeeOrganization: v })}
                    />
                  </Td>
                  <Td>
                    <SelectCell
                      value={r.categoryOfOrganization}
                      options={ORG_CATEGORIES}
                      onChange={(v) => onUpdate(idx, { categoryOfOrganization: v as CertInSheet2Row['categoryOfOrganization'] })}
                    />
                  </Td>
                  <Td>
                    <SelectCell
                      value={r.sectorOfOrganization}
                      options={SECTORS}
                      onChange={(v) => onUpdate(idx, { sectorOfOrganization: v as CertInSheet2Row['sectorOfOrganization'] })}
                    />
                  </Td>
                  <Td>
                    <TextCell
                      value={r.subSector}
                      onChange={(v) => onUpdate(idx, { subSector: v || undefined })}
                    />
                  </Td>
                  <Td>
                    <SelectCell
                      value={r.typeOfAudit}
                      options={CERT_IN_AUDIT_TYPES}
                      onChange={(v) => onUpdate(idx, { typeOfAudit: v as CertInSheet2Row['typeOfAudit'] })}
                    />
                  </Td>
                  <Td>
                    <TextCell
                      value={r.pleaseSpecifyTypeOfAudit}
                      onChange={(v) => onUpdate(idx, { pleaseSpecifyTypeOfAudit: v || undefined })}
                    />
                  </Td>
                  <Td>
                    <TextCell
                      long
                      value={r.detailsOfWebsiteOrApplication}
                      onChange={(v) => onUpdate(idx, { detailsOfWebsiteOrApplication: v })}
                    />
                  </Td>
                  <Td>
                    <SelectCell
                      value={r.reasonForConductingAudit}
                      options={REASONS_FOR_AUDIT}
                      onChange={(v) => onUpdate(idx, { reasonForConductingAudit: v ?? '' })}
                    />
                  </Td>
                  <Td>
                    <TextCell
                      value={r.standardsUsed}
                      onChange={(v) => onUpdate(idx, { standardsUsed: v })}
                    />
                  </Td>
                  <Td>
                    <TextCell
                      long
                      value={r.challengesInConductingAudit}
                      onChange={(v) => onUpdate(idx, { challengesInConductingAudit: v || undefined })}
                    />
                  </Td>
                  <Td>
                    <SelectCell
                      value={r.complianceFinancialSectorRegulator}
                      options={COMPLIANCE_YES_NO_NA}
                      allowEmpty
                      onChange={(v) => onUpdate(idx, { complianceFinancialSectorRegulator: v })}
                    />
                  </Td>
                  <Td>
                    <SelectCell
                      value={r.complianceRegulatorOther}
                      options={COMPLIANCE_YES_NO_NA}
                      allowEmpty
                      onChange={(v) => onUpdate(idx, { complianceRegulatorOther: v })}
                    />
                  </Td>
                  <Td>
                    <SelectCell
                      value={r.complianceCertInDirections}
                      options={COMPLIANCE_YES_NO_NA}
                      allowEmpty
                      onChange={(v) => onUpdate(idx, { complianceCertInDirections: v })}
                    />
                  </Td>
                  <Td>
                    <SelectCell
                      value={r.complianceCEAPowerSector}
                      options={COMPLIANCE_YES_NO_NA}
                      allowEmpty
                      onChange={(v) => onUpdate(idx, { complianceCEAPowerSector: v })}
                    />
                  </Td>
                  <Td>
                    <TextCell
                      value={r.anyOtherDomesticRegulation}
                      onChange={(v) => onUpdate(idx, { anyOtherDomesticRegulation: v || undefined })}
                    />
                  </Td>
                  <Td>
                    <SelectCell
                      value={r.typeOfAuditReport}
                      options={CERT_IN_AUDIT_REPORT_TYPES}
                      onChange={(v) => onUpdate(idx, { typeOfAuditReport: v as CertInSheet2Row['typeOfAuditReport'] })}
                    />
                  </Td>
                  <Td>
                    <NumberCell
                      value={r.noOfVulnerabilitiesReported}
                      onChange={(v) => onUpdate(idx, { noOfVulnerabilitiesReported: v ?? 0 })}
                    />
                  </Td>
                  <Td>
                    <NumberCell
                      value={r.noOfDaysToPatch}
                      onChange={(v) => onUpdate(idx, { noOfDaysToPatch: v })}
                    />
                  </Td>
                  <Td>
                    <NumberCell
                      value={r.daysBetweenFirstAndFollowup}
                      onChange={(v) => onUpdate(idx, { daysBetweenFirstAndFollowup: v })}
                    />
                  </Td>
                  <Td>
                    <NumberCell
                      value={r.noOfOpenIssuesAfterFollowup}
                      onChange={(v) => onUpdate(idx, { noOfOpenIssuesAfterFollowup: v })}
                    />
                  </Td>
                  <Td>
                    <SelectCell
                      value={r.geographicalDetail}
                      options={STATES_UT}
                      onChange={(v) => onUpdate(idx, { geographicalDetail: v as CertInSheet2Row['geographicalDetail'] })}
                    />
                  </Td>
                  <Td>
                    <DateCell
                      value={r.dateOfAuditCompletion}
                      onChange={(v) => onUpdate(idx, { dateOfAuditCompletion: v ?? '' })}
                    />
                  </Td>
                  <Td>
                    <DateCell
                      value={r.dateOfLastAuditOfSameInfra}
                      onChange={(v) => onUpdate(idx, { dateOfLastAuditOfSameInfra: v })}
                    />
                  </Td>
                  <Td>
                    <DeleteBtn onClick={() => onDelete(idx)} />
                  </Td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </SheetShell>
  );
}

/* ─────────────────── Sheet 3 editor ─────────────────── */

function Sheet3Editor({
  rows,
  edited,
  onUpdate,
  onAdd,
  onDelete,
  onReset,
}: {
  rows: CertInSheet3Row[];
  edited: boolean;
  onUpdate: (idx: number, patch: Partial<CertInSheet3Row>) => void;
  onAdd: () => void;
  onDelete: (idx: number) => void;
  onReset: () => void;
}) {
  return (
    <SheetShell
      title="Sheet 3 — Security Issues"
      subtitle="One row per vulnerability discovered in this period. CVE/CWE/MITRE references concatenated for column E."
      edited={edited}
      onAdd={onAdd}
      onReset={onReset}
      empty={rows.length === 0 ? 'No vulnerabilities discovered in this period.' : undefined}
    >
      {rows.length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-max min-w-full text-sm">
            <thead className="bg-secondary/20 text-left">
              <tr className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                <Th width="46px" sticky>S.NO</Th>
                <Th width="220px" sticky left="46px">Auditee organization</Th>
                <Th width="320px">Audited infrastructure</Th>
                <Th width="280px">Vulnerability (per CVE/CWE/MITRE)</Th>
                <Th width="220px">CVE / CWE Reference</Th>
                <Th width="130px">Severity</Th>
                <Th width="240px">Reference URL</Th>
                <Th width="48px" />
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {rows.map((r, idx) => (
                <tr key={idx} className="group hover:bg-secondary/15">
                  <Td sticky>
                    <span className="block px-1.5 py-1 font-mono text-[11px] tabular-nums text-muted-foreground">
                      {r.sno}
                    </span>
                  </Td>
                  <Td sticky left="46px">
                    <TextCell
                      value={r.auditeeOrganization}
                      onChange={(v) => onUpdate(idx, { auditeeOrganization: v })}
                    />
                  </Td>
                  <Td>
                    <TextCell
                      long
                      value={r.auditedInfrastructureDetails}
                      onChange={(v) => onUpdate(idx, { auditedInfrastructureDetails: v })}
                    />
                  </Td>
                  <Td>
                    <TextCell
                      value={r.nameOfVulnerability}
                      onChange={(v) => onUpdate(idx, { nameOfVulnerability: v })}
                    />
                  </Td>
                  <Td>
                    <TextCell
                      value={r.cveCweReferenceNumber}
                      onChange={(v) => onUpdate(idx, { cveCweReferenceNumber: v })}
                    />
                  </Td>
                  <Td>
                    <SelectCell
                      value={r.severity}
                      options={SEVERITIES}
                      onChange={(v) => onUpdate(idx, { severity: v as Severity })}
                    />
                  </Td>
                  <Td>
                    <TextCell
                      value={r.reference}
                      onChange={(v) => onUpdate(idx, { reference: v || undefined })}
                    />
                  </Td>
                  <Td>
                    <DeleteBtn onClick={() => onDelete(idx)} />
                  </Td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </SheetShell>
  );
}

/* ─────────────────── Sheet 4 editor ─────────────────── */

function Sheet4Editor({
  rows,
  edited,
  onUpdate,
  onUpdateCert,
  onAdd,
  onDelete,
  onReset,
}: {
  rows: CertInSheet4Row[];
  edited: boolean;
  onUpdate: (idx: number, patch: Partial<CertInSheet4Row>) => void;
  onUpdateCert: (idx: number, cert: CertInCertification, value: 'Yes' | 'No') => void;
  onAdd: () => void;
  onDelete: (idx: number) => void;
  onReset: () => void;
}) {
  return (
    <SheetShell
      title="Sheet 4 — Manpower involved in audits"
      subtitle="Qualified-auditor org snapshot. Period-independent — same roster regardless of date range."
      edited={edited}
      onAdd={onAdd}
      onReset={onReset}
      empty={rows.length === 0 ? 'Roster is empty.' : undefined}
    >
      {rows.length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-max min-w-full text-sm">
            <thead className="bg-secondary/20 text-left">
              <tr className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                <Th width="46px" sticky>S.NO</Th>
                <Th width="200px" sticky left="46px">Employee name</Th>
                <Th width="250px">E-mail ID</Th>
                {CERT_IN_CERTIFICATIONS.map((c) => (
                  <Th key={c} width="80px" centered>{c}</Th>
                ))}
                <Th width="90px">Years</Th>
                <Th width="48px" />
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {rows.map((r, idx) => (
                <tr key={idx} className="group hover:bg-secondary/15">
                  <Td sticky>
                    <span className="block px-1.5 py-1 font-mono text-[11px] tabular-nums text-muted-foreground">
                      {r.sno}
                    </span>
                  </Td>
                  <Td sticky left="46px">
                    <TextCell
                      value={r.employeeName}
                      onChange={(v) => onUpdate(idx, { employeeName: v })}
                    />
                  </Td>
                  <Td>
                    <TextCell
                      value={r.email}
                      onChange={(v) => onUpdate(idx, { email: v })}
                    />
                  </Td>
                  {CERT_IN_CERTIFICATIONS.map((c) => (
                    <Td key={c} centered>
                      <CertToggle
                        value={r.certifications[c]}
                        onChange={(v) => onUpdateCert(idx, c, v)}
                      />
                    </Td>
                  ))}
                  <Td>
                    <NumberCell
                      value={r.yearsOfCyberAuditExperience}
                      onChange={(v) => onUpdate(idx, { yearsOfCyberAuditExperience: v ?? 0 })}
                    />
                  </Td>
                  <Td>
                    <DeleteBtn onClick={() => onDelete(idx)} />
                  </Td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </SheetShell>
  );
}

function CertToggle({
  value,
  onChange,
}: {
  value: 'Yes' | 'No';
  onChange: (v: 'Yes' | 'No') => void;
}) {
  return (
    <button
      type="button"
      onClick={() => onChange(value === 'Yes' ? 'No' : 'Yes')}
      className={cn(
        'inline-flex h-6 w-12 items-center justify-center rounded font-mono text-[10px] uppercase tracking-wider transition-colors',
        value === 'Yes'
          ? 'bg-neon-green/15 text-neon-green hover:bg-neon-green/25'
          : 'bg-secondary/30 text-muted-foreground/60 hover:bg-secondary/50',
      )}
      title="Click to toggle Yes/No"
    >
      {value}
    </button>
  );
}

/* ─────────────────── Shell + small primitives ─────────────────── */

function SheetShell({
  title,
  subtitle,
  edited,
  onAdd,
  onReset,
  empty,
  children,
}: {
  title: string;
  subtitle: string;
  edited: boolean;
  onAdd: () => void;
  onReset: () => void;
  empty?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="overflow-hidden rounded-lg border border-border bg-card/40 backdrop-blur">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border/60 bg-secondary/20 px-4 py-2.5">
        <div>
          <h2 className="flex items-center gap-2 text-sm font-semibold">
            {title}
            {edited && (
              <span className="inline-flex items-center gap-1 rounded border border-neon-amber/40 bg-neon-amber/10 px-1.5 py-px font-mono text-[10px] uppercase tracking-wider text-neon-amber">
                <Save className="h-2.5 w-2.5" /> edited
              </span>
            )}
          </h2>
          <p className="text-xs text-muted-foreground">{subtitle}</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1 rounded-md border border-border bg-background/60 px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider text-muted-foreground transition-colors hover:text-foreground"
            title="Drop edits to this sheet and re-derive from current period"
          >
            <RotateCcw className="h-3 w-3" /> Reset
          </button>
          <button
            type="button"
            onClick={onAdd}
            className="inline-flex items-center gap-1 rounded-md border border-primary/40 bg-primary/10 px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider text-primary transition-colors hover:bg-primary/15"
          >
            <Plus className="h-3 w-3" /> Add row
          </button>
        </div>
      </header>
      {empty ? (
        <p className="flex items-center justify-center gap-2 px-4 py-8 text-center text-xs text-muted-foreground">
          <Info className="h-3.5 w-3.5" /> {empty}
        </p>
      ) : (
        children
      )}
    </section>
  );
}

function Th({
  children,
  width,
  sticky,
  left,
  centered,
}: {
  children?: React.ReactNode;
  width?: string;
  sticky?: boolean;
  left?: string;
  centered?: boolean;
}) {
  return (
    <th
      className={cn(
        'px-2 py-2 font-medium',
        sticky && 'sticky z-10 bg-secondary/30',
        centered && 'text-center',
      )}
      style={{
        ...(width ? { minWidth: width, width } : null),
        ...(sticky ? { left: left ?? '0' } : null),
      }}
    >
      {children}
    </th>
  );
}

function Td({
  children,
  sticky,
  left,
  centered,
}: {
  children: React.ReactNode;
  sticky?: boolean;
  left?: string;
  centered?: boolean;
}) {
  return (
    <td
      className={cn(
        'px-1 py-1 align-top',
        sticky && 'sticky z-10 bg-card/95',
        centered && 'text-center',
      )}
      style={sticky ? { left: left ?? '0' } : undefined}
    >
      {children}
    </td>
  );
}

function DeleteBtn({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex h-6 w-6 items-center justify-center rounded text-muted-foreground/40 transition-colors hover:bg-severity-critical/10 hover:text-severity-critical"
      title="Delete row"
    >
      <Trash2 className="h-3 w-3" />
    </button>
  );
}

/* ─────────────────── Empty rows + renumber ─────────────────── */

function renumber<T extends { sno: number }>(rows: T[]): T[] {
  return rows.map((r, i) => ({ ...r, sno: i + 1 }));
}

function emptySheet2Row(sno: number): CertInSheet2Row {
  return {
    sno,
    auditeeOrganization: '',
    categoryOfOrganization: 'Private Sector',
    sectorOfOrganization: 'Information_and_Communication_Technology',
    subSector: undefined,
    typeOfAudit: 'VAPT-Application',
    pleaseSpecifyTypeOfAudit: undefined,
    detailsOfWebsiteOrApplication: '',
    reasonForConductingAudit: 'Periodic Audit as per  Policy of organisation.',
    standardsUsed: '',
    challengesInConductingAudit: undefined,
    complianceFinancialSectorRegulator: 'Not Applicable',
    complianceRegulatorOther: 'Not Applicable',
    complianceCertInDirections: 'No',
    complianceCEAPowerSector: 'No',
    anyOtherDomesticRegulation: undefined,
    typeOfAuditReport: 'First Audit Report',
    noOfVulnerabilitiesReported: 0,
    noOfDaysToPatch: undefined,
    daysBetweenFirstAndFollowup: undefined,
    noOfOpenIssuesAfterFollowup: undefined,
    geographicalDetail: 'Delhi',
    dateOfAuditCompletion: toIsoDateInput(new Date()),
    dateOfLastAuditOfSameInfra: undefined,
  };
}

function emptySheet3Row(sno: number): CertInSheet3Row {
  return {
    sno,
    auditeeOrganization: '',
    auditedInfrastructureDetails: '',
    nameOfVulnerability: '',
    cveCweReferenceNumber: '',
    severity: 'Medium',
    reference: undefined,
  };
}

function emptySheet4Row(sno: number): CertInSheet4Row {
  return {
    sno,
    employeeName: '',
    email: '',
    certifications: {
      CISSP: 'No',
      CISA: 'No',
      CISM: 'No',
      ISO: 'No',
      DISA: 'No',
      OSCP: 'No',
      CEH: 'No',
    },
    yearsOfCyberAuditExperience: 0,
  };
}

/* ─────────────────── Forbidden ─────────────────── */

function Forbidden() {
  return (
    <div className="mx-auto max-w-2xl">
      <section className="flex items-start gap-3 rounded-lg border border-severity-critical/40 bg-severity-critical/5 p-6">
        <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-severity-critical" />
        <div className="space-y-1 text-sm">
          <p className="font-semibold text-severity-critical">Access restricted</p>
          <p className="text-muted-foreground">
            Your role doesn&apos;t hold the{' '}
            <code className="font-mono">metadata:read</code> capability.
          </p>
        </div>
      </section>
    </div>
  );
}
