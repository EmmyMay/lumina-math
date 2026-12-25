import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

export interface SqliteStatement {
  run: (...params: unknown[]) => { changes: number | bigint; lastInsertRowid: number | bigint };
  get: (...params: unknown[]) => Record<string, unknown> | undefined;
  all: (...params: unknown[]) => Record<string, unknown>[];
}

export interface SqliteDatabase {
  exec: (sql: string) => void;
  prepare: (sql: string) => SqliteStatement;
  close: () => void;
}

// Built-in Node 22+/24+ SQLite module (zero native addon compilation required)
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { DatabaseSync } = require('node:sqlite') as {
  DatabaseSync: new (location: string) => SqliteDatabase;
};

export const RESERVED_INTERNAL_KV_KEYS = new Set([
  'migrated_from_json',
  'progress_meta',
  'window_bounds',
]);

export function safeParseJson<T>(raw: unknown, fallback: T): T {
  if (typeof raw !== 'string' || !raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function openSqliteDatabase(dbPath: string): SqliteDatabase {
  if (dbPath !== ':memory:') {
    mkdirSync(dirname(dbPath), { recursive: true });
  }
  return new DatabaseSync(dbPath);
}

const txDepthMap = new WeakMap<SqliteDatabase, number>();

/**
 * Executes `fn` inside a SQLite transaction. Supports nested calls cleanly via SAVEPOINTs
 * so composite operations (e.g., legacy migration or full backup import) remain atomic.
 */
export function withTransaction<T>(db: SqliteDatabase, fn: () => T): T {
  const depth = txDepthMap.get(db) ?? 0;
  if (depth === 0) {
    db.exec('BEGIN');
    txDepthMap.set(db, 1);
    try {
      const result = fn();
      db.exec('COMMIT');
      return result;
    } catch (err) {
      try {
        db.exec('ROLLBACK');
      } catch {
        // ignore rollback error
      }
      throw err;
    } finally {
      txDepthMap.set(db, 0);
    }
  }

  const sp = `lumina_sp_${depth}`;
  db.exec(`SAVEPOINT ${sp}`);
  txDepthMap.set(db, depth + 1);
  try {
    const result = fn();
    db.exec(`RELEASE SAVEPOINT ${sp}`);
    return result;
  } catch (err) {
    try {
      db.exec(`ROLLBACK TO SAVEPOINT ${sp}`);
      db.exec(`RELEASE SAVEPOINT ${sp}`);
    } catch {
      // ignore savepoint rollback error
    }
    throw err;
  } finally {
    txDepthMap.set(db, depth);
  }
}

export function initSchema(db: SqliteDatabase): void {
  db.exec(`
    PRAGMA busy_timeout = 5000;
    PRAGMA journal_mode = WAL;
    PRAGMA synchronous = NORMAL;
    PRAGMA foreign_keys = ON;
  `);

  const row = db.prepare('PRAGMA user_version').get();
  const version = Number(row?.user_version ?? 0);

  if (version < 1) {
    withTransaction(db, () => {
      db.exec(`
        CREATE TABLE IF NOT EXISTS kv_settings (
          key TEXT PRIMARY KEY,
          value TEXT NOT NULL,
          updated_at INTEGER NOT NULL
        );

        CREATE TABLE IF NOT EXISTS skill_progress (
          skill_id TEXT PRIMARY KEY,
          smart_score INTEGER NOT NULL DEFAULT 0,
          attempts INTEGER NOT NULL DEFAULT 0,
          correct INTEGER NOT NULL DEFAULT 0,
          streak INTEGER NOT NULL DEFAULT 0,
          best_streak INTEGER NOT NULL DEFAULT 0,
          last_practiced_at INTEGER,
          next_review_at INTEGER,
          srs_stage INTEGER NOT NULL DEFAULT 0,
          completed_challenges_json TEXT NOT NULL DEFAULT '[]',
          aha_note TEXT NOT NULL DEFAULT '',
          updated_at INTEGER NOT NULL
        );

        CREATE INDEX IF NOT EXISTS idx_skill_review
          ON skill_progress (next_review_at);

        CREATE TABLE IF NOT EXISTS practice_attempts (
          id TEXT PRIMARY KEY,
          skill_id TEXT NOT NULL,
          tier INTEGER NOT NULL DEFAULT 1,
          kind TEXT NOT NULL DEFAULT 'numeric',
          prompt TEXT NOT NULL,
          prompt_latex TEXT,
          user_answer TEXT NOT NULL,
          correct_answer TEXT NOT NULL,
          is_correct INTEGER NOT NULL,
          created_at INTEGER NOT NULL
        );

        CREATE INDEX IF NOT EXISTS idx_attempts_skill_time
          ON practice_attempts (skill_id, created_at DESC);

        CREATE INDEX IF NOT EXISTS idx_attempts_created
          ON practice_attempts (created_at DESC);

        CREATE TABLE IF NOT EXISTS mistakes (
          id TEXT PRIMARY KEY,
          skill_id TEXT NOT NULL,
          prompt TEXT NOT NULL,
          prompt_latex TEXT,
          user_answer TEXT NOT NULL,
          correct_answer TEXT NOT NULL,
          walkthrough_json TEXT NOT NULL DEFAULT '[]',
          timestamp INTEGER NOT NULL,
          resolved INTEGER NOT NULL DEFAULT 0
        );

        CREATE INDEX IF NOT EXISTS idx_mistakes_resolved_time
          ON mistakes (resolved, timestamp DESC);

        CREATE TABLE IF NOT EXISTS study_days (
          date_key TEXT PRIMARY KEY,
          minutes INTEGER NOT NULL DEFAULT 0,
          answered INTEGER NOT NULL DEFAULT 0,
          correct INTEGER NOT NULL DEFAULT 0
        );

        CREATE TABLE IF NOT EXISTS tutor_threads (
          id TEXT PRIMARY KEY,
          title TEXT NOT NULL,
          skill_id TEXT,
          soul TEXT NOT NULL DEFAULT 'antigravity',
          mode TEXT NOT NULL DEFAULT 'socratic',
          created_at INTEGER NOT NULL,
          updated_at INTEGER NOT NULL
        );

        CREATE INDEX IF NOT EXISTS idx_threads_updated
          ON tutor_threads (updated_at DESC);

        CREATE TABLE IF NOT EXISTS tutor_messages (
          id TEXT PRIMARY KEY,
          thread_id TEXT NOT NULL REFERENCES tutor_threads(id) ON DELETE CASCADE,
          role TEXT NOT NULL,
          content TEXT NOT NULL,
          display_content TEXT,
          soul TEXT,
          pinned_json TEXT,
          error TEXT,
          created_at INTEGER NOT NULL
        );

        CREATE INDEX IF NOT EXISTS idx_messages_thread_time
          ON tutor_messages (thread_id, created_at ASC);

        CREATE TABLE IF NOT EXISTS saved_whiteboards (
          id TEXT PRIMARY KEY,
          title TEXT NOT NULL,
          subtitle TEXT,
          skill_id TEXT,
          thread_id TEXT,
          spec_json TEXT NOT NULL,
          strokes_json TEXT,
          created_at INTEGER NOT NULL,
          updated_at INTEGER NOT NULL
        );

        CREATE INDEX IF NOT EXISTS idx_whiteboards_updated
          ON saved_whiteboards (updated_at DESC);

        PRAGMA user_version = 2;
      `);
    });
  } else if (version < 2) {
    withTransaction(db, () => {
      db.exec(`
        CREATE INDEX IF NOT EXISTS idx_attempts_created
          ON practice_attempts (created_at DESC);

        PRAGMA user_version = 2;
      `);
    });
  }
}
