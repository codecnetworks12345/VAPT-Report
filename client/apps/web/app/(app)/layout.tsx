'use client';

import { useEffect, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import type { User } from '@cyberops/types';
import { useSession, type Session } from '@/lib/auth';
import { AppShell } from '@/components/app-shell';
import { ConfirmProvider } from '@/components/ui/confirm-dialog';

export default function AppGroupLayout({ children }: { children: ReactNode }) {
  const router = useRouter();
  const session = useSession();

  useEffect(() => {
    if (session === null) router.replace('/login');
  }, [session, router]);

  if (session === undefined || session === null) return <Skeleton />;

  const user = sessionToUser(session);

  return (
    <ConfirmProvider>
      <AppShell session={session} user={user}>
        {children}
      </AppShell>
    </ConfirmProvider>
  );
}

/**
 * Build a minimal User from a real-backend session when the id isn't in
 * mock-data. The backend is the source of truth for auth; mock-data only
 * still feeds the demo profile fields.
 */
function sessionToUser(session: Session): User {
  return {
    id: session.userId,
    name: session.fullName,
    email: session.email,
    role: session.role,
    status: 'active',
    mfaEnabled: false,
    joinedAt: new Date().toISOString(),
    certifications: [],
    skills: [],
    yearsOfExperience: 0,
    utilizationPercent: 0,
  };
}

function Skeleton() {
  return (
    <div className="relative isolate min-h-screen overflow-hidden bg-grid-pattern bg-grid">
      <div className="pointer-events-none absolute inset-0 -z-10 bg-cyber-glow" />
      <div className="container py-16">
        <div className="mx-auto max-w-3xl animate-pulse space-y-6">
          <div className="h-4 w-32 rounded bg-secondary" />
          <div className="h-40 rounded-lg border border-border bg-card/40" />
          <div className="h-20 rounded-lg border border-border bg-card/40" />
        </div>
      </div>
    </div>
  );
}
