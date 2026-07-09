import { Router } from 'express';
import type { ZodType } from 'zod';
import { requireAuth } from '../middleware/requireAuth.js';
import { validateBody } from '../middleware/validate.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { readIdParam, getOr404 } from './http.js';

/** The data-layer shape a resource must expose to get a standard CRUD router. */
export interface CrudService<Entity, Input> {
  list(): Promise<Entity[]>;
  get(id: string): Promise<Entity | null>;
  create(input: Input): Promise<Entity>;
  update(id: string, input: Input): Promise<Entity>;
  remove(id: string): Promise<unknown>;
}

export interface CrudRouterOptions<Entity, Input> {
  service: CrudService<Entity, Input>;
  /** Zod schema used to validate create + update bodies. */
  schema: ZodType<Input>;
  /** Human-readable name for 404 messages, e.g. "Report type". */
  resource: string;
  /** JSON key for a single entity in responses, e.g. "reportType". */
  key: string;
  /** JSON key for the list in responses, e.g. "reportTypes". */
  listKey: string;
}

/**
 * Build a standard authenticated CRUD router for a simple catalog resource:
 *
 *   GET    /      → 200 { [listKey]: Entity[] }
 *   POST   /      → 201 { [key]: Entity }     (body validated)
 *   PUT    /:id   → 200 { [key]: Entity }     (404 if missing, body validated)
 *   DELETE /:id   → 204                       (404 if missing)
 *
 * A new catalog resource becomes a single `createCrudRouter(...)` call instead
 * of a near-identical controller + routes file. Resources that need custom
 * behaviour (auth, reports, upserts) keep their bespoke slice.
 */
export function createCrudRouter<Entity, Input>({
  service,
  schema,
  resource,
  key,
  listKey,
}: CrudRouterOptions<Entity, Input>): Router {
  const router: Router = Router();
  router.use(requireAuth);

  router.get(
    '/',
    asyncHandler(async (_req, res) => {
      res.json({ [listKey]: await service.list() });
    }),
  );

  router.post(
    '/',
    validateBody(schema),
    asyncHandler(async (req, res) => {
      const entity = await service.create(req.body as Input);
      res.status(201).json({ [key]: entity });
    }),
  );

  router.put(
    '/:id',
    validateBody(schema),
    asyncHandler(async (req, res) => {
      const id = readIdParam(req);
      await getOr404(service.get(id), resource);
      const entity = await service.update(id, req.body as Input);
      res.json({ [key]: entity });
    }),
  );

  router.delete(
    '/:id',
    asyncHandler(async (req, res) => {
      const id = readIdParam(req);
      await getOr404(service.get(id), resource);
      await service.remove(id);
      res.status(204).end();
    }),
  );

  return router;
}
