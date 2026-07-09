'use client';

import { Plus } from 'lucide-react';
import type { Stage1Tool } from '@cyberops/types';
import type { SaveState } from '@/lib/reports/use-report-persistence';
import {
  CardSummary,
  DeleteRowBtn,
  InlineSelect,
  InlineText,
  SOURCES,
  Td,
  Th,
} from '@/components/report/report-fields';

export function ToolsCard({
  rows,
  onChange,
  onSave,
  saveState,
}: {
  rows: Stage1Tool[];
  onChange: (rows: Stage1Tool[]) => void;
  onSave?: () => void;
  saveState?: SaveState;
}) {
  function update(idx: number, patch: Partial<Stage1Tool>) {
    const next = [...rows];
    next[idx] = { ...next[idx]!, ...patch };
    onChange(next);
  }
  function add() {
    onChange([...rows, { name: '', version: '', source: 'Open Source' }]);
  }
  function del(idx: number) {
    onChange(rows.filter((_, i) => i !== idx));
  }
  return (
    <details className="rounded-lg border border-border bg-card/60 p-6 backdrop-blur">
      <CardSummary
        title={`Tools / Software Used · ${rows.length}`}
        onSave={onSave}
        saveState={saveState}
      />
      <div className="mt-3 overflow-x-auto">
        <table className="w-max min-w-full text-sm">
          <thead className="bg-secondary/20 text-left">
            <tr className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
              <Th>S.No</Th><Th width="280px">Tool / Software</Th><Th width="180px">Version</Th><Th width="180px">Source</Th><Th width="40px" />
            </tr>
          </thead>
          <tbody className="divide-y divide-border/60">
            {rows.map((t, idx) => (
              <tr key={idx} className="group hover:bg-secondary/15">
                <Td><span className="px-1 font-mono text-[11px] text-muted-foreground">{idx + 1}</span></Td>
                <Td><InlineText value={t.name} onChange={(v) => update(idx, { name: v })} /></Td>
                <Td><InlineText value={t.version} onChange={(v) => update(idx, { version: v })} /></Td>
                <Td><InlineSelect value={t.source} options={SOURCES} onChange={(v) => update(idx, { source: v })} /></Td>
                <Td><DeleteRowBtn onClick={() => del(idx)} /></Td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <button type="button" onClick={add} className="mt-3 inline-flex items-center gap-1 rounded-md border border-primary/40 bg-primary/10 px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider text-primary hover:bg-primary/15">
        <Plus className="h-3 w-3" /> Add tool
      </button>
    </details>
  );
}
