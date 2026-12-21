import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config({ path: '../../.env' });
dotenv.config();

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  DATABASE_URL: z.string().min(1).optional(),
  JWT_SECRET: z.string().min(16).default('dev-only-jwt-secret-change-in-production-32chars'),
  REFRESH_TOKEN_SECRET: z
    .string()
    .min(16)
    .default('dev-only-refresh-secret-change-in-production-32'),
  JWT_ACCESS_EXPIRES_IN: z.string().default('15m'),
  REFRESH_TOKEN_EXPIRES_DAYS: z.coerce.number().int().min(1).max(90).default(30),
  CORS_ALLOWED_ORIGIN: z.string().default('http://localhost:5173'),
  DEMO_USER_EMAIL: z.string().email().default('demo@internship-os.local'),
  FREEAI_API_KEY: z.string().trim().optional(),
  FREEAI_BASE_URL: z.string().url().default('https://www.freeai.com/api/v1'),
  FREEAI_MODEL: z.string().trim().min(1).default('auto/coding:free'),
  GOOGLE_CLIENT_ID: z.string().trim().optional(),
});

const parsed = envSchema.safeParse(process.env);
if (!parsed.success) {
  throw new Error(`Invalid environment configuration: ${JSON.stringify(parsed.error.flatten().fieldErrors)}`);
}

export const env = {
  ...parsed.data,
  corsOrigins: parsed.data.CORS_ALLOWED_ORIGIN.split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
};

export function assertProductionSecrets(): void {
  if (env.NODE_ENV === 'production') {
    if (!env.DATABASE_URL) {
      throw new Error('DATABASE_URL is required in production');
    }
    if (env.JWT_SECRET.startsWith('dev-only-') || env.JWT_SECRET.length < 32) {
      throw new Error('A strong JWT_SECRET (min 32 chars) is required in production');
    }
    if (env.REFRESH_TOKEN_SECRET.startsWith('dev-only-') || env.REFRESH_TOKEN_SECRET.length < 32) {
      throw new Error('A strong REFRESH_TOKEN_SECRET (min 32 chars) is required in production');
    }
    if (env.corsOrigins.includes('*')) {
      throw new Error('Wildcard CORS_ALLOWED_ORIGIN is prohibited in production');
    }
  }
}
