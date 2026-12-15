import { Pool } from 'pg';
import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import { env, isPostgresConfigured } from '../config/env.js';

let pgPool = null;
let sqliteDb = null;
let activeDriver = null; // 'postgres' | 'sqlite'

/**
 * Converts `?` positional placeholders (outside single-quoted literals) to `$1, $2, ...` for PostgreSQL.
 */
function toPgPlaceholders(sql) {
  let out = '';
  let idx = 1;
  let inSingleQuote = false;

  for (let i = 0; i < sql.length; i += 1) {
    const ch = sql[i];
    if (ch === "'") {
      if (inSingleQuote && sql[i + 1] === "'") {
        out += "''";
        i += 1;
        continue;
      }
      inSingleQuote = !inSingleQuote;
      out += ch;
    } else if (ch === '?' && !inSingleQuote) {
      out += `$${idx}`;
      idx += 1;
    } else {
      out += ch;
    }
  }
  return out;
}

/**
 * Ensures the target PostgreSQL database exists (if connecting to localhost/managed server with DB creation rights).
 */
async function ensurePostgresDatabaseExists(connectionString) {
  let parsed;
  try {
    parsed = new URL(connectionString);
  } catch {
    return;
  }

  const targetDb = parsed.pathname.replace(/^\//, '').trim();
  if (!targetDb || targetDb === 'postgres') return;

  const adminUrl = new URL(connectionString);
  adminUrl.pathname = '/postgres';

  const tempPool = new Pool({ connectionString: adminUrl.toString(), max: 1 });
  try {
    const existsRes = await tempPool.query('SELECT 1 FROM pg_database WHERE datname = $1', [
      targetDb,
    ]);
    if (existsRes.rowCount === 0) {
      const safeName = targetDb.replace(/[^a-zA-Z0-9_]/g, '');
      if (safeName) {
        await tempPool.query(`CREATE DATABASE "${safeName}"`);
      }
    }
  } catch {
    // Ignore if user lacks CREATEDB permission (e.g. hosted managed DB where DB already exists)
  } finally {
    await tempPool.end().catch(() => {});
  }
}

export async function initConnection() {
  if (activeDriver) return activeDriver;

  if (isPostgresConfigured()) {
    await ensurePostgresDatabaseExists(env.DATABASE_URL);
    pgPool = new Pool({
      connectionString: env.DATABASE_URL,
      max: 20,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 8000,
    });
    // Test connection cleanly
    await pgPool.query('SELECT 1');
    activeDriver = 'postgres';
    return activeDriver;
  }

  const dbDir = path.dirname(env.RESOLVED_DB_PATH);
  fs.mkdirSync(dbDir, { recursive: true });
  fs.mkdirSync(env.UPLOAD_DIR, { recursive: true });

  sqliteDb = new DatabaseSync(env.RESOLVED_DB_PATH);
  sqliteDb.exec('PRAGMA journal_mode = WAL;');
  sqliteDb.exec('PRAGMA foreign_keys = ON;');
  sqliteDb.exec('PRAGMA busy_timeout = 5000;');
  activeDriver = 'sqlite';
  return activeDriver;
}

export function getDbDriver() {
  return activeDriver || (isPostgresConfigured() ? 'postgres' : 'sqlite');
}

export async function queryOne(sql, params = []) {
  if (activeDriver === 'postgres') {
    const res = await pgPool.query(toPgPlaceholders(sql), params);
    return res.rows[0] || null;
  }
  return sqliteDb.prepare(sql).get(...params) || null;
}

export async function queryAll(sql, params = []) {
  if (activeDriver === 'postgres') {
    const res = await pgPool.query(toPgPlaceholders(sql), params);
    return res.rows;
  }
  return sqliteDb.prepare(sql).all(...params);
}

export async function execute(sql, params = []) {
  if (activeDriver === 'postgres') {
    const res = await pgPool.query(toPgPlaceholders(sql), params);
    return { changes: res.rowCount || 0 };
  }
  const info = sqliteDb.prepare(sql).run(...params);
  return { changes: info.changes || 0 };
}

export async function execRaw(sql) {
  if (activeDriver === 'postgres') {
    await pgPool.query(sql);
    return;
  }
  sqliteDb.exec(sql);
}

export function getLegacySqliteIfExists() {
  if (!fs.existsSync(env.RESOLVED_DB_PATH)) return null;
  return new DatabaseSync(env.RESOLVED_DB_PATH, { readOnly: true });
}

export async function closeDb() {
  if (pgPool) {
    await pgPool.end();
    pgPool = null;
  }
  if (sqliteDb) {
    sqliteDb.close();
    sqliteDb = null;
  }
  activeDriver = null;
}
