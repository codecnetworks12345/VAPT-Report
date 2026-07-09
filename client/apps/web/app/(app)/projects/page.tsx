'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ChevronRight,
  Filter,
  MapPin,
  Plus,
  Search,
  ShieldAlert,
  UserPlus,
  X,
} from 'lucide-react';
import {
  hasCapability,
  type Project,
  type ProjectStatus,
  type ProjectType,
} from '@cyberops/types';
import { mockProjects, clientsById, isSlaAtRisk } from '@cyberops/mock-data';
import { useCurrentSession } from '@/lib/session-context';
import { formatDate } from '@/lib/format';
import {
  STATUS_LABEL,
  STATUS_BADGE,
  STATUS_LIFECYCLE_ORDER,
  riskBand,
  RISK_BAND_CLASS,
  RISK_BAND_LABEL,
} from '@/lib/project-display';
import { AddProjectModal } from '@/components/project/add-project-modal';
import { fetchProjects, createProject, toProject } from '@/lib/api/projects';
import { cn } from '@/lib/utils';

const PROJECT_TYPES: ProjectType[] = [
  'VAPT',
  'PT',
  'Config Review',
  'Compliance Audit',
  'Red Team Engagement',
  'Source Code Audit',
];

const STATUS_ORDER_INDEX: Record<ProjectStatus, number> = Object.fromEntries(
  STATUS_LIFECYCLE_ORDER.map((s, i) => [s, i]),
) as Record<ProjectStatus, number>;

