'use client';

import { Sparkles } from 'lucide-react';
import { hasCapability, ROLE_DESCRIPTIONS } from '@cyberops/types';
import { executiveKpis, technicalKpis, financeKpis, getEmployeeKpis } from '@cyberops/mock-data';
import { useCurrentSession } from '@/lib/session-context';
import { ROLE_META, TIER_CLASSES } from '@/lib/role-meta';
import {
  ExecutiveView,
  TechnicalView,
  FinanceView,
  EmployeeView,
} from '@/components/dashboard/views';
import { cn } from '@/lib/utils';

export default function DashboardPage() {
  const { session, user } = useCurrentSession();
  const role = session.role;

  const showExecutive = hasCapability(role, 'dashboard:executive');
  const showTechnical = hasCapability(role, 'dashboard:technical');
  const showFinance = hasCapability(role, 'dashboard:finance');
  const showEmployee = hasCapability(role, 'dashboard:employee');
  const anyDashboard = showExecutive || showTechnical || showFinance || showEmployee;

  const tier = TIER_CLASSES[ROLE_META[role].tier];
  const greetingName = user.name.split(' ')[0] ?? user.name;

  return (
    <div className="mx-auto max-w-6xl space-y-8 animate-fade-in">
      <header className="space-y-2">
        <p className={cn('font-mono text-[11px] uppercase tracking-[0.18em]', tier.text)}>
          Dashboard
        </p>
        <h1 className="text-3xl font-semibold tracking-tight">
          Welcome back, <span className="text-primary">{greetingName}</span>
        </h1>
        <p className="max-w-2xl text-sm text-muted-foreground">{ROLE_DESCRIPTIONS[role]}</p>
      </header>

      {!anyDashboard && <EmptyDashboard />}

      {showExecutive && <ExecutiveView kpis={executiveKpis} />}
      {showTechnical && <TechnicalView kpis={technicalKpis} />}
      {showFinance && <FinanceView kpis={financeKpis} />}
      {showEmployee && <EmployeeView user={user} kpis={getEmployeeKpis(user.id)} />}
    </div>
  );
}

function EmptyDashboard() {
  return (
    <section className="flex items-start gap-3 rounded-lg border border-border bg-card/60 p-6 backdrop-blur">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-primary/15 ring-1 ring-inset ring-primary/30">
        <Sparkles className="h-4 w-4 text-primary" />
      </div>
      <div className="space-y-1 text-sm">
        <p className="font-medium">No dashboard widgets for this role.</p>
        <p className="text-muted-foreground">
          Your role doesn&apos;t hold any <code className="font-mono">dashboard:*</code>{' '}
          capability. Use the sidebar to navigate to a feature page instead — clients with{' '}
          <code className="font-mono">client_portal:access</code> will get a dedicated portal in a
          later chunk.
        </p>
      </div>
    </section>
  );
}
