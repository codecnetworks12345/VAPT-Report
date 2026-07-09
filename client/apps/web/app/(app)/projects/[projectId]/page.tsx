'use client';

import { use, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowLeft,
  Building2,
  CalendarClock,
  CheckCircle2,
  Circle,
  ExternalLink,
  FileText,
  Layers,
  Loader2,
  Lock,
  MapPin,
  Paperclip,
  PauseCircle,
  Pencil,
  Receipt,
  Save,
  ScrollText,
  ShieldAlert,
  Star,
  Target,
  Upload,
  Users,
  X,
} from 'lucide-react';
import {
  hasCapability,
  type EngagementBlocker,
  type PrereqStatus,
  type Project,
  type User,
} from '@cyberops/types';
import {
  projectsById,
  clientsById,
  usersById,
  engagementByProjectId,
  prereqsByProjectId,
  attachmentsByProjectId,
  scopeAssetsByProjectId,
  isIntakeStageStatus,
  intakeAgeDays,
} from '@cyberops/mock-data';
import { useCurrentSession } from '@/lib/session-context';
import { fetchProjects, updateProject, type ApiProject } from '@/lib/api/projects';
import { formatDate, formatINR } from '@/lib/format';
import {
  STATUS_LABEL,
  STATUS_BADGE,
  LIFECYCLE_STEPS,
  lifecycleStepIndex,
  riskBand,
  RISK_BAND_CLASS,
  RISK_BAND_LABEL,
} from '@/lib/project-display';
import { cn } from '@/lib/utils';

interface PageProps {
  params: Promise<{ projectId: string }>;
}

export default function ProjectDetailPage({ params }: PageProps) {
  const { projectId } = use(params);
  const { session } = useCurrentSession();
  const role = session.role;

  if (!hasCapability(role, 'projects:read')) return <Forbidden />;
  const canWrite = hasCapability(role, 'projects:write');

  const mockProject = projectsById[projectId];
  const [realProject, setRealProject] = useState<ApiProject | null>(null);
  const [resolving, setResolving] = useState<boolean>(!mockProject);

  useEffect(() => {
    if (mockProject) return;
    let cancelled = false;
    fetchProjects()
      .then((ps) => {
        if (cancelled) return;
        setRealProject(ps.find((p) => p.id === projectId) ?? null);
        setResolving(false);
      })
      .catch(() => {
        if (!cancelled) setResolving(false);
      });
    return () => {
      cancelled = true;
    };
  }, [mockProject, projectId]);

  if (mockProject) return <MockProjectDetail project={mockProject} />;
  if (resolving) return <ResolvingState />;
  if (realProject)
    return <RealProjectDetail project={realProject} canWrite={canWrite} onUpdated={setRealProject} />;
  return <NotFound projectId={projectId} />;
}

/* ═══════════════ Rich (mock) project detail ═══════════════ */

const PREREQ_CATEGORIES = ['Scope', 'Credentials', 'Access', 'Documentation', 'Tools', 'Approval'] as const;

const BLOCKER_LABEL: Record<EngagementBlocker, string> = {
  nda_pending: 'NDA pending',
  sow_pending: 'SOW pending',
  po_pending: 'PO pending',
  roe_unsigned: 'RoE unsigned',
  scope_incomplete: 'Scope incomplete',
  credentials_pending: 'Credentials pending',
  access_pending: 'Access pending',
  no_lead_assigned: 'No lead assigned',
  no_team_allocated: 'No team allocated',
};

const PREREQ_BADGE: Record<PrereqStatus, { label: string; cls: string }> = {
  pending: { label: 'Pending', cls: 'border-border text-muted-foreground' },
  received: { label: 'Received', cls: 'border-cyan-400/40 bg-cyan-400/10 text-cyan-400' },
  incomplete: { label: 'Incomplete', cls: 'border-amber-400/40 bg-amber-400/10 text-amber-400' },
  approved: { label: 'Approved', cls: 'border-emerald-400/40 bg-emerald-400/10 text-emerald-400' },
  na: { label: 'N/A', cls: 'border-border text-muted-foreground/60' },
};

