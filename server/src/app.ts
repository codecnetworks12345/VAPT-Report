import express, { type Express } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import swaggerUi from 'swagger-ui-express';
import { env } from './config/env.js';
import { prisma } from './config/prisma.js';
import { apiRouter } from './routes/index.js';
import { errorHandler } from './middleware/errorHandler.js';
import { openApiSpec } from './docs/openapi.js';

/**
 * Build the fully-wired Express app (no network binding). Kept separate from
 * `server.ts` so it can be imported by tests / tooling without starting a
 * listener.
 */
export function createApp(): Express {
  const app = express();

  // Allowed browser origins: the configured list plus, in development, any
  // localhost / 127.0.0.1 port so a dev-server port bump doesn't break CORS.
  const allowedOrigins = env.CORS_ORIGIN.split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  // CSP is disabled so the Swagger UI (inline assets) renders; all other
  // helmet protections stay on.
  app.use(helmet({ contentSecurityPolicy: false }));
  app.use(
    cors({
      origin(origin, callback) {
        if (!origin || allowedOrigins.includes(origin)) {
          callback(null, true);
          return;
        }
        if (env.NODE_ENV !== 'production' && /^https?:\/\/(localhost|127\.0\.0\.1):\d+$/.test(origin)) {
          callback(null, true);
          return;
        }
        callback(new Error(`Not allowed by CORS: ${origin}`));
      },
      credentials: true,
    }),
  );
  // Generous limit: report bodies can carry base64 images (rich-text editor).
  app.use(express.json({ limit: '25mb' }));

  app.get('/', (_req, res) => {
    res.json({ message: 'VAPT Management Server is running', docs: '/api/docs' });
  });

  app.get('/health', async (_req, res) => {
    try {
      await prisma.$queryRaw`SELECT 1`;
      res.json({ status: 'ok', db: 'connected' });
    } catch (err) {
      res.status(503).json({
        status: 'error',
        db: 'disconnected',
        message: err instanceof Error ? err.message : 'unknown error',
      });
    }
  });

  // Interactive API docs (Swagger UI) + raw spec.
  app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(openApiSpec, { customSiteTitle: 'VAPT Management API' }));
  app.get('/api/docs.json', (_req, res) => res.json(openApiSpec));

  app.use('/api', apiRouter);

  app.use(errorHandler);

  return app;
}
