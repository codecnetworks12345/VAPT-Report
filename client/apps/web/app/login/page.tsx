'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { type Role } from '@cyberops/types';
import { signIn } from '@/lib/auth';
import { login } from '@/lib/api/auth';
import { EditorialSide } from '@/components/login/editorial-side';
import { RolePanel } from '@/components/login/role-panel';
import { AuthPanel, type SubmitCredentials } from '@/components/login/auth-panel';

type Step = 'role' | 'auth';

export default function LoginPage() {
  const router = useRouter();
  const [step, setStep] = useState<Step>('role');
  const [role, setRole] = useState<Role | null>(null);

  function handleRoleSelect(picked: Role) {
    setRole(picked);
    setStep('auth');
  }

  function handleChangeRole() {
    setStep('role');
  }

  async function handleSignIn(credentials: SubmitCredentials) {
    const result = await login(credentials);
    signIn({
      userId: result.user.id,
      email: result.user.email,
      fullName: result.user.fullName,
      role: result.user.role,
      accessToken: result.accessToken,
    });
    router.push('/dashboard');
  }

  return (
    <main className="dark relative isolate min-h-screen bg-background text-foreground">
      <Backdrop />

      <div className="relative z-10 grid min-h-screen grid-cols-1 lg:grid-cols-2">
        <div className="border-b border-border/40 lg:border-b-0 lg:border-r">
          <EditorialSide />
        </div>

        <div className="flex items-center justify-center px-6 py-12 sm:px-10 sm:py-16 lg:px-14">
          {step === 'role' && <RolePanel onSelect={handleRoleSelect} />}
          {step === 'auth' && role && (
            <AuthPanel
              role={role}
              onSubmit={handleSignIn}
              onChangeRole={handleChangeRole}
            />
          )}
        </div>
      </div>
    </main>
  );
}

function Backdrop() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 -z-0 overflow-hidden">
      <div className="absolute -right-40 -top-40 h-[42rem] w-[42rem] rounded-full bg-primary/[0.08] blur-[140px]" />
      <div className="absolute -bottom-40 -left-40 h-[42rem] w-[42rem] rounded-full bg-neon-violet/[0.06] blur-[140px]" />
      <div
        className="absolute inset-0 opacity-[0.05] mix-blend-overlay"
        style={{
          backgroundImage:
            'url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' width=\'180\' height=\'180\' viewBox=\'0 0 180 180\'%3E%3Cfilter id=\'n\'%3E%3CfeTurbulence type=\'fractalNoise\' baseFrequency=\'0.9\' numOctaves=\'2\' stitchTiles=\'stitch\'/%3E%3C/filter%3E%3Crect width=\'100%25\' height=\'100%25\' filter=\'url(%23n)\'/%3E%3C/svg%3E")',
        }}
      />
    </div>
  );
}
