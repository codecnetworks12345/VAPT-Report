import type { Request } from 'express';
import { HttpError } from './httpError.js';

/**
 * Read a route param as a single trimmed string. Express types params as
 * `string | string[]`, so this normalises the array/undefined cases in one
 * place instead of every controller re-implementing it.
 */
export function readIdParam(req: Request, name = 'id'): string {
  const value = req.params[name];
  return Array.isArray(value) ? String(value[0] ?? '') : String(value ?? '');
}

/**
 * Await a "find by id" call and throw a 404 when it resolves to null/undefined,
 * otherwise return the (narrowed, non-null) entity.
 */
export async function getOr404<T>(
  finder: Promise<T | null | undefined>,
  resource = 'Resource',
): Promise<T> {
  const found = await finder;
  if (found === null || found === undefined) {
    throw HttpError.notFound(`${resource} not found`);
  }
  return found;
}
