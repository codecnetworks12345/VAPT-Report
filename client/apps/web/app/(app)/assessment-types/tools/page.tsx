'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ChevronDown, Loader2, Package, Pencil, Plus, ShieldAlert, Trash2, Wrench } from 'lucide-react';
import { hasCapability } from '@cyberops/types';
import { useCurrentSession } from '@/lib/session-context';
import { fetchAssessmentTypes, type ApiAssessmentType } from '@/lib/api/assessment-types';
import {
  fetchAssessmentTools,
  saveAssessmentTools,
  TOOL_SOURCES,
  type ApiAssessmentTool,
  type ToolSource,
} from '@/lib/api/assessment-tools';
import { useConfirm } from '@/components/ui/confirm-dialog';
import { cn } from '@/lib/utils';
import {
  CatalogHeader,
  StatChip,
  ToolSourceBadge,
  btnGhost,
  btnPrimary,
  iconBtn,
  iconBtnDanger,
} from '@/lib/catalog-ui';

interface ToolRow {
  name: string;
  version: string;
  source: ToolSource;
}

function coerceSource(s: string): ToolSource {
  return (TOOL_SOURCES as readonly string[]).includes(s) ? (s as ToolSource) : 'Open Source';
}

type SaveState =
  | { kind: 'idle' }
  | { kind: 'saving' }
  | { kind: 'saved' }
  | { kind: 'error'; message: string };

