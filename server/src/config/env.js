import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const serverRoot = path.resolve(__dirname, '../..');

dotenv.config({ path: path.join(serverRoot, '.env') });

const envSchema = z.object({
  PORT: z.coerce.number().int().min(1).max(65535).default(5000),
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  CLIENT_URL: z.string().url().default('http://localhost:5173'),
  CLERK_PUBLISHABLE_KEY: z.string().optional().default(''),
  CLERK_SECRET_KEY: z.string().optional().default(''),
  OPENAI_API_KEY: z.string().optional().default(''),
  OPENAI_MODEL: z.string().default('gpt-4.1-mini'),
  DATABASE_URL: z.string().optional().default(''),
  ADMIN_EMAILS: z.string().optional().default(''),
  DB_PATH: z.string().default('./data/luminalearn.db'),
  UPLOAD_MAX_MB: z.coerce.number().min(1).max(100).default(25),
});

const parsed = envSchema.safeParse(process.env);
if (!parsed.success) {
  console.error('Invalid environment configuration:', parsed.error.flatten().fieldErrors);
  process.exit(1);
}

export const env = {
  ...parsed.data,
  SERVER_ROOT: serverRoot,
  RESOLVED_DB_PATH: path.isAbsolute(parsed.data.DB_PATH)
    ? parsed.data.DB_PATH
    : path.resolve(serverRoot, parsed.data.DB_PATH),
  UPLOAD_DIR: path.resolve(serverRoot, 'uploads'),
};

export function isClerkConfigured() {
  return Boolean(
    env.CLERK_PUBLISHABLE_KEY?.startsWith('pk_') &&
    env.CLERK_SECRET_KEY?.startsWith('sk_')
  );
}

export function isOpenAIConfigured() {
  return Boolean(env.OPENAI_API_KEY && env.OPENAI_API_KEY.trim().startsWith('sk-'));
}

export function isPostgresConfigured() {
  return Boolean(env.DATABASE_URL && env.DATABASE_URL.trim().startsWith('postgres'));
}

export function getAdminEmails() {
  return new Set(
    (env.ADMIN_EMAILS || '')
      .split(',')
      .map((e) => e.trim().toLowerCase())
      .filter(Boolean)
  );
}
