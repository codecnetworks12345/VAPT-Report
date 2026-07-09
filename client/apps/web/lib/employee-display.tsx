import Link from 'next/link';
import { hasCapability, type Certification, type Role, type User } from '@cyberops/types';
import type { EmployeeTier, UtilisationBand } from '@cyberops/mock-data';
import { cn } from '@/lib/utils';

export const ROLE_LABEL: Record<Role, string> = {
  business_head: 'Business Head',
  account_manager: 'Account Manager',
  technical_head: 'Technical Head',
  technical_lead: 'Technical Lead',
  l3: 'L3 Auditor',
  l2: 'L2 Auditor',
  l1: 'L1 Auditor',
  intern: 'Intern',
  finance: 'Finance',
  qa: 'QA Reviewer',
  client: 'Client',
};

export const TIER_LABEL: Record<EmployeeTier, string> = {
  leadership: 'Leadership',
  auditors: 'Auditors',
  support: 'Support',
  client: 'Client',
};

export const TIER_BADGE: Record<EmployeeTier, string> = {
  leadership: 'border-primary/40 bg-primary/10 text-primary',
  auditors: 'border-neon-cyan/40 bg-neon-cyan/10 text-neon-cyan',
  support: 'border-neon-violet/40 bg-neon-violet/10 text-neon-violet',
  client: 'border-muted-foreground/40 bg-muted-foreground/5 text-muted-foreground',
};

export const STATUS_LABEL: Record<User['status'], string> = {
  active: 'Active',
  'on-leave': 'On leave',
  inactive: 'Inactive',
};

export const STATUS_BADGE: Record<User['status'], { dot: string; text: string }> = {
  active: { dot: 'bg-neon-green', text: 'text-neon-green' },
  'on-leave': { dot: 'bg-neon-amber', text: 'text-neon-amber' },
  inactive: { dot: 'bg-muted-foreground/60', text: 'text-muted-foreground' },
};

export const UTIL_BAND_LABEL: Record<UtilisationBand, string> = {
  idle: 'Idle',
  under: 'Under-utilised',
  healthy: 'Healthy',
  over: 'Over-utilised',
};

export const UTIL_BAND_BADGE: Record<UtilisationBand, { dot: string; text: string }> = {
  idle: { dot: 'bg-muted-foreground/60', text: 'text-muted-foreground' },
  under: { dot: 'bg-neon-amber', text: 'text-neon-amber' },
  healthy: { dot: 'bg-neon-green', text: 'text-neon-green' },
  over: { dot: 'bg-severity-critical', text: 'text-severity-critical' },
};

export const UTIL_BAND_FILL: Record<UtilisationBand, string> = {
  idle: 'bg-muted-foreground/40',
  under: 'bg-neon-amber/80',
  healthy: 'bg-neon-green/80',
  over: 'bg-severity-critical/80',
};

export const CERT_BADGE: Record<Certification, string> = {
  CISSP: 'border-neon-cyan/40 bg-neon-cyan/10 text-neon-cyan',
  CISA: 'border-neon-violet/40 bg-neon-violet/10 text-neon-violet',
  CISM: 'border-neon-violet/40 bg-neon-violet/10 text-neon-violet',
  ISO: 'border-primary/40 bg-primary/10 text-primary',
  DISA: 'border-primary/40 bg-primary/10 text-primary',
  OSCP: 'border-severity-high/40 bg-severity-high/10 text-severity-high',
  CEH: 'border-neon-amber/40 bg-neon-amber/10 text-neon-amber',
};

export const SKILL_LEVEL_LABEL: Record<1 | 2 | 3 | 4 | 5, string> = {
  1: 'Novice',
  2: 'Beginner',
  3: 'Practitioner',
  4: 'Senior',
  5: 'Expert',
};

export const SKILL_LEVEL_BADGE: Record<1 | 2 | 3 | 4 | 5, string> = {
  1: 'border-muted-foreground/30 text-muted-foreground',
  2: 'border-neon-amber/40 text-neon-amber',
  3: 'border-neon-cyan/40 text-neon-cyan',
  4: 'border-primary/40 text-primary',
  5: 'border-neon-green/40 text-neon-green',
};

export function UtilisationBar({
  value,
  band,
  className,
}: {
  value: number;
  band: UtilisationBand;
  className?: string;
}) {
  const clamped = Math.max(0, Math.min(100, value));
  return (
    <div
      className={cn(
        'h-1.5 w-full overflow-hidden rounded-full bg-secondary/60',
        className,
      )}
      title={`${clamped}% utilisation · ${UTIL_BAND_LABEL[band]}`}
    >
      <div
        className={cn('h-full rounded-full', UTIL_BAND_FILL[band])}
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '??';
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return ((parts[0]![0] ?? '') + (parts[parts.length - 1]![0] ?? '')).toUpperCase();
}

/**
 * True if `viewerRole` may see employee details for `targetUserId`. Allows
 * "see your own profile" even without the employee:read capability.
 */
export function canViewEmployee(
  viewerRole: Role,
  viewerUserId: string,
  targetUserId: string,
): boolean {
  return hasCapability(viewerRole, 'employee:read') || viewerUserId === targetUserId;
}

/**
 * Renders the target user's name as a <Link> to /employees/[id] when the viewer
 * is allowed to see it, otherwise as plain text. Lets us sprinkle interlinks
 * across the app without each component re-doing the gating logic.
 */
export function EmployeeLink({
  userId,
  name,
  viewerRole,
  viewerUserId,
  className,
  children,
}: {
  userId: string;
  name: string;
  viewerRole: Role;
  viewerUserId: string;
  className?: string;
  children?: React.ReactNode;
}) {
  if (canViewEmployee(viewerRole, viewerUserId, userId)) {
    return (
      <Link href={`/employees/${userId}`} className={cn('hover:text-primary outline-none', className)}>
        {children ?? name}
      </Link>
    );
  }
  return <span className={className}>{children ?? name}</span>;
}

export function Avatar({
  name,
  size = 'md',
  className,
}: {
  name: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}) {
  const sizeCls = size === 'sm' ? 'h-6 w-6 text-[9px]' : size === 'lg' ? 'h-12 w-12 text-sm' : 'h-8 w-8 text-[11px]';
  return (
    <span
      className={cn(
        'flex shrink-0 items-center justify-center rounded-full bg-primary/15 font-mono font-semibold uppercase text-primary ring-1 ring-inset ring-primary/30',
        sizeCls,
        className,
      )}
    >
      {initials(name)}
    </span>
  );
}
