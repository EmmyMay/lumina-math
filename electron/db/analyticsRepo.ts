import { existsSync, mkdirSync, readdirSync, renameSync, unlinkSync } from 'node:fs';
import { join } from 'node:path';
import type {
  DbFullBackup,
  DbPracticeAttempt,
  DbProgressSnapshot,
  DbSavedWhiteboard,
  DbStatsSummary,
  DbStudyDay,
  DbTutorMessage,
  DbTutorThread,
} from '../../shared/ipcTypes';
import {
  listAllKv,
  loadProgress,
  saveFullProgress,
  setKv,
} from './progressRepo';
import {
  RESERVED_INTERNAL_KV_KEYS,
  safeParseJson,
  withTransaction,
  type SqliteDatabase,
} from './schema';

const EMPTY_PROGRESS: DbProgressSnapshot = {
  version: 1,
  skills: {},
  mistakes: [],
  dailyStreak: 0,
  lastActiveDate: null,
  totalMinutes: 0,
  totalAnswered: 0,
  placementCompleted: false,
  recommendedTierId: 'tier-foundations',
};

export function recordAttempt(
  db: SqliteDatabase,
  attempt: DbPracticeAttempt,
  dateKey: string
): void {
  withTransaction(db, () => {
    const res = db
      .prepare(
        `INSERT OR IGNORE INTO practice_attempts (
          id, skill_id, tier, kind, prompt, prompt_latex,
          user_answer, correct_answer, is_correct, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        attempt.id,
        attempt.skillId,
        attempt.tier,
        attempt.kind,
        attempt.prompt,
        attempt.promptLatex ?? null,
        attempt.userAnswer,
        attempt.correctAnswer,
        attempt.isCorrect ? 1 : 0,
        attempt.createdAt
      );

    if (Number(res.changes) === 1) {
      db.prepare(
        `INSERT INTO study_days (date_key, minutes, answered, correct)
         VALUES (?, 0, 1, ?)
         ON CONFLICT(date_key) DO UPDATE SET
           answered = answered + 1,
           correct = correct + excluded.correct`
      ).run(dateKey, attempt.isCorrect ? 1 : 0);
    }
  });
}

export function recordStudyMinute(db: SqliteDatabase, dateKey: string): void {
  db.prepare(
    `INSERT INTO study_days (date_key, minutes, answered, correct)
     VALUES (?, 1, 0, 0)
     ON CONFLICT(date_key) DO UPDATE SET minutes = minutes + 1`
  ).run(dateKey);
}

export function listStudyDays(db: SqliteDatabase, limit = 90): DbStudyDay[] {
  const rows = db
    .prepare(
      'SELECT date_key, minutes, answered, correct FROM study_days ORDER BY date_key DESC LIMIT ?'
    )
    .all(limit);
  return rows.map((r) => ({
    dateKey: String(r.date_key),
    minutes: Number(r.minutes ?? 0),
    answered: Number(r.answered ?? 0),
    correct: Number(r.correct ?? 0),
  }));
}

export function listRecentAttempts(
  db: SqliteDatabase,
  skillId?: string,
  limit = 50
): DbPracticeAttempt[] {
  const rows = skillId
    ? db
        .prepare(
          'SELECT * FROM practice_attempts WHERE skill_id = ? ORDER BY created_at DESC LIMIT ?'
        )
        .all(skillId, limit)
    : db
        .prepare('SELECT * FROM practice_attempts ORDER BY created_at DESC LIMIT ?')
        .all(limit);

  return rows.map((r) => ({
    id: String(r.id),
    skillId: String(r.skill_id),
    tier: Number(r.tier),
    kind: String(r.kind),
    prompt: String(r.prompt),
    promptLatex: r.prompt_latex ? String(r.prompt_latex) : undefined,
    userAnswer: String(r.user_answer),
    correctAnswer: String(r.correct_answer),
    isCorrect: Number(r.is_correct) === 1,
    createdAt: Number(r.created_at),
  }));
}

export function getStats(db: SqliteDatabase, dbPath: string): DbStatsSummary {
  const attempts = Number(
    db.prepare('SELECT COUNT(*) AS c FROM practice_attempts').get()?.c ?? 0
  );
  const threads = Number(
    db.prepare('SELECT COUNT(*) AS c FROM tutor_threads').get()?.c ?? 0
  );
  const whiteboards = Number(
    db.prepare('SELECT COUNT(*) AS c FROM saved_whiteboards').get()?.c ?? 0
  );
  const studyDays = Number(
    db.prepare('SELECT COUNT(*) AS c FROM study_days').get()?.c ?? 0
  );
  return {
    dbPath,
    totalAttempts: attempts,
    totalThreads: threads,
    totalWhiteboards: whiteboards,
    studyDaysCount: studyDays,
  };
}

export function exportFullBackup(db: SqliteDatabase): DbFullBackup {
  const progress = loadProgress(db) ?? { ...EMPTY_PROGRESS, skills: {}, mistakes: [] };

  const attemptRows = db
    .prepare('SELECT * FROM practice_attempts ORDER BY created_at DESC')
    .all();
  const attempts: DbPracticeAttempt[] = attemptRows.map((r) => ({
    id: String(r.id),
    skillId: String(r.skill_id),
    tier: Number(r.tier),
    kind: String(r.kind),
    prompt: String(r.prompt),
    promptLatex: r.prompt_latex ? String(r.prompt_latex) : undefined,
    userAnswer: String(r.user_answer),
    correctAnswer: String(r.correct_answer),
    isCorrect: Number(r.is_correct) === 1,
    createdAt: Number(r.created_at),
  }));

  const studyDayRows = db
    .prepare('SELECT date_key, minutes, answered, correct FROM study_days ORDER BY date_key DESC')
    .all();
  const studyDays: DbStudyDay[] = studyDayRows.map((r) => ({
    dateKey: String(r.date_key),
    minutes: Number(r.minutes ?? 0),
    answered: Number(r.answered ?? 0),
    correct: Number(r.correct ?? 0),
  }));

  const threadRows = db
    .prepare('SELECT * FROM tutor_threads ORDER BY updated_at DESC')
    .all();
  const threads: DbTutorThread[] = threadRows.map((r) => ({
    id: String(r.id),
    title: String(r.title),
    skillId: r.skill_id ? String(r.skill_id) : null,
    soul: String(r.soul),
    mode: String(r.mode),
    createdAt: Number(r.created_at),
    updatedAt: Number(r.updated_at),
  }));

  const msgRows = db
    .prepare('SELECT * FROM tutor_messages ORDER BY created_at ASC')
    .all();
  const messages: DbTutorMessage[] = msgRows.map((r) => ({
    id: String(r.id),
    threadId: String(r.thread_id),
    role: r.role === 'user' ? 'user' : 'assistant',
    content: String(r.content),
    displayContent: r.display_content ? String(r.display_content) : null,
    soul: r.soul ? String(r.soul) : null,
    pinned: safeParseJson<{ kind: string; label: string; excerpt: string } | null>(
      r.pinned_json,
      null
    ),
    error: r.error ? String(r.error) : null,
    createdAt: Number(r.created_at),
  }));

  const wbRows = db
    .prepare('SELECT * FROM saved_whiteboards ORDER BY updated_at DESC')
    .all();
  const whiteboards: DbSavedWhiteboard[] = wbRows.map((r) => ({
    id: String(r.id),
    title: String(r.title),
    subtitle: r.subtitle ? String(r.subtitle) : null,
    skillId: r.skill_id ? String(r.skill_id) : null,
    threadId: r.thread_id ? String(r.thread_id) : null,
    specJson: String(r.spec_json),
    strokesJson: r.strokes_json ? String(r.strokes_json) : null,
    createdAt: Number(r.created_at),
    updatedAt: Number(r.updated_at),
  }));

  const allKv = listAllKv(db);
  const kvSettings: Record<string, string> = {};
  for (const [k, v] of Object.entries(allKv)) {
    if (!RESERVED_INTERNAL_KV_KEYS.has(k)) {
      kvSettings[k] = v;
    }
  }

  return {
    format: 'lumina-full-backup-v1',
    exportedAt: Date.now(),
    progress,
    attempts,
    studyDays,
    threads,
    messages,
    whiteboards,
    kvSettings,
  };
}

export function importFullBackup(db: SqliteDatabase, backup: DbFullBackup): void {
  if (!backup || typeof backup !== 'object' || !backup.progress) {
    throw new Error('Invalid backup payload');
  }

  withTransaction(db, () => {
    saveFullProgress(db, backup.progress, true);

    db.prepare('DELETE FROM practice_attempts').run();
    const insertAttempt = db.prepare(`
      INSERT OR REPLACE INTO practice_attempts (
        id, skill_id, tier, kind, prompt, prompt_latex,
        user_answer, correct_answer, is_correct, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const a of Array.isArray(backup.attempts) ? backup.attempts : []) {
      if (!a || typeof a.id !== 'string') continue;
      insertAttempt.run(
        a.id,
        String(a.skillId ?? ''),
        Number(a.tier ?? 1),
        String(a.kind ?? 'number'),
        String(a.prompt ?? ''),
        a.promptLatex ?? null,
        String(a.userAnswer ?? ''),
        String(a.correctAnswer ?? ''),
        a.isCorrect ? 1 : 0,
        Number(a.createdAt ?? Date.now())
      );
    }

    db.prepare('DELETE FROM study_days').run();
    const insertDay = db.prepare(`
      INSERT OR REPLACE INTO study_days (date_key, minutes, answered, correct)
      VALUES (?, ?, ?, ?)
    `);
    for (const d of Array.isArray(backup.studyDays) ? backup.studyDays : []) {
      if (!d || typeof d.dateKey !== 'string') continue;
      insertDay.run(
        d.dateKey,
        Number(d.minutes ?? 0),
        Number(d.answered ?? 0),
        Number(d.correct ?? 0)
      );
    }

    // Deleting threads cascades tutor_messages
    db.prepare('DELETE FROM tutor_threads').run();
    const insertThread = db.prepare(`
      INSERT OR REPLACE INTO tutor_threads (id, title, skill_id, soul, mode, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    const validThreadIds = new Set<string>();
    for (const t of Array.isArray(backup.threads) ? backup.threads : []) {
      if (!t || typeof t.id !== 'string') continue;
      validThreadIds.add(t.id);
      insertThread.run(
        t.id,
        String(t.title ?? 'Session'),
        t.skillId ?? null,
        String(t.soul ?? 'antigravity'),
        String(t.mode ?? 'socratic'),
        Number(t.createdAt ?? Date.now()),
        Number(t.updatedAt ?? Date.now())
      );
    }

    const insertMessage = db.prepare(`
      INSERT OR REPLACE INTO tutor_messages (
        id, thread_id, role, content, display_content, soul, pinned_json, error, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const m of Array.isArray(backup.messages) ? backup.messages : []) {
      if (!m || typeof m.id !== 'string' || !validThreadIds.has(m.threadId)) continue;
      insertMessage.run(
        m.id,
        m.threadId,
        m.role === 'user' ? 'user' : 'assistant',
        String(m.content ?? ''),
        m.displayContent ?? null,
        m.soul ?? null,
        m.pinned ? JSON.stringify(m.pinned) : null,
        m.error ?? null,
        Number(m.createdAt ?? Date.now())
      );
    }

    db.prepare('DELETE FROM saved_whiteboards').run();
    const insertWb = db.prepare(`
      INSERT OR REPLACE INTO saved_whiteboards (
        id, title, subtitle, skill_id, thread_id, spec_json, strokes_json, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const wb of Array.isArray(backup.whiteboards) ? backup.whiteboards : []) {
      if (!wb || typeof wb.id !== 'string') continue;
      insertWb.run(
        wb.id,
        String(wb.title ?? 'Whiteboard'),
        wb.subtitle ?? null,
        wb.skillId ?? null,
        wb.threadId ?? null,
        String(wb.specJson ?? '{}'),
        wb.strokesJson ?? null,
        Number(wb.createdAt ?? Date.now()),
        Number(wb.updatedAt ?? Date.now())
      );
    }

    if (backup.kvSettings && typeof backup.kvSettings === 'object') {
      // Remove non-reserved kv_settings keys before restoring so stale keys don't linger
      const existing = listAllKv(db);
      const delKv = db.prepare('DELETE FROM kv_settings WHERE key = ?');
      for (const k of Object.keys(existing)) {
        if (!RESERVED_INTERNAL_KV_KEYS.has(k)) {
          delKv.run(k);
        }
      }
      for (const [k, v] of Object.entries(backup.kvSettings)) {
        if (typeof v === 'string' && !RESERVED_INTERNAL_KV_KEYS.has(k)) {
          setKv(db, k, v);
        }
      }
    }
  });
}

function localDateStamp(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Creates a safe daily SQLite backup snapshot using `VACUUM INTO` and keeps
 * only the most recent `maxBackups` (default 5) daily snapshots.
 */
export function createRollingBackup(
  db: SqliteDatabase,
  dbPath: string,
  backupDir: string,
  maxBackups = 5
): string | null {
  if (dbPath === ':memory:') return null;
  mkdirSync(backupDir, { recursive: true });

  const finalPath = join(backupDir, `lumina-backup-${localDateStamp()}.db`);
  if (existsSync(finalPath)) {
    return finalPath;
  }

  const tmpPath = `${finalPath}.tmp-${process.pid}-${Date.now()}`;
  try {
    if (existsSync(tmpPath)) {
      unlinkSync(tmpPath);
    }
    const escapedPath = tmpPath.replace(/'/g, "''");
    db.exec(`VACUUM INTO '${escapedPath}'`);
    renameSync(tmpPath, finalPath);
  } catch (err) {
    try {
      if (existsSync(tmpPath)) unlinkSync(tmpPath);
    } catch {
      // ignore cleanup error
    }
    throw err;
  }

  // Prune older snapshots beyond `maxBackups`
  try {
    const entries = readdirSync(backupDir)
      .filter((name) => /^lumina-backup-\d{4}-\d{2}-\d{2}\.db$/.test(name))
      .sort();
    const excess = entries.length - Math.max(1, maxBackups);
    for (let i = 0; i < excess; i++) {
      try {
        unlinkSync(join(backupDir, entries[i]));
      } catch {
        // ignore prune error
      }
    }
  } catch {
    // ignore readdir error
  }

  return finalPath;
}
