import 'dotenv/config';
import { createApp } from './app.js';
import { env } from './config/env.js';
import { prisma } from './config/prisma.js';

const app = createApp();

async function checkDbConnection() {
  try {
    await prisma.$queryRaw`SELECT 1`;
    console.log('Database connected');
  } catch (err) {
    console.error('Database connection failed:', err instanceof Error ? err.message : err);
  }
}

const server = app.listen(env.PORT, () => {
  console.log(`Server running on http://localhost:${env.PORT}`);
  console.log(`API docs at   http://localhost:${env.PORT}/api/docs`);
  void checkDbConnection();
});

async function shutdown(signal: string) {
  console.log(`\n${signal} received - closing server`);
  server.close();
  await prisma.$disconnect();
  process.exit(0);
}

process.on('SIGINT', () => void shutdown('SIGINT'));
process.on('SIGTERM', () => void shutdown('SIGTERM'));