export default function ProjectsPage() {
  const { session } = useCurrentSession();
  const role = session.role;

  if (!hasCapability(role, 'projects:read')) return <Forbidden />;

  const canWrite = hasCapability(role, 'projects:write');
  const canAssign = hasCapability(role, 'projects:assign');

  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<ProjectStatus | 'all'>('all');
  const [typeFilter, setTypeFilter] = useState<ProjectType | 'all'>('all');
  const [addOpen, setAddOpen] = useState(false);
  const [serverProjects, setServerProjects] = useState<Project[]>([]);

  // Backend projects merged in front of the demo (mock) catalogue.
  useEffect(() => {
    let cancelled = false;
    fetchProjects()
      .then((rows) => {
        if (!cancelled) setServerProjects(rows.map(toProject));
      })
      .catch(() => {
        // Backend unreachable — show the demo catalogue only.
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const allProjects = useMemo(() => [...serverProjects, ...mockProjects], [serverProjects]);
  const today = useMemo(() => new Date(), []);

  async function handleCreate(input: Parameters<typeof createProject>[0]) {
    const created = await createProject(input);
    setServerProjects((prev) => [toProject(created), ...prev]);
  }

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allProjects
      .filter((p) => {
        if (q) {
          const client = clientsById[p.clientId];
          const hit =
            p.code.toLowerCase().includes(q) ||
            p.name.toLowerCase().includes(q) ||
            (client?.name.toLowerCase().includes(q) ?? false) ||
            (client?.shortCode.toLowerCase().includes(q) ?? false);
          if (!hit) return false;
        }
        if (statusFilter !== 'all' && p.status !== statusFilter) return false;
        if (typeFilter !== 'all' && p.type !== typeFilter) return false;
        return true;
      })
      .sort((a, b) => {
        const sa = STATUS_ORDER_INDEX[a.status];
        const sb = STATUS_ORDER_INDEX[b.status];
        if (sa !== sb) return sa - sb;
        return a.code.localeCompare(b.code);
      });
  }, [allProjects, query, statusFilter, typeFilter]);

  const activeFilterCount =
    (statusFilter === 'all' ? 0 : 1) + (typeFilter === 'all' ? 0 : 1);

  function clearFilters() {
    setQuery('');
    setStatusFilter('all');
    setTypeFilter('all');
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6 animate-fade-in">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
            Projects
          </p>
          <h1 className="text-3xl font-semibold tracking-tight">All projects</h1>
          <p className="text-sm text-muted-foreground">
            {allProjects.length} total · {filtered.length} matching
          </p>
        </div>
        <div className="flex gap-2">
          {canAssign && (
            <button
              type="button"
              disabled
              title="Allocation flow ships in a later session"
              className="inline-flex items-center gap-1.5 rounded-md border border-border bg-card/60 px-3 py-2 text-sm font-medium text-foreground opacity-60"
            >
              <UserPlus className="h-4 w-4" />
              Allocate
            </button>
          )}
          {canWrite && (
            <button
              type="button"
              onClick={() => setAddOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-md border border-primary/40 bg-primary/10 px-3 py-2 text-sm font-medium text-primary transition-colors hover:bg-primary/20"
            >
              <Plus className="h-4 w-4" />
              Add project
            </button>
          )}
        </div>
      </header>

      <section className="rounded-lg border border-border bg-card/60 p-4 backdrop-blur">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by code, project, or client…"
              className="w-full rounded-md border border-border bg-background/60 py-2 pl-9 pr-3 text-sm placeholder:text-muted-foreground/70 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            <FilterSelect
              value={statusFilter}
              onChange={(v) => setStatusFilter(v as ProjectStatus | 'all')}
              label="Status"
              options={[
                { value: 'all', label: 'All statuses' },
                ...STATUS_LIFECYCLE_ORDER.map((s) => ({ value: s, label: STATUS_LABEL[s] })),
              ]}
            />
            <FilterSelect
              value={typeFilter}
              onChange={(v) => setTypeFilter(v as ProjectType | 'all')}
              label="Type"
              options={[
                { value: 'all', label: 'All types' },
                ...PROJECT_TYPES.map((t) => ({ value: t, label: t })),
              ]}
            />
            {activeFilterCount > 0 && (
              <button
                type="button"
                onClick={clearFilters}
                className="inline-flex items-center gap-1 rounded-md border border-border bg-background/60 px-2 py-2 text-xs text-muted-foreground hover:text-foreground"
              >
                <X className="h-3 w-3" /> Clear {activeFilterCount}
              </button>
            )}
          </div>
        </div>
      </section>

      {filtered.length === 0 ? (
        <EmptyState onClear={clearFilters} />
      ) : (
        <ProjectTable rows={filtered} today={today} />
      )}

      <AddProjectModal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        onCreate={handleCreate}
      />
    </div>
  );
}

function ProjectTable({ rows, today }: { rows: Project[]; today: Date }) {
  return (
    <div className="overflow-hidden rounded-lg border border-border bg-card/40 backdrop-blur">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-secondary/30 text-left">
            <tr className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
              <th className="px-4 py-2.5 font-medium">Code</th>
              <th className="px-4 py-2.5 font-medium">Project</th>
              <th className="px-4 py-2.5 font-medium">Type</th>
              <th className="px-4 py-2.5 font-medium">Status</th>
              <th className="px-4 py-2.5 font-medium">Risk</th>
              <th className="px-4 py-2.5 font-medium">Progress</th>
              <th className="px-4 py-2.5 text-right font-medium">Target end</th>
              <th className="w-8" />
            </tr>
          </thead>
          <tbody className="divide-y divide-border/60">
            {rows.map((p) => {
              const client = clientsById[p.clientId];
              const status = STATUS_BADGE[p.status];
              const band = riskBand(p.riskScore);
              const atRisk = isSlaAtRisk(p, today);
              return (
                <tr
                  key={p.id}
                  className="group cursor-pointer transition-colors hover:bg-secondary/30"
                >
                  <td className="px-4 py-3">
                    <Link
                      href={`/projects/${p.id}`}
                      className="block font-mono text-xs tabular-nums text-foreground/90 outline-none group-hover:text-primary"
                    >
                      {p.code}
                    </Link>
                  </td>
                  <td className="px-4 py-3">
                    <Link href={`/projects/${p.id}`} className="block outline-none">
                      <p className="truncate text-sm font-medium text-foreground group-hover:text-primary">
                        {p.name}
                      </p>
                      {client && (
                        <p className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                          {client.shortCode} · {client.city ?? '—'}
                          {p.isOnsite && (
                            <span className="ml-1.5 inline-flex items-center gap-0.5 text-amber-400">
                              <MapPin className="h-2.5 w-2.5" /> onsite
                            </span>
                          )}
                        </p>
                      )}
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-xs text-foreground/80">{p.type}</td>
                  <td className="px-4 py-3">
                    <span
                      className={cn(
                        'inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider',
                        status.text,
                      )}
                    >
                      <span className={cn('h-1.5 w-1.5 rounded-full', status.dot)} />
                      {STATUS_LABEL[p.status]}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={cn(
                        'inline-flex items-center gap-1 rounded border px-1.5 py-px font-mono text-[10px] uppercase tracking-wider',
                        RISK_BAND_CLASS[band],
                      )}
                    >
                      {RISK_BAND_LABEL[band]} · {p.riskScore}
                    </span>
                  </td>
                  <td className="px-4 py-3 min-w-[140px]">
                    <ProgressBar value={p.progressPercent} />
                  </td>
                  <td className="px-4 py-3 text-right">
                    {p.targetEndDate ? (
                      <div className="flex flex-col items-end">
                        <span
                          className={cn(
                            'font-mono text-xs tabular-nums',
                            atRisk ? 'text-severity-critical' : 'text-muted-foreground',
                          )}
                        >
                          {formatDate(p.targetEndDate)}
                        </span>
                        {atRisk && (
                          <span className="mt-0.5 inline-flex items-center gap-0.5 font-mono text-[9px] uppercase tracking-wider text-severity-critical">
                            <AlertTriangle className="h-2.5 w-2.5" /> overdue
                          </span>
                        )}
                      </div>
                    ) : (
                      <span className="font-mono text-xs text-muted-foreground/60">—</span>
                    )}
                  </td>
                  <td className="px-2 py-3 text-muted-foreground/60 group-hover:text-primary">
                    <ChevronRight className="h-4 w-4" />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function ProgressBar({ value }: { value: number }) {
  const clamped = Math.max(0, Math.min(100, value));
  return (
    <div className="space-y-1">
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-secondary/60">
        <div
          className="h-full rounded-full bg-primary/80"
          style={{ width: `${clamped}%` }}
        />
      </div>
      <p className="font-mono text-[10px] tabular-nums text-muted-foreground">{clamped}%</p>
    </div>
  );
}

function FilterSelect({
  value,
  onChange,
  label,
  options,
}: {
  value: string;
  onChange: (v: string) => void;
  label: string;
  options: Array<{ value: string; label: string }>;
}) {
  return (
    <label className="flex items-center gap-1.5 rounded-md border border-border bg-background/60 px-2.5 py-2 text-xs">
      <Filter className="h-3 w-3 text-muted-foreground" />
      <span className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
        {label}
      </span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="bg-transparent text-foreground outline-none"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}

function EmptyState({ onClear }: { onClear: () => void }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed border-border bg-card/40 py-16 text-center backdrop-blur">
      <p className="text-sm font-medium">No projects match your filters.</p>
      <p className="text-xs text-muted-foreground">
        Try widening the status or type filter, or clear filters to start over.
      </p>
      <button
        type="button"
        onClick={onClear}
        className="rounded-md border border-border bg-secondary/40 px-3 py-1.5 text-xs font-medium hover:bg-secondary/60"
      >
        Clear filters
      </button>
    </div>
  );
}

function Forbidden() {
  return (
    <div className="mx-auto max-w-2xl">
      <section className="flex items-start gap-3 rounded-lg border border-severity-critical/40 bg-severity-critical/5 p-6">
        <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-severity-critical" />
        <div className="space-y-1 text-sm">
          <p className="font-semibold text-severity-critical">Access restricted</p>
          <p className="text-muted-foreground">
            Your role doesn&apos;t hold the{' '}
            <code className="font-mono">projects:read</code> capability. Switch role from the top
            bar to view the projects module.
          </p>
        </div>
      </section>
    </div>
  );
}

