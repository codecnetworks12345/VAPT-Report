import { z } from 'zod';

const schema = z.object({
  PORT: z.coerce.number().default(4000),
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),
  JWT_ACCESS_SECRET: z.string().min(16, 'JWT_ACCESS_SECRET must be >= 16 chars'),
  JWT_CAPTCHA_SECRET: z.string().min(16, 'JWT_CAPTCHA_SECRET must be >= 16 chars'),
  ACCESS_TOKEN_TTL: z.string().default('1d'),
  CAPTCHA_TOKEN_TTL: z.string().default('5m'),
  // Comma-separated list of allowed browser origins. In development, any
  // localhost port is also allowed (see server.ts) so a dev-port bump is fine.
  CORS_ORIGIN: z.string().default('http://localhost:3000,http://localhost:3001'),
});

const parsed = schema.safeParse(process.env);

if (!parsed.success) {
  console.error('Invalid environment variables:');
  console.error(parsed.error.flatten().fieldErrors);
  process.exit(1);
}

export const env = parsed.data;
