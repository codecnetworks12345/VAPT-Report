'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Plus } from 'lucide-react';
import type { Stage1TeamMember } from '@cyberops/types';
import { fetchTeamMembers, type ApiTeamMember } from '@/lib/api/team-members';
import type { SaveState } from '@/lib/reports/use-report-persistence';
import {
  CardSummary,
  DeleteRowBtn,
  InlineSelect,
  InlineText,
  Td,
  Th,
  YES_NO,
} from '@/components/report/report-fields';

export function TeamCard({
  rows,
  onChange,
  onSave,
  saveState,
}: {
  rows: Stage1TeamMember[];
  onChange: (rows: Stage1TeamMember[]) => void;
  onSave?: () => void;
  saveState?: SaveState;
}) {
  // Master team catalog (managed under Assessment types → Team).
  const [catalog, setCatalog] = useState<ApiTeamMember[]>([]);
  useEffect(() => {
    let cancelled = false;
    fetchTeamMembers()
      .then((data) => {
        if (!cancelled) setCatalog(data);
      })
      .catch(() => {
        // catalog optional
      });
    return () => {
      cancelled = true;
    };
  }, []);

  function update(idx: number, patch: Partial<Stage1TeamMember>) {
    const next = [...rows];
    next[idx] = { ...next[idx]!, ...patch };
    onChange(next);
  }
  function add() {
    onChange([...rows, { name: '', designation: '', email: '', quals: '', cert_in_listed: 'No' }]);
  }
  function del(idx: number) {
    onChange(rows.filter((_, i) => i !== idx));
  }
  function reloadCatalog() {
    fetchTeamMembers()
      .then(setCatalog)
      .catch(() => {});
  }
  function addFromCatalog(id: string) {
    const m = catalog.find((c) => c.id === id);
    if (!m) return;
    onChange([
      ...rows,
      {
        name: m.name,
        designation: m.designation ?? '',
        email: m.email ?? '',
        quals: m.quals ?? '',
        cert_in_listed: m.certInListed ?? 'No',
      },
    ]);
  }
  return (
    <details className="rounded-lg border border-border bg-card/60 p-6 backdrop-blur">
      <CardSummary
        title={`Auditing Team · ${rows.length}`}
        onSave={onSave}
        saveState={saveState}
      />
      <div className="mt-3 overflow-x-auto">
        <table className="w-max min-w-full text-sm">
          <thead className="bg-secondary/20 text-left">
            <tr className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
              <Th>S.No</Th><Th width="200px">Name</Th><Th width="220px">Designation</Th><Th width="240px">Email</Th><Th width="400px">Qualifications / Certifications</Th><Th width="120px">CERT-In listed?</Th><Th width="40px" />
            </tr>
          </thead>
          <tbody className="divide-y divide-border/60">
            {rows.map((m, idx) => (
              <tr key={idx} className="group hover:bg-secondary/15">
                <Td><span className="px-1 font-mono text-[11px] text-muted-foreground">{idx + 1}</span></Td>
                <Td><InlineText value={m.name} onChange={(v) => update(idx, { name: v })} /></Td>
                <Td><InlineText value={m.designation} onChange={(v) => update(idx, { designation: v })} /></Td>
                <Td><InlineText value={m.email} onChange={(v) => update(idx, { email: v })} /></Td>
                <Td><InlineText value={m.quals} onChange={(v) => update(idx, { quals: v })} /></Td>
                <Td><InlineSelect value={m.cert_in_listed} options={YES_NO} onChange={(v) => update(idx, { cert_in_listed: v })} /></Td>
                <Td><DeleteRowBtn onClick={() => del(idx)} /></Td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={add}
          className="inline-flex items-center gap-1 rounded-md border border-primary/40 bg-primary/10 px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider text-primary hover:bg-primary/15"
        >
          <Plus className="h-3 w-3" /> Add team member
        </button>

        {/* Pull a member from the master Team catalog without re-typing.
            Refetches on focus so members added just now show up. */}
        <select
          value=""
          onFocus={reloadCatalog}
          onChange={(e) => {
            const id = e.target.value;
            if (id) addFromCatalog(id);
          }}
          className="rounded-md border border-border bg-background/60 px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider text-foreground/90 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
        >
          <option value="">+ Add from team…</option>
          {catalog.length === 0 ? (
            <option value="" disabled>
              No saved members — add under Team
            </option>
          ) : (
            catalog.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
                {m.designation ? ` — ${m.designation}` : ''}
              </option>
            ))
          )}
        </select>

        <Link
          href="/assessment-types/team"
          className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground hover:text-foreground"
        >
          Manage team →
        </Link>
      </div>
    </details>
  );
}
