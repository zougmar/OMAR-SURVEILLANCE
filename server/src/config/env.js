import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { z } from 'zod';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../../../.env') });

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(5000),
  MONGODB_URI: z.string().default(''),
  JWT_ACCESS_SECRET: z.string().default(''),
  JWT_REFRESH_SECRET: z.string().default(''),
  JWT_ACCESS_EXPIRES_IN: z.string().default('15m'),
  JWT_REFRESH_EXPIRES_IN: z.string().default('7d'),
  WEB_URL: z.string().default('http://localhost:5173'),
  API_BASE_URL: z.string().default('http://localhost:5000/api/v1'),
  SMTP_HOST: z.string().default(''),
  SMTP_PORT: z.coerce.number().int().positive().default(587),
  SMTP_USER: z.string().default(''),
  SMTP_PASS: z.string().default(''),
  SMTP_FROM: z.string().default(''),
  OWNER_EMAIL: z.string().default(''),
  OWNER_PASSWORD: z.string().default(''),
  OWNER_FIRST_NAME: z.string().default(''),
  OWNER_LAST_NAME: z.string().default(''),
  OWNER_PHONE: z.string().default(''),
  OWNER_JOB_TITLE: z.string().default(''),
  LOCATION_RETENTION_DAYS: z.coerce.number().int().positive().max(3650).default(90),
  LOCATION_STALE_MS: z.coerce.number().int().positive().default(90_000),
  LOCATION_INTERVAL_MS: z.coerce.number().int().positive().default(30_000),
});

const parsed = schema.parse(process.env);

function resolveSecret(value, name) {
  if (typeof value === 'string' && value.length >= 32) return value;
  if (parsed.NODE_ENV === 'test') return `test-${name}-secret-padding-32chars`;
  return '';
}

export const env = {
  nodeEnv: parsed.NODE_ENV,
  isProduction: parsed.NODE_ENV === 'production',
  isTest: parsed.NODE_ENV === 'test',
  port: parsed.PORT,
  mongodbUri: parsed.MONGODB_URI,
  jwtAccessSecret: resolveSecret(parsed.JWT_ACCESS_SECRET, 'access'),
  jwtRefreshSecret: resolveSecret(parsed.JWT_REFRESH_SECRET, 'refresh'),
  jwtAccessExpiresIn: parsed.JWT_ACCESS_EXPIRES_IN,
  jwtRefreshExpiresIn: parsed.JWT_REFRESH_EXPIRES_IN,
  webUrl: parsed.WEB_URL,
  apiBaseUrl: parsed.API_BASE_URL,
  corsOrigins: [...new Set([
    ...parsed.WEB_URL.split(',').map((origin) => origin.trim()).filter(Boolean),
    ...['VERCEL_PROJECT_PRODUCTION_URL', 'VERCEL_BRANCH_URL', 'VERCEL_URL'].flatMap((key) => {
      const host = process.env[key];
      if (!host) return [];
      return [(host.startsWith('http') ? host : `https://${host}`).replace(/\/$/, '')];
    }),
  ])],
  smtp: {
    host: parsed.SMTP_HOST,
    port: parsed.SMTP_PORT,
    user: parsed.SMTP_USER,
    pass: parsed.SMTP_PASS,
    from: parsed.SMTP_FROM,
  },
  owner: {
    email: parsed.OWNER_EMAIL,
    password: parsed.OWNER_PASSWORD,
    firstName: parsed.OWNER_FIRST_NAME,
    lastName: parsed.OWNER_LAST_NAME,
    phone: parsed.OWNER_PHONE,
    jobTitle: parsed.OWNER_JOB_TITLE,
  },
  location: {
    retentionDays: parsed.LOCATION_RETENTION_DAYS,
    staleMs: parsed.LOCATION_STALE_MS,
    intervalMs: parsed.LOCATION_INTERVAL_MS,
    minDistanceMeters: 25,
  },
};

export function assertRuntimeEnv() {
  const missing = [];
  if (!env.mongodbUri) missing.push('MONGODB_URI');
  if (!env.jwtAccessSecret || env.jwtAccessSecret.length < 32) missing.push('JWT_ACCESS_SECRET (min 32 characters)');
  if (!env.jwtRefreshSecret || env.jwtRefreshSecret.length < 32) missing.push('JWT_REFRESH_SECRET (min 32 characters)');
  if (env.jwtAccessSecret && env.jwtAccessSecret === env.jwtRefreshSecret) {
    missing.push('JWT_ACCESS_SECRET and JWT_REFRESH_SECRET must be different');
  }
  if (missing.length) {
    const error = new Error(`Missing or invalid environment variables: ${missing.join(', ')}`);
    error.code = 'ENV_INVALID';
    throw error;
  }
}
