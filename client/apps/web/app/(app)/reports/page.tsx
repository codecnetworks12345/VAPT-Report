'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ChevronRight, FileText, Plus, ShieldAlert } from 'lucide-react';
import { hasCapability } from '@cyberops/types';
import { useCurrentSession } from '@/lib/session-context';
import { fetchProjects, type ApiProject } from '@/lib/api/projects';
import { fetchReports, type ApiReport } from '@/lib/api/reports';
import { cn } from '@/lib/utils';

const FIRST_AUDIT = 'First Audit Report';

export default function ReportsIndexPage() {
  const { session } = useCurrentSession();
  const role = session.role;

  if (!hasCapability(role, 'report:read')) return <Forbidden />;

  const [projects, setProjects] = useState<ApiProject[]>([]);
  const [reports, setReports] = useState<ApiReport[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetchProjects()
      .then((p) => {
        if (!cancelled) setProjects(p);
      })
      .catch((err) => {
        if (!cancelled)
          setLoadError(err instanceof Error ? err.message : 'Failed to load projects');
      });
    fetchReports()
      .then((r) => {
        if (!cancelled) setReports(r);
      })
      .catch(() => {
        // report status is optional
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // First-Audit-Report record per project id.
  const firstAuditByProject = useMemo(() => {
    const map: Record<string, ApiReport> = {};
    for (const r of reports) {
      if (r.projectId && r.reportType === FIRST_AUDIT) map[r.projectId] = r;
    }
    return map;
  }, [reports]);

  return (
    <div className="mx-auto max-w-7xl space-y-6 animate-fade-in">
      <header className="space-y-1">
        <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
          Reports
        </p>
        <h1 className="flex items-center gap-2 text-3xl font-semibold tracking-tight">
          <FileText className="h-7 w-7 text-primary/80" /> Audit reports
        </h1>
        <p className="max-w-3xl text-sm text-muted-foreground">
          Each project gets a First Audit Report. Open a project to fill its Cover &amp; Document
          Control and generate the .docx. Reports are saved against the project.
        </p>
      </header>

      {loadError && (
        <p className="rounded-md border border-severity-critical/40 bg-severity-critical/10 px-3 py-2 text-xs text-severity-critical">
          {loadError}
        </p>
      )}

      {projects.length === 0 ? (
        <EmptyState />
      ) : (
        <section className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/60 text-left font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
                <th className="px-5 py-3 font-semibold">Code</th>
                <th className="px-5 py-3 font-semibold">Project</th>
                <th className="px-5 py-3 font-semibold">Type</th>
                <th className="px-5 py-3 font-semibold">Status</th>
                <th className="px-5 py-3 font-semibold">First Audit Report</th>
                <th className="w-10" />
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {projects.map((p) => {
                const report = firstAuditByProject[p.id];
                return (
                  <tr
                    key={p.id}
                    className="group cursor-pointer transition-colors hover:bg-primary/[0.04]"
                  >
                    <td className="px-5 py-4">
                      <Link
                        href={`/reports/${p.id}/stage1`}
                        className="block font-mono text-xs tabular-nums text-muted-foreground group-hover:text-primary"
                      >
                        {p.code}
                      </Link>
                    </td>
                    <td className="px-5 py-4">
                      <Link href={`/reports/${p.id}/stage1`} className="block">
                        <p className="font-semibold text-foreground group-hover:text-primary">
                          {p.name}
                        </p>
                      </Link>
                    </td>
                    <td className="px-5 py-4">
                      <span className="inline-flex items-center rounded-md bg-secondary px-2 py-0.5 text-xs font-medium text-secondary-foreground">
                        {p.type}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-xs font-medium uppercase tracking-wide text-muted-foreground">
                      {p.status}
                    </td>
                    <td className="px-5 py-4">
                      {report ? (
                        <span className="inline-flex items-center gap-2.5">
                          <span
                            className={cn(
                              'inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider',
                              report.status === 'final'
                                ? 'bg-neon-green/15 text-neon-green'
                                : 'bg-neon-amber/15 text-neon-amber',
                            )}
                          >
                            {report.status}
                          </span>
                          <span className="font-mono text-[11px] tabular-nums text-muted-foreground">
                            {report.documentId}
                          </span>
                        </span>
                      ) : (
                        <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground/50">
                          Not started
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-4 text-right text-muted-foreground/40 group-hover:text-primary">
                      <ChevronRight className="ml-auto h-4 w-4" />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </section>
      )}
    </div>
  );
}

function EmptyState() {
  return (
    <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed border-border bg-card/40 py-16 text-center backdrop-blur">
      <FileText className="h-8 w-8 text-muted-foreground/50" />
      <p className="text-sm font-medium">No projects yet.</p>
      <p className="text-xs text-muted-foreground">
        Add a project first — it will appear here, ready for its audit report.
      </p>
      <Link
        href="/projects"
        className="inline-flex items-center gap-1.5 rounded-md border border-primary/40 bg-primary/10 px-3 py-1.5 text-xs font-medium text-primary hover:bg-primary/20"
      >
        <Plus className="h-3.5 w-3.5" /> Go to Projects
      </Link>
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
            Your role doesn&apos;t hold the <code className="font-mono">report:read</code>{' '}
            capability.
          </p>
        </div>
      </section>
    </div>
  );
}
