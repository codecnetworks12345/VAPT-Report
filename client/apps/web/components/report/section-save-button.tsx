'use client';

import { Check, Loader2, Save } from 'lucide-react';
import type { SaveState } from '@/lib/reports/use-report-persistence';
import { cn } from '@/lib/utils';

/**
 * Compact per-section save control used in each report section header. Shows
 * its own saving / saved / error state so sections save independently.
 */
export function SectionSaveButton({
  state,
  onClick,
  label = 'Save section',
}: {
  state: SaveState;
  onClick: () => void;
  label?: string;
}) {
  const saving = state.kind === 'saving';
  return (
    <div
      className="flex items-center gap-2"
      onClick={(e) => {
        // Keep clicks from toggling the surrounding <details> section.
        e.stopPropagation();
        e.preventDefault();
      }}
    >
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
          <Check className="h-3 w-3" /> Saved
        </span>
      )}
      <button
        type="button"
        onClick={onClick}
        disabled={saving}
        className={cn(
          'inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium transition-colors',
          saving
            ? 'border-border bg-card/60 text-muted-foreground opacity-70'
            : 'border-primary/40 bg-primary/10 text-primary hover:bg-primary/15',
        )}
      >
        {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
        {label}
      </button>
    </div>
  );
}
