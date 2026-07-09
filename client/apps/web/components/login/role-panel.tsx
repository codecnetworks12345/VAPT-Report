'use client';

import { useMemo, useState } from 'react';
import { ChevronRight } from 'lucide-react';
import {
  ROLES,
  ROLE_LABELS,
  ROLE_DESCRIPTIONS,
  ROLE_CAPABILITIES,
  type Role,
} from '@cyberops/types';
import { ROLE_META, TIER_CLASSES } from '@/lib/role-meta';
import { cn } from '@/lib/utils';

type Tier = 'senior' | 'auditor' | 'support' | 'client';

const TIER_TABS: Array<{ key: Tier; label: string }> = [
  { key: 'senior', label: 'Leadership' },
  // Coming soon:
  // { key: 'auditor', label: 'Auditors' },
  // { key: 'support', label: 'Support' },
  // { key: 'client', label: 'Client' },
];

// Roles hidden from the picker — coming-soon functionality.
const COMING_SOON_ROLES: ReadonlySet<Role> = new Set<Role>([
  'account_manager',
  'technical_head',
  'technical_lead',
]);

export function RolePanel({ onSelect }: { onSelect: (role: Role) => void }) {
  const [tier, setTier] = useState<Tier>('senior');

  const tierCounts = useMemo(() => {
    const c: Record<Tier, number> = { senior: 0, auditor: 0, support: 0, client: 0 };
    for (const r of ROLES) c[ROLE_META[r].tier]++;
    return c;
  }, []);

  const visibleRoles = useMemo(
    () => ROLES.filter((r) => ROLE_META[r].tier === tier && !COMING_SOON_ROLES.has(r)),
    [tier],
  );

  return (
    <div className="w-full max-w-md space-y-6 animate-fade-in">
      <header className="space-y-3">
        <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-muted-foreground">
          Step 1 of 2 &middot; choose role
        </p>
        <h1 className="font-serif text-4xl leading-[1.02] tracking-tight sm:text-5xl">
          Who&apos;s <em className="italic text-primary/90">signing in?</em>
        </h1>
        <p className="text-sm text-muted-foreground">
          The role gates everything that follows &mdash; sidebar, dashboards, allocations,
          metadata exports. Credentials come next.
        </p>
      </header>

      <div
        role="tablist"
        aria-label="Role tier"
        className="grid grid-cols-4 rounded-lg border border-border/60 bg-card/40 p-1 backdrop-blur"
      >
        {TIER_TABS.map((t) => {
          const active = tier === t.key;
          return (
            <button
              key={t.key}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setTier(t.key)}
              className={cn(
                'flex flex-col items-center gap-0.5 rounded-md px-2 py-1.5 text-[11px] font-medium transition-all',
                active
                  ? 'bg-primary/15 text-primary ring-1 ring-inset ring-primary/30'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              <span>{t.label}</span>
              <span
                className={cn(
                  'font-mono text-[9px] tabular-nums',
                  active ? 'text-primary/80' : 'text-muted-foreground/60',
                )}
              >
                {tierCounts[t.key]}
              </span>
            </button>
          );
        })}
      </div>

      <ul className="space-y-2">
        {visibleRoles.map((role) => (
          <li key={role}>
            <RoleRow role={role} onSelect={onSelect} />
          </li>
        ))}
      </ul>

      <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground/70">
        Demo mode &middot; production SSO ships in a later phase
      </p>
    </div>
  );
}

function RoleRow({ role, onSelect }: { role: Role; onSelect: (role: Role) => void }) {
  const meta = ROLE_META[role];
  const tier = TIER_CLASSES[meta.tier];
  const Icon = meta.icon;
  const capCount = ROLE_CAPABILITIES[role].length;

  return (
    <button
      type="button"
      onClick={() => onSelect(role)}
      className={cn(
        'group flex w-full items-center gap-3.5 rounded-xl border border-border bg-card px-4 py-3 text-left transition-all',
        'hover:-translate-y-px hover:border-primary/50 hover:bg-secondary hover:shadow-glow-sm',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40',
        'active:translate-y-0',
      )}
    >
      <div
        className={cn(
          'flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ring-1 ring-inset',
          tier.badge,
        )}
      >
        <Icon className="h-4 w-4" />
      </div>

      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold leading-tight">{ROLE_LABELS[role]}</p>
        <p className="mt-0.5 truncate text-xs leading-relaxed text-muted-foreground">
          {ROLE_DESCRIPTIONS[role]}
        </p>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        <span className="rounded-md border border-border/60 bg-background/40 px-1.5 py-0.5 font-mono text-[10px] tabular-nums text-muted-foreground">
          {capCount}
          <span className="ml-0.5 text-muted-foreground/70">caps</span>
        </span>
        <ChevronRight
          className={cn(
            'h-4 w-4 text-muted-foreground/50 transition-all',
            'group-hover:translate-x-0.5',
            tier.chevronHover,
          )}
        />
      </div>
    </button>
  );
}
