'use client';

import { useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import type { Stage1ScopeAsset } from '@cyberops/types';
import { fetchAssessmentTypes } from '@/lib/api/assessment-types';
import type { SaveState } from '@/lib/reports/use-report-persistence';
import {
  CardSummary,
  CRITICALITY,
  DeleteRowBtn,
  InlineSelect,
  InlineText,
  Td,
  Th,
} from '@/components/report/report-fields';

export function ScopeAssetsCard({
  rows,
  onChange,
  onSave,
  saveState,
}: {
  rows: Stage1ScopeAsset[];
  onChange: (rows: Stage1ScopeAsset[]) => void;
  onSave?: () => void;
  saveState?: SaveState;
}) {
  // Asset Description options come straight from the DB assessment-types catalog
  // — the same source the cover's "Type of Audit / Assessment" dropdown uses.
  const [assetOptions, setAssetOptions] = useState<string[]>([]);
  useEffect(() => {
    let cancelled = false;
    fetchAssessmentTypes()
      .then((types) => {
        if (!cancelled) setAssetOptions(types.map((t) => t.name));
      })
      .catch(() => {
        // leave empty — the "no types" hint will show
      });
    return () => {
      cancelled = true;
    };
  }, []);

  function update(idx: number, patch: Partial<Stage1ScopeAsset>) {
    const next = [...rows];
    next[idx] = { ...next[idx]!, ...patch };
    onChange(next);
  }
  function add() {
    onChange([
      ...rows,
      {
        // Default the asset description to the only chosen type when there's just one.
        description: assetOptions.length === 1 ? assetOptions[0]! : '',
        criticality: 'High',
        internal_ip: '',
        url: '',
        public_ip: '',
        location: '',
        hash: '',
        version: '',
        other: '',
      },
    ]);
  }
  function del(idx: number) {
    onChange(rows.filter((_, i) => i !== idx));
  }

  const noTypes = assetOptions.length === 0;

  return (
    <details className="rounded-lg border border-border bg-card/60 p-6 backdrop-blur">
      <CardSummary
        title={`Engagement Scope · ${rows.length}`}
        onSave={onSave}
        saveState={saveState}
      />

      {noTypes && (
        <p className="mt-3 rounded-md border border-neon-amber/40 bg-neon-amber/5 px-3 py-2 text-xs text-muted-foreground">
          No assessment types found. Add them under{' '}
          <span className="font-medium text-foreground">Assessment types → Types of assessment</span>{' '}
          — the asset description options are fetched from there.
        </p>
      )}

      <div className="mt-3 overflow-x-auto">
        <table className="w-max min-w-full text-sm">
          <thead className="bg-secondary/20 text-left">
            <tr className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
              <Th>S.No</Th>
              <Th width="240px">
                Asset Description <span className="text-severity-critical">*</span>
              </Th>
              <Th width="120px">
                Criticality <span className="text-severity-critical">*</span>
              </Th>
              <Th width="140px">Internal IP</Th>
              <Th width="160px">URL</Th>
              <Th width="140px">Public IP</Th>
              <Th width="120px">Location</Th>
              <Th width="150px">Hash</Th>
              <Th width="100px">Version</Th>
              <Th width="160px">Other</Th>
              <Th width="40px" />
            </tr>
          </thead>
          <tbody className="divide-y divide-border/60">
            {rows.map((r, idx) => (
              <tr key={idx} className="group hover:bg-secondary/15">
                <Td>
                  <span className="px-1 font-mono text-[11px] text-muted-foreground">{idx + 1}</span>
                </Td>
                <Td>
                  <InlineSelect
                    value={r.description}
                    options={assetOptions}
                    placeholder={noTypes ? 'No types configured' : 'Select asset type…'}
                    invalid={!r.description}
                    onChange={(v) => update(idx, { description: v })}
                  />
                </Td>
                <Td>
                  <InlineSelect
                    value={r.criticality}
                    options={CRITICALITY}
                    onChange={(v) => update(idx, { criticality: v })}
                  />
                </Td>
                <Td><InlineText value={r.internal_ip} onChange={(v) => update(idx, { internal_ip: v })} placeholder="—" /></Td>
                <Td><InlineText value={r.url} onChange={(v) => update(idx, { url: v })} placeholder="—" /></Td>
                <Td><InlineText value={r.public_ip} onChange={(v) => update(idx, { public_ip: v })} placeholder="—" /></Td>
                <Td><InlineText value={r.location} onChange={(v) => update(idx, { location: v })} placeholder="—" /></Td>
                <Td><InlineText value={r.hash} onChange={(v) => update(idx, { hash: v })} placeholder="appsec only" /></Td>
                <Td><InlineText value={r.version} onChange={(v) => update(idx, { version: v })} placeholder="—" /></Td>
                <Td><InlineText value={r.other} onChange={(v) => update(idx, { other: v })} placeholder="—" /></Td>
                <Td><DeleteRowBtn onClick={() => del(idx)} /></Td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
        <p className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground/70">
          <span className="text-severity-critical">*</span> required · Hash is required for AppSec
          (Web / Mobile / Thick Client) assessments, optional for network
        </p>
        <button
          type="button"
          onClick={add}
          className="inline-flex items-center gap-1 rounded-md border border-primary/40 bg-primary/10 px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider text-primary hover:bg-primary/15"
        >
          <Plus className="h-3 w-3" /> Add scope asset
        </button>
      </div>
    </details>
  );
}
