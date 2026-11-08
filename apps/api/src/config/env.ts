import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { z } from 'zod';

// The API workspace runs from apps/api, so resolve the shared root .env explicitly.
dotenv.config({ path: resolve(fileURLToPath(new URL('../../../../.env', import.meta.url))) });

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  DATABASE_URL: z.string().min(1),
  JWT_SECRET: z.string().min(24),
  JWT_EXPIRES_IN: z.string().default('8h'),
  WEB_ORIGIN: z.string().url().default('http://localhost:4200'),
});

export const env = envSchema.parse(process.env);
