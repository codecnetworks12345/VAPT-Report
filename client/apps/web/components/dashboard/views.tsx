'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';
import {
  Activity,
  Banknote,
  BarChart3,
  Bug,
  ClipboardList,
  Coins,
  FileWarning,
  GaugeCircle,
  GraduationCap,
  Layers,
  LineChart,
  Receipt,
  Repeat,
  ScrollText,
  TimerReset,
  TrendingUp,
  type LucideIcon,
} from 'lucide-react';
import {
  type ExecutiveKpis,
  type TechnicalKpis,
  type FinanceKpis,
  type EmployeeKpis,
  type Severity,
  type User,
  type ProjectStatus,
} from '@cyberops/types';
import { mockInvoices, topLoadedAuditors, utilisationBand } from '@cyberops/mock-data';
import { formatINR, formatCount, formatPercent, formatDate } from '@/lib/format';
import { UTIL_BAND_BADGE, UTIL_BAND_LABEL, UtilisationBar } from '@/lib/employee-display';
import { cn } from '@/lib/utils';

const STATUS_LABELS: Record<ProjectStatus, string> = {
  lead: 'Lead',
  onboarding: 'Onboarding',
  prereq_pending: 'Prereq pending',
  allocated: 'Allocated',
  stage1_in_progress: 'Stage 1 · in progress',
  stage1_under_review: 'Stage 1 · review',
  stage1_qa: 'Stage 1 · QA',
  stage1_sent: 'Stage 1 · sent',
  awaiting_patch: 'Awaiting patch',
  stage2_pending: 'Stage 2 · pending',
  stage2_in_progress: 'Stage 2 · in progress',
  closed: 'Closed',
  on_hold: 'On hold',
};

const SEVERITY_ORDER: Severity[] = ['Critical', 'High', 'Medium', 'Low', 'Informational'];

const SEVERITY_CLASSES: Record<Severity, { bar: string; text: string }> = {
  Critical: { bar: 'bg-severity-critical', text: 'text-severity-critical' },
  High: { bar: 'bg-severity-high', text: 'text-severity-high' },
  Medium: { bar: 'bg-severity-medium', text: 'text-severity-medium' },
  Low: { bar: 'bg-severity-low', text: 'text-severity-low' },
  Informational: { bar: 'bg-severity-info', text: 'text-severity-info' },
};

// ============================================================================
// Shared primitives
// ============================================================================

interface SectionCardProps {
  eyebrow: string;
  eyebrowAccent?: string;
  title: string;
  description?: string;
  action?: ReactNode;
  children: ReactNode;
}

function SectionCard({
  eyebrow,
  eyebrowAccent,
  title,
  description,
  action,
  children,
}: SectionCardProps) {
  return (
    <section className="rounded-lg border border-border bg-card/60 p-6 backdrop-blur">
      <header className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1.5">
          <p
            className={cn(
              'font-mono text-[10px] uppercase tracking-[0.18em]',
              eyebrowAccent ?? 'text-muted-foreground',
            )}
          >
            {eyebrow}
          </p>
          <h2 className="text-lg font-semibold tracking-tight">{title}</h2>
          {description && <p className="text-xs text-muted-foreground">{description}</p>}
        </div>
        {action}
      </header>
      {children}
    </section>
  );
}

interface StatTileProps {
  icon: LucideIcon;
  label: string;
  value: string;
  hint?: string;
  accent?: string;
}

