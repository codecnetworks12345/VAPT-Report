'use client';

import type { Stage1ReportData } from '@cyberops/types';

export function SeverityCountsCard({
  counts,
  onChange,
}: {
  counts: Stage1ReportData['counts'];
  onChange: (patch: Partial<Stage1ReportData['counts']>) => void;
}) {
  return (
    <section className="rounded-lg border border-border bg-card/60 p-6 backdrop-blur">
      <h2 className="mb-3 text-sm font-semibold">Severity counts (drives the Overall Risk Chart)</h2>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        {(['critical', 'high', 'medium', 'low', 'info'] as const).map((k) => (
          <label key={k} className="rounded-md border border-border bg-background/40 p-3">
            <span className="block font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
              {k === 'info' ? 'Informational' : k.charAt(0).toUpperCase() + k.slice(1)}
            </span>
            <input
              type="number"
              min={0}
              value={counts[k]}
              onChange={(e) =>
                onChange({
                  [k]: Number.isFinite(Number(e.target.value)) ? Number(e.target.value) : 0,
                } as Partial<Stage1ReportData['counts']>)
              }
              className="mt-1 w-full bg-transparent text-right font-mono text-2xl font-semibold tabular-nums text-foreground/90 focus:outline-none"
            />
          </label>
        ))}
      </div>
    </section>
  );
}
