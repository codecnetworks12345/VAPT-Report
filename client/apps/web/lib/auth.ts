'use client';

import { useEffect, useState } from 'react';
import type { Role } from '@cyberops/types';

export interface Session {
  userId: string;
  email: string;
  fullName: string;
  role: Role;
  accessToken: string;
}

const STORAGE_KEY = 'cyberops:session';

export function getSession(): Session | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Session) : null;
  } catch {
    return null;
  }
}

export function signIn(session: Session) {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
}

export function signOut() {
  if (typeof window === 'undefined') return;
  window.localStorage.removeItem(STORAGE_KEY);
}

/**
 * Client hook for the demo session. Returns `undefined` during SSR/initial
 * paint, then the resolved `Session | null` after mount. Components should
 * branch on `undefined` to render a skeleton (avoids hydration mismatch).
 */
export function useSession(): Session | null | undefined {
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  useEffect(() => {
    setSession(getSession());
  }, []);
  return session;
}
