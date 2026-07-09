'use client';

import { createContext, useContext, type ReactNode } from 'react';
import type { User } from '@cyberops/types';
import type { Session } from './auth';

interface CurrentSession {
  session: Session;
  user: User;
}

const SessionContext = createContext<CurrentSession | null>(null);

export function SessionProvider({
  value,
  children,
}: {
  value: CurrentSession;
  children: ReactNode;
}) {
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

/**
 * Hook for components rendered under <SessionProvider> (i.e. anything inside
 * the (app) route group). Throws if no provider is present so missing wiring
 * is loud rather than silently null.
 */
export function useCurrentSession(): CurrentSession {
  const value = useContext(SessionContext);
  if (!value) {
    throw new Error('useCurrentSession must be used inside SessionProvider');
  }
  return value;
}
