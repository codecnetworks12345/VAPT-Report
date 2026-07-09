import { randomUUID } from 'node:crypto';

interface Challenge {
  id: string;
  issuedAt: number;
  expiresAt: number;
}

const TTL_MS = 2 * 60 * 1000;
const MIN_DRAG_MS = 200;
const MAX_DRAG_MS = 6000;

const store = new Map<string, Challenge>();

setInterval(() => {
  const now = Date.now();
  for (const [id, c] of store) if (c.expiresAt < now) store.delete(id);
}, 30_000).unref?.();

export function issueChallenge(): Challenge {
  const now = Date.now();
  const c: Challenge = { id: randomUUID(), issuedAt: now, expiresAt: now + TTL_MS };
  store.set(c.id, c);
  return c;
}

export interface SolutionMetrics {
  dragMs: number;
  reached: boolean;
}

export interface ConsumeResult {
  ok: boolean;
  reason?: string;
}

export function consumeChallenge(id: string, metrics: SolutionMetrics): ConsumeResult {
  const c = store.get(id);
  if (!c) return { ok: false, reason: 'challenge_unknown_or_used' };
  store.delete(c.id);
  if (Date.now() > c.expiresAt) return { ok: false, reason: 'challenge_expired' };
  if (!metrics.reached) return { ok: false, reason: 'slider_not_completed' };
  if (metrics.dragMs < MIN_DRAG_MS) return { ok: false, reason: 'drag_too_fast' };
  if (metrics.dragMs > MAX_DRAG_MS) return { ok: false, reason: 'drag_too_slow' };
  return { ok: true };
}