function StatTile({ icon: Icon, label, value, hint, accent }: StatTileProps) {
  return (
    <div className="rounded-md border border-border bg-background/50 p-4">
      <div
        className={cn(
          'mb-3 flex h-9 w-9 items-center justify-center rounded-md bg-secondary',
          accent,
        )}
      >
        <Icon className="h-4 w-4" />
      </div>
      <p className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
        {label}
      </p>
      <p className="mt-0.5 text-xl font-semibold tabular-nums">{value}</p>
      {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

interface BarRowProps {
  label: string;
  value: number;
  max: number;
  barClass: string;
  trailing?: ReactNode;
}

function BarRow({ label, value, max, barClass, trailing }: BarRowProps) {
  const widthPercent = max > 0 ? Math.max(2, (value / max) * 100) : 0;
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-3 text-xs">
        <span className="truncate text-muted-foreground">{label}</span>
        <span className="font-mono tabular-nums text-foreground">
          {formatCount(value)}
          {trailing && <span className="ml-2 text-muted-foreground">{trailing}</span>}
        </span>
      </div>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-secondary/60">
        <div
          className={cn('h-full rounded-full', barClass)}
          style={{ width: `${widthPercent}%` }}
        />
      </div>
    </div>
  );
}

// ============================================================================
// Executive view
// ============================================================================

export function ExecutiveView({ kpis }: { kpis: ExecutiveKpis }) {
  const maxStatus = Math.max(...kpis.projectStatusMix.map((s) => s.count));
  return (
    <SectionCard
      eyebrow="Executive"
      eyebrowAccent="text-neon-cyan"
      title="Revenue, pipeline & portfolio mix"
      description="Across all clients · INR figures use Indian crore / lakh units"
    >
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile
          icon={TrendingUp}
          label="Active revenue"
          value={formatINR(kpis.activeRevenueINR)}
          hint="Signed POs in flight"
          accent="bg-neon-cyan/15 text-neon-cyan"
        />
        <StatTile
          icon={LineChart}
          label="Open pipeline"
          value={formatINR(kpis.pipelineINR)}
          hint="Leads + onboarding"
          accent="bg-neon-violet/15 text-neon-violet"
        />
        <StatTile
          icon={Layers}
          label="Active projects"
          value={formatCount(kpis.activeProjects)}
          accent="bg-primary/15 text-primary"
        />
        <StatTile
          icon={GaugeCircle}
          label="On-time delivery"
          value={formatPercent(kpis.onTimePercent)}
          hint="of closed projects"
          accent="bg-neon-green/15 text-neon-green"
        />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div>
          <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Project status mix
          </h3>
          <div className="space-y-3">
            {kpis.projectStatusMix.map((row) => (
              <BarRow
                key={row.status}
                label={STATUS_LABELS[row.status]}
                value={row.count}
                max={maxStatus}
                barClass="bg-primary/70"
              />
            ))}
          </div>
        </div>

        <div>
          <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Top clients by revenue
          </h3>
          <ul className="divide-y divide-border/60 rounded-md border border-border bg-background/40">
            {kpis.topClients.map((c) => (
              <li key={c.clientName} className="flex items-center justify-between gap-3 px-3 py-2.5">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{c.clientName}</p>
                  <p className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                    {c.activeProjects} active
                  </p>
                </div>
                <p className="shrink-0 font-mono text-sm tabular-nums text-foreground">
                  {formatINR(c.revenueINR)}
                </p>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </SectionCard>
  );
}

// ============================================================================
// Technical view
// ============================================================================

export function TechnicalView({ kpis }: { kpis: TechnicalKpis }) {
  const maxSeverity = Math.max(...SEVERITY_ORDER.map((s) => kpis.vulnBySeverity[s] ?? 0));
  return (
    <SectionCard
      eyebrow="Technical"
      eyebrowAccent="text-neon-violet"
      title="Assessments, vulnerability backlog & SLA"
      description="Aggregated across all active engagements"
    >
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
        <StatTile
          icon={ClipboardList}
          label="Active assessments"
          value={formatCount(kpis.activeAssessments)}
          accent="bg-neon-violet/15 text-neon-violet"
        />
        <StatTile
          icon={Bug}
          label="Vuln backlog"
          value={formatCount(kpis.totalVulnBacklog)}
          hint="Open + reopened"
          accent="bg-severity-high/15 text-severity-high"
        />
        <StatTile
          icon={TimerReset}
          label="SLA at risk"
          value={formatCount(kpis.slaAtRisk)}
          hint="Past target end date"
          accent="bg-severity-critical/15 text-severity-critical"
        />
        <StatTile
          icon={Repeat}
          label="Stage 2 queue"
          value={formatCount(kpis.stage2Queue.length)}
          hint="Awaiting revalidation"
          accent="bg-primary/15 text-primary"
        />
        <StatTile
          icon={Repeat}
          label="In revalidation"
          value={formatCount(kpis.stage2InRevalidation)}
          hint="Round active"
          accent="bg-primary/15 text-primary"
        />
        <StatTile
          icon={Bug}
          label="Reopened"
          value={formatCount(kpis.reopenedCount)}
          hint={`${kpis.stage2ReadyToClose} ready to close`}
          accent="bg-severity-critical/15 text-severity-critical"
        />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div>
          <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Backlog by severity
          </h3>
          <div className="space-y-3">
            {SEVERITY_ORDER.map((sev) => {
              const value = kpis.vulnBySeverity[sev] ?? 0;
              const sevClasses = SEVERITY_CLASSES[sev];
              return (
                <BarRow
                  key={sev}
                  label={sev}
                  value={value}
                  max={maxSeverity}
                  barClass={sevClasses.bar}
                />
              );
            })}
          </div>
        </div>

        <div>
          <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Stage 2 queue
          </h3>
          <ul className="divide-y divide-border/60 rounded-md border border-border bg-background/40">
            {kpis.stage2Queue.map((row) => (
              <li key={row.projectCode}>
                <Link
                  href={`/projects/${row.projectId}/stage2`}
                  className="flex items-center justify-between gap-3 px-3 py-2.5 transition-colors hover:bg-secondary/40"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{row.clientName}</p>
                    <p className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                      {row.projectCode}
                    </p>
                  </div>
                  <p className="shrink-0 font-mono text-xs tabular-nums text-muted-foreground">
                    {row.ageDays}d waiting
                  </p>
                </Link>
              </li>
            ))}
            {kpis.stage2Queue.length === 0 && (
              <li className="px-3 py-4 text-center text-xs text-muted-foreground">
                No projects in the Stage 2 window.
              </li>
            )}
          </ul>
        </div>
      </div>

      <TopLoadedAuditors />
    </SectionCard>
  );
}

function TopLoadedAuditors() {
  const top = topLoadedAuditors(5);
  return (
    <div className="mt-6">
      <h3 className="mb-3 flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-muted-foreground">
        <span>Top loaded auditors</span>
        <Link
          href="/employees"
          className="font-mono text-[10px] normal-case tracking-normal text-primary hover:underline"
        >
          View workforce →
        </Link>
      </h3>
      <ul className="divide-y divide-border/60 rounded-md border border-border bg-background/40">
        {top.map((u) => {
          const band = utilisationBand(u.utilizationPercent);
          const bandBadge = UTIL_BAND_BADGE[band];
          return (
            <li key={u.id}>
              <Link
                href={`/employees/${u.id}`}
                className="flex items-center justify-between gap-3 px-3 py-2.5 transition-colors hover:bg-secondary/40"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{u.name}</p>
                  <p className="truncate font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                    {u.designation ?? u.role}
                  </p>
                </div>
                <div className="flex w-32 shrink-0 items-center gap-2">
                  <UtilisationBar value={u.utilizationPercent} band={band} className="w-20" />
                  <span
                    className={cn(
                      'font-mono text-[10px] uppercase tracking-wider',
                      bandBadge.text,
                    )}
                    title={UTIL_BAND_LABEL[band]}
                  >
                    {u.utilizationPercent}%
                  </span>
                </div>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

// ============================================================================
// Finance view
// ============================================================================

const INVOICE_STATUS_CLASSES: Record<
  FinanceKpis['recentInvoices'][number]['status'],
  { dot: string; text: string }
> = {
  paid: { dot: 'bg-neon-green', text: 'text-neon-green' },
  sent: { dot: 'bg-neon-cyan', text: 'text-neon-cyan' },
  overdue: { dot: 'bg-severity-critical', text: 'text-severity-critical' },
};

export function FinanceView({ kpis }: { kpis: FinanceKpis }) {
  return (
    <SectionCard
      eyebrow="Finance"
      eyebrowAccent="text-neon-amber"
      title="Invoices, receivables & AMC renewals"
      description="Quarter-to-date · INR figures use Indian crore / lakh units"
      action={
        <Link
          href="/billing"
          className="inline-flex items-center gap-1 rounded-md border border-neon-amber/40 bg-neon-amber/10 px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider text-neon-amber hover:bg-neon-amber/15"
        >
          Open billing →
        </Link>
      }
    >
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile
          icon={Banknote}
          label="Invoiced QTD"
          value={formatINR(kpis.invoicedThisQuarterINR)}
          accent="bg-neon-amber/15 text-neon-amber"
        />
        <StatTile
          icon={Coins}
          label="Outstanding"
          value={formatINR(kpis.outstandingINR)}
          accent="bg-severity-high/15 text-severity-high"
        />
        <StatTile
          icon={FileWarning}
          label="Overdue"
          value={formatCount(kpis.overdueCount)}
          hint="Past due date"
          accent="bg-severity-critical/15 text-severity-critical"
        />
        <StatTile
          icon={Repeat}
          label="AMCs renewing"
          value={formatCount(kpis.amcsRenewing30dCount)}
          hint="Next 30 days"
          accent="bg-primary/15 text-primary"
        />
      </div>

      <div className="mt-6">
        <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Recent invoices
        </h3>
        <div className="overflow-hidden rounded-md border border-border">
          <table className="w-full text-sm">
            <thead className="bg-secondary/30 text-left">
              <tr className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                <th className="px-3 py-2 font-medium">Invoice</th>
                <th className="px-3 py-2 font-medium">Client</th>
                <th className="px-3 py-2 font-medium">Issued</th>
                <th className="px-3 py-2 text-right font-medium">Amount</th>
                <th className="px-3 py-2 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60 bg-background/40">
              {kpis.recentInvoices.map((inv) => {
                const sc = INVOICE_STATUS_CLASSES[inv.status];
                const full = mockInvoices.find((m) => m.number === inv.number);
                const numberCell = full ? (
                  <Link href={`/billing/invoices/${full.id}`} className="hover:text-primary">
                    {inv.number}
                  </Link>
                ) : (
                  inv.number
                );
                return (
                  <tr key={inv.number}>
                    <td className="px-3 py-2.5 font-mono text-xs tabular-nums">{numberCell}</td>
                    <td className="px-3 py-2.5">{inv.clientName}</td>
                    <td className="px-3 py-2.5 text-xs text-muted-foreground">
                      {formatDate(inv.issuedAt)}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono tabular-nums">
                      {formatINR(inv.amountINR)}
                    </td>
                    <td className="px-3 py-2.5">
                      <span
                        className={cn(
                          'inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider',
                          sc.text,
                        )}
                      >
                        <span className={cn('h-1.5 w-1.5 rounded-full', sc.dot)} />
                        {inv.status}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </SectionCard>
  );
}

// ============================================================================
// Employee view (self-scoped)
// ============================================================================

export function EmployeeView({ user, kpis }: { user: User; kpis: EmployeeKpis }) {
  return (
    <SectionCard
      eyebrow="My workload"
      eyebrowAccent="text-neon-green"
      title="What's on your plate"
      description={`Personal snapshot for ${user.name}`}
      action={
        <Link
          href={`/employees/${user.id}`}
          className="inline-flex items-center gap-1 rounded-md border border-primary/40 bg-primary/10 px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider text-primary hover:bg-primary/15"
        >
          View my profile →
        </Link>
      }
    >
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile
          icon={ClipboardList}
          label="Active assessments"
          value={formatCount(kpis.activeAssessments)}
          accent="bg-neon-cyan/15 text-neon-cyan"
        />
        <StatTile
          icon={ScrollText}
          label="Draft reports"
          value={formatCount(kpis.draftReports)}
          accent="bg-neon-violet/15 text-neon-violet"
        />
        <StatTile
          icon={Bug}
          label="Vulns logged"
          value={formatCount(kpis.vulnsLogged)}
          hint="Across all engagements"
          accent="bg-severity-high/15 text-severity-high"
        />
        <StatTile
          icon={Activity}
          label="Utilization"
          value={formatPercent(user.utilizationPercent)}
          accent="bg-neon-green/15 text-neon-green"
        />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div>
          <h3 className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            <BarChart3 className="h-3.5 w-3.5" /> Skills
          </h3>
          {user.skills.length === 0 ? (
            <p className="text-xs text-muted-foreground">No skills tracked for this role.</p>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {user.skills.map((s) => (
                <span
                  key={s}
                  className="rounded-md border border-border bg-secondary/40 px-2 py-1 font-mono text-[11px] text-foreground/90"
                >
                  {s}
                </span>
              ))}
            </div>
          )}
        </div>

        <div>
          <h3 className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            <GraduationCap className="h-3.5 w-3.5" /> Certifications
          </h3>
          {user.certifications.length === 0 ? (
            <p className="text-xs text-muted-foreground">No certifications recorded.</p>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {user.certifications.map((c) => (
                <span
                  key={c}
                  className="rounded-md border border-primary/30 bg-primary/10 px-2 py-1 font-mono text-[11px] text-primary"
                >
                  {c}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <MetaTile label="Years experience" value={`${user.yearsOfExperience} yrs`} />
        <MetaTile label="Joined" value={formatDate(user.joinedAt)} />
        <MetaTile
          label="Last login"
          value={user.lastLoginAt ? formatDate(user.lastLoginAt) : '—'}
        />
        <MetaTile label="MFA" value={user.mfaEnabled ? 'Enabled' : 'Disabled'} />
      </div>
    </SectionCard>
  );
}

function MetaTile({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md border border-border bg-background/40 px-3 py-2">
      <p className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
        {label}
      </p>
      <p className="mt-0.5 text-sm font-semibold">{value}</p>
    </div>
  );
}
