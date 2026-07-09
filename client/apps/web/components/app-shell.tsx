'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  ChevronDown,
  LogOut,
  UserCircle,
  UserCog,
  ShieldCheck,
  Sparkles,
  Sun,
  Moon,
} from 'lucide-react';
import { ROLE_LABELS, type Role, type User } from '@cyberops/types';
import { signOut, type Session } from '@/lib/auth';
import { useTheme } from '@/lib/theme';
import { SessionProvider } from '@/lib/session-context';
import { filterNavForRole, findNavItemByPath, type NavItem } from '@/lib/nav';
import { ROLE_META, TIER_CLASSES } from '@/lib/role-meta';
import { cn } from '@/lib/utils';

export function AppShell({
  session,
  user,
  children,
}: {
  session: Session;
  user: User;
  children: ReactNode;
}) {
  const pathname = usePathname() ?? '/';
  const router = useRouter();

  const groups = filterNavForRole(session.role);
  const currentItem = findNavItemByPath(pathname);

  function handleSignOut() {
    signOut();
    router.replace('/login');
  }

  function handleSwitchRole() {
    router.push('/login');
  }

  return (
    <SessionProvider value={{ session, user }}>
      <div className="relative isolate flex min-h-screen bg-grid-pattern bg-grid">
        <div className="pointer-events-none absolute inset-0 -z-10 bg-cyber-glow" />

        <Sidebar role={session.role} pathname={pathname} groups={groups} />

        <div className="flex min-w-0 flex-1 flex-col">
          <Topbar
            title={currentItem?.label ?? 'CyberOps'}
            user={user}
            role={session.role}
            onSignOut={handleSignOut}
            onSwitchRole={handleSwitchRole}
          />
          <main className="flex-1 px-6 py-8 sm:px-10 sm:py-10">{children}</main>
        </div>
      </div>
    </SessionProvider>
  );
}

