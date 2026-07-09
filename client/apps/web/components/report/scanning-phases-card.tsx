'use client';

import { Plus, RotateCcw, Trash2 } from 'lucide-react';
import { STANDARD_SCANNING_PHASES, type Stage1ScanningPhase } from '@cyberops/types';
import { useConfirm } from '@/components/ui/confirm-dialog';

export function ScanningPhasesCard({
  phases,
  onChange,
}: {
  phases: Stage1ScanningPhase[];
  onChange: (phases: Stage1ScanningPhase[]) => void;
}) {
  const confirm = useConfirm();
  function updatePhase(idx: number, patch: Partial<Stage1ScanningPhase>) {
    const next = [...phases];
    next[idx] = { ...next[idx]!, ...patch };
    onChange(next);
  }
  function addPhase() {
    onChange([...phases, { title: '', points: [] }]);
  }
  function delPhase(idx: number) {
    onChange(phases.filter((_, i) => i !== idx));
  }
  async function resetDefaults() {
    const ok = await confirm({
      title: 'Reset all phases to the standard 6?',
      description: 'Your edits will be lost.',
      confirmLabel: 'Reset',
    });
    if (!ok) return;
    onChange(STANDARD_SCANNING_PHASES.map((p) => ({ ...p, points: [...p.points] })));
  }

  return (
    <details className="rounded-lg border border-border bg-card/60 p-6 backdrop-blur">
      <summary className="cursor-pointer text-sm font-semibold">
        Scanning Methodology — Phases · {phases.length}
      </summary>
      <p className="mt-2 text-xs text-muted-foreground">
        Each phase prints on page 11 as a numbered heading with its bullet points. One bullet per
        line.
      </p>

      <div className="mt-4 space-y-4">
        {phases.map((p, idx) => (
          <div key={idx} className="rounded-md border border-border/70 bg-background/40 p-4">
            <div className="flex items-center gap-2">
              <span className="font-mono text-[11px] tabular-nums text-muted-foreground">
                {idx + 1}.
              </span>
              <input
                type="text"
                value={p.title}
                onChange={(e) => updatePhase(idx, { title: e.target.value })}
                placeholder="Phase title (e.g. Planning & Information Gathering)"
                className="w-full rounded-md border border-border bg-background/60 px-3 py-1.5 text-sm font-medium focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
              />
              <button
                type="button"
                onClick={() => delPhase(idx)}
                aria-label={`Delete phase ${idx + 1}`}
                title="Delete phase"
                className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded text-muted-foreground/50 hover:bg-severity-critical/10 hover:text-severity-critical"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
            <textarea
              value={p.points.join('\n')}
              onChange={(e) => updatePhase(idx, { points: e.target.value.split('\n') })}
              rows={Math.max(3, p.points.length)}
              placeholder="Bullet points — one per line"
              className="mt-2 w-full resize-y rounded-md border border-border bg-background/60 px-3 py-1.5 text-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
            />
          </div>
        ))}
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={addPhase}
          className="inline-flex items-center gap-1 rounded-md border border-primary/40 bg-primary/10 px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider text-primary hover:bg-primary/15"
        >
          <Plus className="h-3 w-3" /> Add phase
        </button>
        <button
          type="button"
          onClick={resetDefaults}
          className="inline-flex items-center gap-1 rounded-md border border-border bg-background/60 px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider text-muted-foreground hover:text-foreground"
        >
          <RotateCcw className="h-3 w-3" /> Reset to standard 6
        </button>
      </div>
    </details>
  );
}
