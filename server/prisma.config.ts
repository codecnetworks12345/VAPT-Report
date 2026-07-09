/// <reference types="node" />
import 'dotenv/config';
import { defineConfig } from 'prisma/config';

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
  },
  datasource: {
    // Migrations need session-mode access (advisory locks) — use DIRECT_URL when set,
    // falling back to DATABASE_URL for local/non-pooled setups.
    url: process.env['DIRECT_URL'] ?? process.env['DATABASE_URL'],
  },
});