function Sidebar({
  role,
  pathname,
  groups,
}: {
  role: Role;
  pathname: string;
  groups: ReturnType<typeof filterNavForRole>;
}) {
  return (
    <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col border-r border-border/80 bg-card/40 backdrop-blur lg:flex">
      <div className="flex items-center gap-2.5 border-b border-border/80 px-5 py-4">
        <div className="flex h-9 w-9 items-center justify-center rounded-md bg-primary/15 ring-1 ring-inset ring-primary/30">
          <ShieldCheck className="h-4 w-4 text-primary" />
        </div>
        <div className="leading-tight">
          <p className="text-sm font-semibold">CyberOps</p>
          <p className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
            Project Management
          </p>
        </div>
      </div>

      <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-5">
        {groups.map((group) => (
          <div key={group.title}>
            <p className="px-3 pb-2 font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
              {group.title}
            </p>
            <ul className="space-y-0.5">
              {group.items.map((item) => (
                <li key={item.href}>
                  <NavLink item={item} active={isActive(pathname, item.href)} />
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>

      <div className="border-t border-border/80 px-5 py-3">
        <p className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
          Demo mode
        </p>
        <p className="text-xs text-muted-foreground">
          Signed in as <span className="text-foreground">{ROLE_LABELS[role]}</span>
        </p>
      </div>
    </aside>
  );
}

function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(href + '/');
}

function NavLink({ item, active }: { item: NavItem; active: boolean }) {
  const Icon = item.icon;
  const disabled = item.status === 'soon';

  const content = (
    <>
      <Icon
        className={cn(
          'h-4 w-4 shrink-0 transition-colors',
          active ? 'text-primary' : 'text-muted-foreground group-hover:text-foreground',
        )}
      />
      <span className="flex-1 truncate">{item.label}</span>
      {disabled && (
        <span className="rounded border border-border/80 px-1.5 py-px font-mono text-[9px] uppercase tracking-wider text-muted-foreground">
          Soon
        </span>
      )}
    </>
  );

  const base =
    'group relative flex items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium transition-colors';

  if (disabled) {
    return (
      <span
        aria-disabled
        className={cn(base, 'cursor-not-allowed text-muted-foreground/70')}
        title="Coming in a later session"
      >
        {content}
      </span>
    );
  }

  return (
    <Link
      href={item.href}
      className={cn(
        base,
        active
          ? 'bg-primary/10 text-foreground before:absolute before:left-0 before:top-1/2 before:h-5 before:w-0.5 before:-translate-y-1/2 before:rounded-r before:bg-primary'
          : 'text-muted-foreground hover:bg-secondary/40 hover:text-foreground',
      )}
    >
      {content}
    </Link>
  );
}

function Topbar({
  title,
  user,
  role,
  onSignOut,
  onSwitchRole,
}: {
  title: string;
  user: User;
  role: Role;
  onSignOut: () => void;
  onSwitchRole: () => void;
}) {
  return (
    <header className="sticky top-0 z-20 flex h-14 items-center justify-between gap-4 border-b border-border/80 bg-background/70 px-6 backdrop-blur sm:px-10">
      <div className="flex min-w-0 items-center gap-3">
        <Sparkles className="hidden h-3.5 w-3.5 text-primary lg:block" />
        <h1 className="truncate text-sm font-semibold sm:text-base">{title}</h1>
      </div>
      <div className="flex items-center gap-2">
        <ThemeToggle />
        <UserMenu user={user} role={role} onSignOut={onSignOut} onSwitchRole={onSwitchRole} />
      </div>
    </header>
  );
}

function ThemeToggle() {
  const { theme, toggle } = useTheme();
  const isDark = theme === 'dark';
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
      title={isDark ? 'Light theme' : 'Dark theme'}
      className="flex h-9 w-9 items-center justify-center rounded-md border border-border bg-card/60 text-muted-foreground backdrop-blur transition-colors hover:bg-card hover:text-foreground"
    >
      {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
    </button>
  );
}

function UserMenu({
  user,
  role,
  onSignOut,
  onSwitchRole,
}: {
  user: User;
  role: Role;
  onSignOut: () => void;
  onSwitchRole: () => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function handleClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    function handleKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpen(false);
    }
    document.addEventListener('mousedown', handleClick);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleClick);
      document.removeEventListener('keydown', handleKey);
    };
  }, [open]);

  const tier = TIER_CLASSES[ROLE_META[role].tier];

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-2.5 rounded-md border border-border bg-card/60 px-2 py-1.5 text-left backdrop-blur transition-colors hover:bg-card"
        aria-haspopup="menu"
        aria-expanded={open}
      >
        <Avatar name={user.name} tier={tier.badge} />
        <div className="hidden min-w-0 leading-tight sm:block">
          <p className="truncate text-xs font-semibold">{user.name}</p>
          <p
            className={cn(
              'truncate font-mono text-[10px] uppercase tracking-wider',
              tier.text,
            )}
          >
            {ROLE_LABELS[role]}
          </p>
        </div>
        <ChevronDown
          className={cn(
            'h-3.5 w-3.5 text-muted-foreground transition-transform',
            open && 'rotate-180',
          )}
        />
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 top-full z-30 mt-2 w-60 origin-top-right overflow-hidden rounded-md border border-border bg-card shadow-glow-sm"
        >
          <div className="border-b border-border/80 px-3 py-3">
            <p className="truncate text-sm font-semibold">{user.name}</p>
            <p className="truncate text-xs text-muted-foreground">{user.email}</p>
            {user.designation && (
              <p className="mt-1 truncate text-xs text-muted-foreground">{user.designation}</p>
            )}
          </div>
          <div className="p-1">
            <MenuItem
              icon={<UserCog className="h-3.5 w-3.5" />}
              label="Switch role"
              onClick={() => {
                setOpen(false);
                onSwitchRole();
              }}
            />
            <MenuItem
              icon={<LogOut className="h-3.5 w-3.5" />}
              label="Sign out"
              variant="destructive"
              onClick={() => {
                setOpen(false);
                onSignOut();
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
}

function MenuItem({
  icon,
  label,
  onClick,
  variant = 'default',
}: {
  icon: ReactNode;
  label: string;
  onClick: () => void;
  variant?: 'default' | 'destructive';
}) {
  return (
    <button
      type="button"
      role="menuitem"
      onClick={onClick}
      className={cn(
        'flex w-full items-center gap-2 rounded px-2 py-1.5 text-left text-sm transition-colors',
        variant === 'destructive'
          ? 'text-foreground hover:bg-destructive/15 hover:text-destructive'
          : 'text-foreground hover:bg-secondary/60',
      )}
    >
      {icon}
      {label}
    </button>
  );
}

function Avatar({ name, tier }: { name: string; tier: string }) {
  return (
    <span
      className={cn(
        'flex h-8 w-8 items-center justify-center rounded-full font-mono text-[11px] font-semibold uppercase ring-1 ring-inset',
        tier,
      )}
    >
      {initials(name)}
    </span>
  );
}

function initials(name: string) {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 0 || !parts[0]) return '??';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return ((parts[0][0] ?? '') + (parts[parts.length - 1]?.[0] ?? '')).toUpperCase();
}