const SCAN_BADGE: Record<'pending' | 'clean' | 'infected' | 'unsupported', { label: string; cls: string }> = {
  clean: { label: 'Clean', cls: 'border-emerald-400/40 text-emerald-400' },
  pending: { label: 'Pending', cls: 'border-border text-muted-foreground' },
  infected: { label: 'Infected', cls: 'border-red-400/40 text-red-400' },
  unsupported: { label: 'Unsupported', cls: 'border-amber-400/40 text-amber-400' },
};

const ENV_TONE: Record<'production' | 'staging' | 'dev' | 'uat', string> = {
  production: 'text-red-400',
  staging: 'text-amber-400',
  uat: 'text-cyan-400',
  dev: 'text-muted-foreground',
};

function formatBytes(bytes: number): string {
  if (bytes >= 1024 * 1024) return `${(bytes / 1048576).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

function MockProjectDetail({ project }: { project: Project }) {
  const client = clientsById[project.clientId];
  const am = usersById[project.accountManagerId];
  const tl = project.technicalLeadId ? usersById[project.technicalLeadId] : undefined;
  const assignees = project.assigneeIds.map((id) => usersById[id]).filter((u): u is User => Boolean(u));
  const status = STATUS_BADGE[project.status];
  const band = riskBand(project.riskScore);
  const stepIdx = lifecycleStepIndex(project.status);
  const intake = isIntakeStageStatus(project.status);

  return (
    <div className="mx-auto max-w-6xl space-y-6 animate-fade-in">
      <Link
        href="/projects"
        className="inline-flex items-center gap-1.5 text-xs text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="h-3 w-3" /> All projects
      </Link>

      {/* Header */}
      <header className="space-y-2">
        <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
          {project.code}
        </p>
        <h1 className="text-3xl font-semibold tracking-tight">{project.name}</h1>
        <div className="flex flex-wrap items-center gap-2">
          <span className={cn('inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider', status.text)}>
            <span className={cn('h-1.5 w-1.5 rounded-full', status.dot)} />
            {STATUS_LABEL[project.status]}
          </span>
          <span className="rounded-md border border-border bg-secondary/40 px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-foreground/80">
            {project.type}
          </span>
          <span className={cn('rounded border px-1.5 py-px font-mono text-[10px] uppercase tracking-wider', RISK_BAND_CLASS[band])}>
            Risk · {RISK_BAND_LABEL[band]} ({project.riskScore})
          </span>
        </div>
      </header>

      <LifecycleStrip status={project.status} stepIdx={stepIdx} />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          {intake && <IntakeSection project={project} />}
          <Overview project={project} />
          <Scope project={project} />
          <Team am={am} tl={tl} assignees={assignees} />
        </div>

        <div className="space-y-5">
          {client && <ClientCard client={client} />}
          <TimelineCard project={project} />
          <CommercialCard project={project} />
          <StandardsCard project={project} />
        </div>
      </div>
    </div>
  );
}

function IntakeSection({ project }: { project: Project }) {
  const summary = engagementByProjectId[project.id];
  const prereqs = prereqsByProjectId(project.id);
  const attachments = attachmentsByProjectId(project.id);
  const scopeAssets = scopeAssetsByProjectId(project.id);
  const age = intakeAgeDays(project);
  const stale = age > 7;

  const received = prereqs.filter((p) => p.status === 'received' || p.status === 'approved').length;
  const approved = prereqs.filter((p) => p.status === 'approved').length;

  return (
    <section className="rounded-lg border border-border bg-card/60 p-6 backdrop-blur">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-sm font-semibold">
            <Building2 className="h-4 w-4 text-primary" /> Intake
          </h2>
          <p className="mt-0.5 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
            Project in intake phase ·{' '}
            <span className={stale ? 'text-severity-critical' : ''}>
              age {age}d{stale ? ' (stale > 7d)' : ''}
            </span>
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span
            className={cn(
              'inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider',
              summary?.roeSigned ? 'border-emerald-400/40 text-emerald-400' : 'border-amber-400/40 text-amber-400',
            )}
          >
            RoE · {summary?.roeSigned ? 'signed' : 'unsigned'}
          </span>
          <Link
            href="/engagements"
            className="inline-flex items-center gap-1 rounded-md border border-border bg-background/60 px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-muted-foreground hover:text-foreground"
          >
            Triage <ExternalLink className="h-2.5 w-2.5" />
          </Link>
        </div>
      </div>

      {summary && summary.blockers.length > 0 && (
        <div className="mt-4 rounded-md border border-amber-400/40 bg-amber-400/5 p-3">
          <p className="mb-2 flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-amber-400">
            <AlertTriangle className="h-3 w-3" /> {summary.blockers.length} blockers
          </p>
          <div className="flex flex-wrap gap-1.5">
            {summary.blockers.map((b) => (
              <span
                key={b}
                className="rounded border border-amber-400/40 bg-amber-400/10 px-1.5 py-px font-mono text-[10px] uppercase tracking-wider text-amber-400"
              >
                {BLOCKER_LABEL[b]}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Prerequisites */}
      <div className="mt-5">
        <p className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
          <Paperclip className="h-3 w-3" /> Prerequisites
          <span className="text-foreground/70">
            {approved} approved · {received} received / {prereqs.length}
          </span>
        </p>
        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-secondary/60">
          <div className="flex h-full">
            <div className="h-full bg-emerald-400/70" style={{ width: `${pct(approved, prereqs.length)}%` }} />
            <div className="h-full bg-cyan-400/60" style={{ width: `${pct(received - approved, prereqs.length)}%` }} />
          </div>
        </div>

        <div className="mt-3 space-y-4">
          {PREREQ_CATEGORIES.map((cat) => {
            const items = prereqs.filter((p) => p.category === cat);
            if (!items.length) return null;
            return (
              <div key={cat}>
                <p className="mb-1.5 font-mono text-[10px] uppercase tracking-wider text-muted-foreground/70">{cat}</p>
                <div className="space-y-1.5">
                  {items.map((item) => {
                    const done = item.status === 'received' || item.status === 'approved';
                    const badge = PREREQ_BADGE[item.status];
                    return (
                      <div
                        key={item.id}
                        className="flex items-center gap-3 rounded-md border border-border/70 bg-background/40 px-3 py-2"
                      >
                        {done ? (
                          item.status === 'approved' ? (
                            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                          ) : (
                            <CheckCircle2 className="h-4 w-4 shrink-0 text-cyan-400" />
                          )
                        ) : (
                          <Circle className="h-4 w-4 shrink-0 text-muted-foreground/40" />
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm text-foreground/90">
                            {item.label}
                            {!item.required && (
                              <span className="ml-1.5 font-mono text-[9px] uppercase tracking-wider text-muted-foreground/60">
                                optional
                              </span>
                            )}
                          </p>
                          {item.notes && <p className="truncate text-xs text-muted-foreground">{item.notes}</p>}
                        </div>
                        {item.receivedAt && (
                          <span className="font-mono text-[10px] tabular-nums text-muted-foreground">
                            {formatDate(item.receivedAt)}
                          </span>
                        )}
                        <span className={cn('rounded border px-1.5 py-px font-mono text-[9px] uppercase tracking-wider', badge.cls)}>
                          {badge.label}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Scope assets */}
      <div className="mt-5">
        <p className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
          <Target className="h-3 w-3" /> Scope assets <span className="text-foreground/70">{scopeAssets.length}</span>
        </p>
        {scopeAssets.length === 0 ? (
          <p className="mt-2 text-xs text-muted-foreground">
            No scope assets recorded — testing cannot start until at least one is captured.
          </p>
        ) : (
          <div className="mt-2 space-y-1.5">
            {scopeAssets.map((a) => (
              <div key={a.id} className="flex items-center gap-3 rounded-md border border-border/70 bg-background/40 px-3 py-2 text-sm">
                <span className="font-medium text-foreground/90">{a.name}</span>
                <span className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">{a.type}</span>
                <span className="truncate font-mono text-xs text-muted-foreground">{a.value}</span>
                <span className={cn('ml-auto font-mono text-[10px] uppercase tracking-wider', ENV_TONE[a.environment])}>
                  {a.environment}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Attachments */}
      <div className="mt-5">
        <p className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
          <Paperclip className="h-3 w-3" /> Attachments <span className="text-foreground/70">{attachments.length} files</span>
        </p>
        <div className="mt-2 space-y-1.5">
          {attachments.map((f) => {
            const scan = SCAN_BADGE[f.scanStatus];
            const uploader = usersById[f.uploadedById];
            return (
              <div key={f.id} className="flex items-center gap-3 rounded-md border border-border/70 bg-background/40 px-3 py-2">
                <FileText className="h-4 w-4 shrink-0 text-muted-foreground" />
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-1.5 truncate text-sm text-foreground/90">
                    {f.name}
                    {f.encrypted && <Lock className="h-3 w-3 text-muted-foreground" />}
                  </p>
                  <p className="truncate font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                    {f.kind} · {formatBytes(f.sizeBytes)} · {uploader?.name ?? '—'} · {formatDate(f.uploadedAt)}
                  </p>
                </div>
                <span className={cn('rounded border px-1.5 py-px font-mono text-[9px] uppercase tracking-wider', scan.cls)}>
                  {scan.label}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function Overview({ project }: { project: Project }) {
  return (
    <section className="rounded-lg border border-border bg-card/60 p-6 backdrop-blur">
      <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold">
        <Layers className="h-4 w-4 text-primary" /> Overview
      </h2>
      {project.description ? (
        <p className="text-sm leading-relaxed text-foreground/90">{project.description}</p>
      ) : (
        <p className="text-sm text-muted-foreground">No description recorded.</p>
      )}
      <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-3">
        <div className="rounded-md border border-border/70 bg-background/40 p-3">
          <p className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">Progress</p>
          <p className="mt-0.5 text-sm font-semibold">{project.progressPercent}%</p>
          <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-secondary/60">
            <div className="h-full rounded-full bg-primary/80" style={{ width: `${project.progressPercent}%` }} />
          </div>
        </div>
        <MetaTile label="SLA window" value={`${project.slaDays} days`} />
        {project.reason && <MetaTile label="Reason" value={project.reason} />}
        {project.unit && <MetaTile label="Unit" value={project.unit} />}
      </div>
    </section>
  );
}

function Scope({ project }: { project: Project }) {
  return (
    <section className="rounded-lg border border-border bg-card/60 p-6 backdrop-blur">
      <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold">
        <Target className="h-4 w-4 text-primary" /> Scope
      </h2>
      <p className="mb-1.5 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">Scope types</p>
      <div className="flex flex-wrap gap-1.5">
        {project.scopeTypes.map((s) => (
          <span key={s} className="rounded-md border border-border bg-secondary/40 px-2 py-0.5 font-mono text-[11px] text-foreground/90">
            {s}
          </span>
        ))}
      </div>
      {project.scopeNotes && (
        <div className="mt-3">
          <p className="mb-1.5 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">Scope notes</p>
          <p className="text-sm leading-relaxed text-foreground/90">{project.scopeNotes}</p>
        </div>
      )}
    </section>
  );
}

function Team({ am, tl, assignees }: { am?: User; tl?: User; assignees: User[] }) {
  return (
    <section className="rounded-lg border border-border bg-card/60 p-6 backdrop-blur">
      <h2 className="mb-4 flex items-center gap-2 text-sm font-semibold">
        <Users className="h-4 w-4 text-primary" /> Team
      </h2>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <PersonRow label="Account manager" icon={<Star className="h-3 w-3 text-amber-400" />} user={am} />
        <PersonRow label="Technical lead" icon={<ShieldAlert className="h-3 w-3 text-cyan-400" />} user={tl} />
      </div>
      <p className="mt-4 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
        Assignees · {assignees.length}
      </p>
      {assignees.length === 0 ? (
        <p className="mt-1 text-sm text-muted-foreground">No auditors allocated yet.</p>
      ) : (
        <div className="mt-1.5 flex flex-wrap gap-1.5">
          {assignees.map((u) => (
            <span key={u.id} className="rounded-md border border-border bg-secondary/40 px-2 py-0.5 text-xs text-foreground/90">
              {u.name}
            </span>
          ))}
        </div>
      )}
    </section>
  );
}

function PersonRow({ label, icon, user }: { label: string; icon: React.ReactNode; user?: User }) {
  return (
    <div className="rounded-md border border-border/70 bg-background/40 p-3">
      <p className="mb-1 flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
        {icon} {label}
      </p>
      {user ? (
        <>
          <p className="text-sm font-semibold text-foreground">{user.name}</p>
          {user.designation && <p className="text-xs text-muted-foreground">{user.designation}</p>}
        </>
      ) : (
        <p className="text-sm text-muted-foreground">Not assigned</p>
      )}
    </div>
  );
}

/* ── Sidebar cards ── */

function SideCard({ title, icon, children }: { title: string; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="rounded-lg border border-border bg-card/60 p-5 backdrop-blur">
      <h2 className="mb-3 flex items-center gap-2 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
        {icon} {title}
      </h2>
      {children}
    </section>
  );
}

function ClientCard({ client }: { client: { name: string; shortCode: string; city?: string; stateUT: string; sector: string; orgCategory?: string } }) {
  return (
    <SideCard title="Client" icon={<Building2 className="h-3.5 w-3.5" />}>
      <p className="text-base font-semibold text-foreground">{client.name}</p>
      <p className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
        {client.shortCode} · {client.city ? `${client.city}, ` : ''}{client.stateUT}
      </p>
      <p className="mt-2 text-sm text-foreground/80">{client.sector}</p>
    </SideCard>
  );
}

function TimelineCard({ project }: { project: Project }) {
  return (
    <SideCard title="Timeline" icon={<CalendarClock className="h-3.5 w-3.5" />}>
      <dl className="space-y-2 text-sm">
        <Row k="Started" v={project.createdAt ? formatDate(project.createdAt) : '—'} />
        <Row k="Target end" v={project.targetEndDate ? formatDate(project.targetEndDate) : '—'} />
        <Row k="Last updated" v={project.updatedAt ? formatDate(project.updatedAt) : '—'} />
      </dl>
    </SideCard>
  );
}

function CommercialCard({ project }: { project: Project }) {
  return (
    <SideCard title="Commercial" icon={<Receipt className="h-3.5 w-3.5" />}>
      <dl className="space-y-2 text-sm">
        <Row k="PO number" v={project.poNumber ?? '—'} mono />
        <Row k="PO value" v={project.poValue ? formatINR(project.poValue) : '—'} />
      </dl>
    </SideCard>
  );
}

function StandardsCard({ project }: { project: Project }) {
  if (!project.standards.length) return null;
  return (
    <SideCard title="Standards" icon={<ScrollText className="h-3.5 w-3.5" />}>
      <div className="flex flex-wrap gap-1.5">
        {project.standards.map((s) => (
          <span key={s} className="rounded border border-primary/40 bg-primary/10 px-1.5 py-px font-mono text-[10px] uppercase tracking-wider text-primary">
            {s}
          </span>
        ))}
      </div>
    </SideCard>
  );
}

function Row({ k, v, mono }: { k: string; v: string; mono?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <dt className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">{k}</dt>
      <dd className={cn('text-right text-foreground/90', mono && 'font-mono text-xs')}>{v}</dd>
    </div>
  );
}

function MetaTile({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md border border-border/70 bg-background/40 p-3">
      <p className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">{label}</p>
      <p className="mt-0.5 text-sm font-medium text-foreground/90">{value}</p>
    </div>
  );
}

function pct(part: number, total: number): number {
  if (total <= 0) return 0;
  return Math.max(0, Math.min(100, Math.round((part / total) * 100)));
}

/* ═══════════════ Lifecycle strip (shared) ═══════════════ */

function LifecycleStrip({ status, stepIdx }: { status: Project['status']; stepIdx: number }) {
  if (status === 'on_hold') {
    return (
      <section className="flex items-center gap-3 rounded-lg border border-severity-critical/40 bg-severity-critical/5 p-4">
        <PauseCircle className="h-5 w-5 shrink-0 text-severity-critical" />
        <div className="text-sm">
          <p className="font-semibold text-severity-critical">Project on hold</p>
          <p className="text-xs text-muted-foreground">Lifecycle progression is paused.</p>
        </div>
      </section>
    );
  }
  return (
    <section className="rounded-lg border border-border bg-card/60 p-4 backdrop-blur">
      <div className="flex items-center justify-between gap-1">
        {LIFECYCLE_STEPS.map((step, idx) => {
          const state: 'done' | 'current' | 'future' =
            idx < stepIdx ? 'done' : idx === stepIdx ? 'current' : 'future';
          return (
            <div key={step.key} className="flex flex-1 flex-col items-center gap-2">
              <div className="flex w-full items-center">
                <span
                  className={cn(
                    'flex h-7 w-7 shrink-0 items-center justify-center rounded-full border font-mono text-[10px] font-semibold',
                    state === 'done' && 'border-neon-green/50 bg-neon-green/10 text-neon-green',
                    state === 'current' && 'border-primary/60 bg-primary/15 text-primary shadow-glow-sm',
                    state === 'future' && 'border-border bg-secondary/40 text-muted-foreground',
                  )}
                >
                  {idx + 1}
                </span>
                {idx < LIFECYCLE_STEPS.length - 1 && (
                  <span className={cn('mx-1 h-px flex-1', idx < stepIdx ? 'bg-neon-green/40' : 'bg-border')} />
                )}
              </div>
              <span
                className={cn(
                  'font-mono text-[10px] uppercase tracking-wider',
                  state === 'current' ? 'text-primary' : 'text-muted-foreground',
                )}
              >
                {step.label}
              </span>
            </div>
          );
        })}
      </div>
    </section>
  );
}

/* ═══════════════ Real (backend) project detail — editable ═══════════════ */

const PROJECT_TYPE_OPTIONS = ['VAPT', 'PT', 'Config Review', 'Compliance Audit', 'Red Team Engagement', 'Source Code Audit'];
const PROJECT_STATUS_OPTIONS = Object.entries(STATUS_LABEL) as Array<[Project['status'], string]>;

function RealProjectDetail({
  project,
  canWrite,
  onUpdated,
}: {
  project: ApiProject;
  canWrite: boolean;
  onUpdated: (p: ApiProject) => void;
}) {
  const status = project.status as Project['status'];
  const stepIdx = lifecycleStepIndex(status);
  const label = STATUS_LABEL[status] ?? project.status;
  const badge = STATUS_BADGE[status]?.text ?? 'text-muted-foreground';

  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({
    code: project.code,
    name: project.name,
    type: project.type,
    status: project.status,
    targetEndDate: project.targetEndDate ? project.targetEndDate.slice(0, 10) : '',
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function startEdit() {
    setForm({
      code: project.code,
      name: project.name,
      type: project.type,
      status: project.status,
      targetEndDate: project.targetEndDate ? project.targetEndDate.slice(0, 10) : '',
    });
    setError(null);
    setEditing(true);
  }

  async function save() {
    if (!form.code.trim() || !form.name.trim()) {
      setError('Code and name are required.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const updated = await updateProject(project.id, {
        code: form.code.trim(),
        name: form.name.trim(),
        type: form.type as Project['type'],
        status: form.status as Project['status'],
        targetEndDate: form.targetEndDate || '',
      });
      onUpdated(updated);
      setEditing(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save project.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6 animate-fade-in">
      <Link href="/projects" className="inline-flex items-center gap-1.5 text-xs text-muted-foreground transition-colors hover:text-foreground">
        <ArrowLeft className="h-3 w-3" /> All projects
      </Link>

      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
            {project.code} · {project.type}
          </p>
          <h1 className="text-3xl font-semibold tracking-tight">{project.name}</h1>
          <span className={cn('mt-1 inline-flex items-center font-mono text-[11px] uppercase tracking-wider', badge)}>{label}</span>
        </div>
        <Link
          href={`/reports/${project.id}/stage1`}
          className="inline-flex items-center gap-1.5 rounded-md border border-primary/40 bg-primary/10 px-4 py-2 text-sm font-medium text-primary transition-colors hover:bg-primary/15"
        >
          <FileText className="h-4 w-4" /> Open First Audit Report
        </Link>
      </header>

      <LifecycleStrip status={status} stepIdx={stepIdx} />

      <section className="rounded-lg border border-border bg-card/60 p-6 backdrop-blur">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-sm font-semibold">Project details</h2>
          {!editing && canWrite && (
            <button
              type="button"
              onClick={startEdit}
              className="inline-flex items-center gap-1.5 rounded-md border border-border bg-background/60 px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-secondary/40"
            >
              <Pencil className="h-3.5 w-3.5" /> Edit
            </button>
          )}
        </div>

        {editing ? (
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <EditField label="Code">
                <input type="text" value={form.code} onChange={(e) => setForm((f) => ({ ...f, code: e.target.value }))} className={editInputClass} />
              </EditField>
              <EditField label="Name">
                <input type="text" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} className={editInputClass} />
              </EditField>
              <EditField label="Type">
                <select value={form.type} onChange={(e) => setForm((f) => ({ ...f, type: e.target.value }))} className={editInputClass}>
                  {PROJECT_TYPE_OPTIONS.map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </EditField>
              <EditField label="Status">
                <select value={form.status} onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))} className={editInputClass}>
                  {PROJECT_STATUS_OPTIONS.map(([value, text]) => (
                    <option key={value} value={value}>{text}</option>
                  ))}
                </select>
              </EditField>
              <EditField label="Target end date">
                <input type="date" value={form.targetEndDate} onChange={(e) => setForm((f) => ({ ...f, targetEndDate: e.target.value }))} className={editInputClass} />
              </EditField>
            </div>

            {error && (
              <p className="rounded-md border border-severity-critical/40 bg-severity-critical/10 px-3 py-2 text-xs text-severity-critical">{error}</p>
            )}

            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setEditing(false)} disabled={saving} className="inline-flex items-center gap-1.5 rounded-md border border-border bg-background/60 px-4 py-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground disabled:opacity-60">
                <X className="h-4 w-4" /> Cancel
              </button>
              <button type="button" onClick={save} disabled={saving} className="inline-flex items-center gap-1.5 rounded-md border border-primary/40 bg-primary/10 px-4 py-2 text-sm font-medium text-primary transition-colors hover:bg-primary/20 disabled:cursor-not-allowed disabled:opacity-60">
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                Save changes
              </button>
            </div>
          </div>
        ) : (
          <dl className="grid grid-cols-1 gap-x-8 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
            <DetailRow label="Code" value={project.code} mono />
            <DetailRow label="Type" value={project.type} />
            <DetailRow label="Status" value={label} />
            <DetailRow label="Target end date" value={project.targetEndDate ? formatDate(project.targetEndDate) : '—'} />
            <DetailRow label="Created" value={formatDate(project.createdAt)} />
            <DetailRow label="Last updated" value={formatDate(project.updatedAt)} />
            <DetailRow label="Project id" value={project.id} mono />
          </dl>
        )}
      </section>
    </div>
  );
}

const editInputClass =
  'w-full rounded-md border border-border bg-background/60 px-3 py-1.5 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary';

function EditField({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-muted-foreground">{label}</span>
      {children}
    </label>
  );
}

function DetailRow({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div>
      <dt className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">{label}</dt>
      <dd className={cn('mt-0.5 text-sm text-foreground/90', mono && 'font-mono text-xs')}>{value}</dd>
    </div>
  );
}

/* ═══════════════ States ═══════════════ */

function ResolvingState() {
  return (
    <div className="mx-auto flex max-w-2xl items-center gap-2 py-16 text-sm text-muted-foreground">
      <Loader2 className="h-4 w-4 animate-spin" /> Loading project…
    </div>
  );
}

function NotFound({ projectId }: { projectId: string }) {
  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <Link href="/projects" className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-3 w-3" /> All projects
      </Link>
      <section className="rounded-lg border border-border bg-card/60 p-6 backdrop-blur">
        <h1 className="text-lg font-semibold">Project not found</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          No project with id <code className="font-mono">{projectId}</code> exists.
        </p>
      </section>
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
            Your role doesn&apos;t hold the <code className="font-mono">projects:read</code> capability.
          </p>
        </div>
      </section>
    </div>
  );
}