export default function AssessmentToolsPage() {
  const { session } = useCurrentSession();
  const confirm = useConfirm();
  const role = session.role;

  if (!hasCapability(role, 'report:read')) return <Forbidden />;

  const [types, setTypes] = useState<ApiAssessmentType[]>([]);
  const [allTools, setAllTools] = useState<ApiAssessmentTool[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);

  // 'index' shows the grouped cards; 'form' shows the per-type editor.
  const [view, setView] = useState<'index' | 'form'>('index');
  const [selectedTypeId, setSelectedTypeId] = useState('');
  const [rows, setRows] = useState<ToolRow[]>([]);
  const [saveState, setSaveState] = useState<SaveState>({ kind: 'idle' });
  const [deletingTypeId, setDeletingTypeId] = useState<string | null>(null);
  // Per-category collapse state in the index (collapsed = hide its tool rows).
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});

  function toggleCollapse(id: string) {
    setCollapsed((c) => ({ ...c, [id]: !c[id] }));
  }

  useEffect(() => {
    let cancelled = false;
    fetchAssessmentTypes()
      .then((data) => {
        if (cancelled) return;
        setTypes(data);
        setSelectedTypeId((cur) => cur || data[0]?.id || '');
      })
      .catch((err) => {
        if (!cancelled)
          setLoadError(err instanceof Error ? err.message : 'Failed to load types of assessment');
      });
    fetchAssessmentTools()
      .then((data) => {
        if (!cancelled) setAllTools(data);
      })
      .catch(() => {
        // tools are optional on first load
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Load the editable rows for the selected type whenever it (or the data) changes.
  useEffect(() => {
    if (!selectedTypeId) {
      setRows([]);
      return;
    }
    const forType = allTools
      .filter((t) => t.assessmentTypeId === selectedTypeId)
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map<ToolRow>((t) => ({
        name: t.name,
        version: t.version ?? '',
        source: coerceSource(t.source),
      }));
    setRows(forType);
  }, [selectedTypeId, allTools]);

  // Saved tools grouped by assessment type (the index view). Resolve the type
  // from the loaded `types` list (keyed by id) so a tool that lacks the embedded
  // `assessmentType` relation — e.g. the trimmed rows returned by the save
  // endpoint — still groups correctly. Tools whose type no longer exists are
  // skipped rather than crashing.
  const grouped = useMemo(() => {
    const typeById = new Map(types.map((t) => [t.id, t]));
    const map = new Map<string, { type: ApiAssessmentType; tools: ApiAssessmentTool[] }>();
    for (const t of allTools) {
      const type = t.assessmentType ?? typeById.get(t.assessmentTypeId);
      if (!type) continue;
      const g = map.get(t.assessmentTypeId) ?? { type, tools: [] };
      g.tools.push(t);
      map.set(t.assessmentTypeId, g);
    }
    return [...map.values()]
      .map((g) => ({ ...g, tools: [...g.tools].sort((a, b) => a.sortOrder - b.sortOrder) }))
      .sort((a, b) => a.type.name.localeCompare(b.type.name));
  }, [allTools, types]);

  const totalTools = allTools.length;

  const selectedTypeName = useMemo(
    () => types.find((t) => t.id === selectedTypeId)?.name ?? '',
    [types, selectedTypeId],
  );

  function openAdd() {
    setSelectedTypeId((cur) => cur || types[0]?.id || '');
    setSaveState({ kind: 'idle' });
    setView('form');
  }
  function openEdit(typeId: string) {
    setSelectedTypeId(typeId);
    setSaveState({ kind: 'idle' });
    setView('form');
  }

  function updateRow(idx: number, patch: Partial<ToolRow>) {
    setRows((prev) => prev.map((r, i) => (i === idx ? { ...r, ...patch } : r)));
    setSaveState({ kind: 'idle' });
  }
  function addRow() {
    setRows((prev) => [...prev, { name: '', version: '', source: 'Open Source' }]);
    setSaveState({ kind: 'idle' });
  }
  function deleteRow(idx: number) {
    setRows((prev) => prev.filter((_, i) => i !== idx));
    setSaveState({ kind: 'idle' });
  }

  function applySavedToolsToCache(typeId: string, saved: ApiAssessmentTool[]) {
    setAllTools((prev) => [...prev.filter((t) => t.assessmentTypeId !== typeId), ...saved]);
  }

  async function handleSave() {
    if (!selectedTypeId) return;
    const cleaned = rows
      .filter((r) => r.name.trim())
      .map((r) => ({
        name: r.name.trim(),
        version: r.version.trim() || undefined,
        source: r.source,
      }));
    setSaveState({ kind: 'saving' });
    try {
      const saved = await saveAssessmentTools(selectedTypeId, cleaned);
      applySavedToolsToCache(selectedTypeId, saved);
      setSaveState({ kind: 'idle' });
      setView('index');
    } catch (err) {
      setSaveState({
        kind: 'error',
        message: err instanceof Error ? err.message : 'Failed to save tools',
      });
    }
  }

  async function handleDeleteCategory(typeId: string, typeName: string) {
    await confirm({
      title: `Delete all tools for “${typeName}”?`,
      description: 'Every mapped tool for this assessment type is removed.',
      confirmLabel: 'Delete all',
      successMessage: 'Tools deleted',
      action: async () => {
        setDeletingTypeId(typeId);
        try {
          await saveAssessmentTools(typeId, []); // bulk-replace with an empty list
          setAllTools((prev) => prev.filter((t) => t.assessmentTypeId !== typeId));
        } finally {
          setDeletingTypeId(null);
        }
      },
    });
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6 pb-12">
      <CatalogHeader
        eyebrow="Assessment Catalog"
        title="Assessment Tools"
        description="The tools and software used during each type of assessment — printed into the report's tooling table."
        icon={Wrench}
        back={{ href: '/assessment-types', label: 'Assessment types' }}
        stats={
          <>
            <StatChip value={totalTools} label="tools" />
            <StatChip value={grouped.length} label="assessment types" />
          </>
        }
        actions={
          view === 'index' && types.length > 0 ? (
            <button type="button" onClick={openAdd} className={btnPrimary}>
              <Plus className="h-4 w-4" />
              Add assessment tool
            </button>
          ) : undefined
        }
      />

      {loadError && (
        <p className="rounded-lg border border-neon-red/40 bg-neon-red/10 px-3.5 py-2.5 text-xs text-neon-red">
          {loadError}
        </p>
      )}

      {types.length === 0 ? (
        <NoTypes />
      ) : view === 'form' ? (
        <FormView
          selectedTypeId={selectedTypeId}
          selectedTypeName={selectedTypeName}
          types={types}
          rows={rows}
          saveState={saveState}
          onSelectType={setSelectedTypeId}
          onUpdateRow={updateRow}
          onAddRow={addRow}
          onDeleteRow={deleteRow}
          onSave={handleSave}
          onCancel={() => setView('index')}
        />
      ) : grouped.length === 0 ? (
        <EmptyIndex onAdd={openAdd} />
      ) : (
        <div className="space-y-4">
          {grouped.map((g) => {
            const isCollapsed = collapsed[g.type.id];
            return (
              <section
                key={g.type.id}
                className="animate-fade-in overflow-hidden rounded-2xl border border-border bg-card/50"
              >
                <header className="flex items-center justify-between gap-2 border-b border-border/60 bg-secondary/15 px-4 py-3">
                  <button
                    type="button"
                    onClick={() => toggleCollapse(g.type.id)}
                    aria-expanded={!isCollapsed}
                    className="flex items-center gap-2.5 text-left transition-colors hover:text-primary"
                  >
                    <ChevronDown
                      className={cn(
                        'h-4 w-4 text-muted-foreground transition-transform',
                        isCollapsed && '-rotate-90',
                      )}
                    />
                    <span className="grid h-8 w-8 place-items-center rounded-lg bg-primary/10 text-primary">
                      <Package className="h-4 w-4" />
                    </span>
                    <span className="font-semibold text-foreground">{g.type.name}</span>
                  </button>
                  <div className="flex items-center gap-1">
                    <span className="mr-1 rounded-full bg-secondary/60 px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                      {g.tools.length} {g.tools.length === 1 ? 'tool' : 'tools'}
                    </span>
                    <button
                      type="button"
                      onClick={() => openEdit(g.type.id)}
                      aria-label={`Edit tools for ${g.type.name}`}
                      title="Edit"
                      className={iconBtn}
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteCategory(g.type.id, g.type.name)}
                      disabled={deletingTypeId === g.type.id}
                      aria-label={`Delete tools for ${g.type.name}`}
                      title="Delete all tools for this type"
                      className={iconBtnDanger}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </header>

                {!isCollapsed && (
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-border/50 text-left font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                        <th className="w-14 px-4 py-2.5 font-medium">S.No</th>
                        <th className="px-4 py-2.5 font-medium">Tool / Software</th>
                        <th className="w-40 px-4 py-2.5 font-medium">Version</th>
                        <th className="w-44 px-4 py-2.5 font-medium">Source</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/40">
                      {g.tools.map((t, idx) => (
                        <tr key={t.id} className="transition-colors hover:bg-secondary/15">
                          <td className="px-4 py-2.5 font-mono text-[11px] text-muted-foreground">
                            {String(idx + 1).padStart(2, '0')}
                          </td>
                          <td className="px-4 py-2.5 font-medium text-foreground/90">{t.name}</td>
                          <td className="px-4 py-2.5 font-mono text-xs text-foreground/70">
                            {t.version || '—'}
                          </td>
                          <td className="px-4 py-2.5">
                            <ToolSourceBadge source={t.source} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* ─────────── Form (add / edit one type's tools) ─────────── */

function FormView({
  selectedTypeId,
  selectedTypeName,
  types,
  rows,
  saveState,
  onSelectType,
  onUpdateRow,
  onAddRow,
  onDeleteRow,
  onSave,
  onCancel,
}: {
  selectedTypeId: string;
  selectedTypeName: string;
  types: ApiAssessmentType[];
  rows: ToolRow[];
  saveState: SaveState;
  onSelectType: (id: string) => void;
  onUpdateRow: (idx: number, patch: Partial<ToolRow>) => void;
  onAddRow: () => void;
  onDeleteRow: (idx: number) => void;
  onSave: () => void;
  onCancel: () => void;
}) {
  return (
    <section className="animate-fade-in space-y-5 rounded-2xl border border-border bg-card/60 p-6">
      <label className="block max-w-sm">
        <span className="mb-1.5 block font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
          Type of assessment
        </span>
        <select
          value={selectedTypeId}
          onChange={(e) => onSelectType(e.target.value)}
          className="w-full rounded-lg border border-border bg-background/60 px-3 py-2 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
        >
          {types.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </select>
      </label>

      <div className="overflow-hidden rounded-xl border border-border/70">
        <table className="w-full text-sm">
          <thead className="bg-secondary/25 text-left">
            <tr className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
              <th className="w-14 px-3 py-2.5 font-medium">S.No</th>
              <th className="px-3 py-2.5 font-medium">Tool / Software</th>
              <th className="w-40 px-3 py-2.5 font-medium">Version</th>
              <th className="w-44 px-3 py-2.5 font-medium">Source</th>
              <th className="w-12 px-3 py-2.5" />
            </tr>
          </thead>
          <tbody className="divide-y divide-border/60">
            {rows.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-3 py-8 text-center text-xs text-muted-foreground">
                  No tools yet for{' '}
                  <span className="font-medium text-foreground">{selectedTypeName}</span>. Add a
                  tool to get started.
                </td>
              </tr>
            ) : (
              rows.map((row, idx) => (
                <tr key={idx} className="align-middle hover:bg-secondary/15">
                  <td className="px-3 py-1.5 font-mono text-[11px] text-muted-foreground">
                    {idx + 1}
                  </td>
                  <td className="px-3 py-1.5">
                    <input
                      type="text"
                      value={row.name}
                      onChange={(e) => onUpdateRow(idx, { name: e.target.value })}
                      placeholder="e.g. Burpsuite Professional"
                      className={cellInput}
                    />
                  </td>
                  <td className="px-3 py-1.5">
                    <input
                      type="text"
                      value={row.version}
                      onChange={(e) => onUpdateRow(idx, { version: e.target.value })}
                      placeholder="e.g. 2024.x"
                      className={cellInput}
                    />
                  </td>
                  <td className="px-3 py-1.5">
                    <select
                      value={row.source}
                      onChange={(e) => onUpdateRow(idx, { source: e.target.value as ToolSource })}
                      className={cellInput}
                    >
                      {TOOL_SOURCES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="px-3 py-1.5 text-right">
                    <button
                      type="button"
                      onClick={() => onDeleteRow(idx)}
                      aria-label={`Delete row ${idx + 1}`}
                      title="Delete row"
                      className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-muted-foreground/50 transition-colors hover:bg-neon-red/10 hover:text-neon-red"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={onAddRow}
          className="inline-flex items-center gap-1.5 rounded-lg border border-primary/40 bg-primary/10 px-3 py-1.5 text-xs font-medium text-primary transition-colors hover:bg-primary/20"
        >
          <Plus className="h-3.5 w-3.5" /> Add tool
        </button>

        <div className="ml-auto flex items-center gap-3">
          {saveState.kind === 'error' && (
            <span className="font-mono text-[10px] uppercase tracking-wider text-neon-red">
              {saveState.message}
            </span>
          )}
          <button
            type="button"
            onClick={onCancel}
            disabled={saveState.kind === 'saving'}
            className="rounded-lg border border-border bg-background/60 px-4 py-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground disabled:opacity-60"
          >
            Cancel
          </button>
          <button type="button" onClick={onSave} disabled={saveState.kind === 'saving'} className={btnPrimary}>
            {saveState.kind === 'saving' ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            Save
          </button>
        </div>
      </div>
    </section>
  );
}

const cellInput =
  'w-full rounded-md border border-transparent bg-transparent px-1.5 py-1 text-sm text-foreground/90 hover:border-border focus:border-primary focus:bg-background/60 focus:outline-none focus:ring-1 focus:ring-primary';

function EmptyIndex({ onAdd }: { onAdd: () => void }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-border bg-card/40 py-16 text-center">
      <span className="grid h-12 w-12 place-items-center rounded-xl bg-secondary/50 text-muted-foreground/60">
        <Wrench className="h-6 w-6" />
      </span>
      <p className="text-sm font-medium">No assessment tools saved yet.</p>
      <p className="max-w-sm text-xs text-muted-foreground">
        Add the tools / software used for a type of assessment.
      </p>
      <button type="button" onClick={onAdd} className={btnPrimary}>
        <Plus className="h-4 w-4" /> Add assessment tool
      </button>
    </div>
  );
}

function NoTypes() {
  return (
    <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-border bg-card/40 py-16 text-center">
      <span className="grid h-12 w-12 place-items-center rounded-xl bg-secondary/50 text-muted-foreground/60">
        <Wrench className="h-6 w-6" />
      </span>
      <p className="text-sm font-medium">No types of assessment yet.</p>
      <p className="max-w-sm text-xs text-muted-foreground">
        Add a type first (Assessment types → Types of assessment), then assign its tools here.
      </p>
      <Link href="/assessment-types" className={btnGhost}>
        Back to Assessment types
      </Link>
    </div>
  );
}

function Forbidden() {
  return (
    <div className="mx-auto max-w-2xl">
      <section className="flex items-start gap-3 rounded-2xl border border-neon-red/40 bg-neon-red/5 p-6">
        <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-neon-red" />
        <div className="space-y-1 text-sm">
          <p className="font-semibold text-neon-red">Access restricted</p>
          <p className="text-muted-foreground">
            Your role doesn&apos;t hold the <code className="font-mono">report:read</code>{' '}
            capability.
          </p>
        </div>
      </section>
    </div>
  );
}
