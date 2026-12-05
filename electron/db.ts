import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

interface SqliteStatement {
  run: (...params: unknown[]) => { changes: number | bigint; lastInsertRowid: number | bigint };
  get: (...params: unknown[]) => Record<string, unknown> | undefined;
  all: (...params: unknown[]) => Record<string, unknown>[];
}

interface SqliteDatabase {
  exec: (sql: string) => void;
  prepare: (sql: string) => SqliteStatement;
  close: () => void;
}

// Built-in Node 22+/24+ SQLite module (zero native addon compilation required)
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { DatabaseSync } = require('node:sqlite') as {
  DatabaseSync: new (location: string) => SqliteDatabase;
};

export interface DbSkillProgress {
  skillId: string;
  smartScore: number;
  attempts: number;
  correct: number;
  streak: number;
  bestStreak: number;
  lastPracticedAt: number | null;
  nextReviewAt: number | null;
  srsStage: number;
  completedChallenges: number[];
  ahaNote: string;
}

export interface DbMistakeEntry {
  id: string;
  skillId: string;
  prompt: string;
  promptLatex?: string;
  userAnswer: string;
  correctAnswer: string;
  walkthroughSteps: string[];
  timestamp: number;
  resolved: boolean;
}

export interface DbPracticeAttempt {
  id: string;
  skillId: string;
  tier: number;
  kind: string;
  prompt: string;
  promptLatex?: string;
  userAnswer: string;
  correctAnswer: string;
  isCorrect: boolean;
  createdAt: number;
}

export interface DbStudyDay {
  dateKey: string;
  minutes: number;
  answered: number;
  correct: number;
}

export interface DbProgressSnapshot {
  version: number;
  skills: Record<string, DbSkillProgress>;
  mistakes: DbMistakeEntry[];
  dailyStreak: number;
  lastActiveDate: string | null;
  totalMinutes: number;
  totalAnswered: number;
  placementCompleted: boolean;
  recommendedTierId: string;
}

export interface DbTutorThread {
  id: string;
  title: string;
  skillId: string | null;
  soul: string;
  mode: string;
  createdAt: number;
  updatedAt: number;
  messageCount?: number;
}

export interface DbTutorMessage {
  id: string;
  threadId: string;
  role: 'user' | 'assistant';
  content: string;
  displayContent?: string | null;
  soul?: string | null;
  pinned?: { kind: string; label: string; excerpt: string } | null;
  error?: string | null;
  createdAt: number;
}

export interface DbSavedWhiteboard {
  id: string;
  title: string;
  subtitle?: string | null;
  skillId?: string | null;
  threadId?: string | null;
  specJson: string;
  strokesJson?: string | null;
  createdAt: number;
  updatedAt: number;
}

export interface DbStatsSummary {
  dbPath: string;
  totalAttempts: number;
  totalThreads: number;
  totalWhiteboards: number;
  studyDaysCount: number;
}

function safeParseJson<T>(raw: unknown, fallback: T): T {
  if (typeof raw !== 'string' || !raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export class LuminaDatabase {
  private db: SqliteDatabase;
  readonly dbPath: string;

  constructor(dbPath: string) {
    this.dbPath = dbPath;
    if (dbPath !== ':memory:') {
      mkdirSync(dirname(dbPath), { recursive: true });
    }
    this.db = new DatabaseSync(dbPath);
    this.initSchema();
  }

  private initSchema(): void {
    this.db.exec(`
      PRAGMA journal_mode = WAL;
      PRAGMA synchronous = NORMAL;
      PRAGMA foreign_keys = ON;
    `);

    const row = this.db.prepare('PRAGMA user_version').get();
    const version = Number(row?.user_version ?? 0);

    if (version < 1) {
      this.db.exec('BEGIN');
      try {
        this.db.exec(`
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

        PRAGMA user_version = 1;
        `);
        this.db.exec('COMMIT');
      } catch (err) {
        try {
          this.db.exec('ROLLBACK');
        } catch {
          // ignore rollback error
        }
        throw err;
      }
    }
  }

  /**
   * One-time automatic migration from the earlier flat lumina-state.json file
   * into normalized SQLite tables with zero data loss.
   */
  migrateFromLegacyJson(legacyJsonPath?: string): boolean {
    if (this.getKv('migrated_from_json') === '1') return false;
    const target =
      legacyJsonPath ??
      (this.dbPath === ':memory:' ? '' : join(dirname(this.dbPath), 'lumina-state.json'));
    if (!target || !existsSync(target)) {
      this.setKv('migrated_from_json', '1');
      return false;
    }

    try {
      const raw = readFileSync(target, 'utf8');
      const map = JSON.parse(raw) as Record<string, string>;
      const now = Date.now();

      for (const [k, v] of Object.entries(map)) {
        if (typeof v === 'string') {
          this.setKv(k, v);
        }
      }

      // Import normalized progress
      if (typeof map['lumina-math-progress-v1'] === 'string') {
        const prog = safeParseJson<Partial<DbProgressSnapshot>>(
          map['lumina-math-progress-v1'],
          {}
        );
        if (prog.skills && typeof prog.skills === 'object') {
          this.saveFullProgress({
            version: 1,
            skills: prog.skills,
            mistakes: Array.isArray(prog.mistakes) ? prog.mistakes : [],
            dailyStreak: Number(prog.dailyStreak ?? 0),
            lastActiveDate: prog.lastActiveDate ?? null,
            totalMinutes: Number(prog.totalMinutes ?? 0),
            totalAnswered: Number(prog.totalAnswered ?? 0),
            placementCompleted: Boolean(prog.placementCompleted),
            recommendedTierId: prog.recommendedTierId ?? 'tier-foundations',
          });
        }
      }

      // Import previous single tutor session into a real tutor_thread + saved_whiteboard
      if (typeof map['lumina_tutor_session_v1'] === 'string') {
        const sess = safeParseJson<{
          mode?: string;
          messages?: Array<{
            id: string;
            role: 'user' | 'assistant';
            content: string;
            displayContent?: string;
            soul?: string;
            pinned?: { kind: string; label: string; excerpt: string } | null;
            error?: string;
          }>;
          activeCanvas?: { title?: string; subtitle?: string } | null;
        }>(map['lumina_tutor_session_v1'], {});

        if (Array.isArray(sess.messages) && sess.messages.length > 0) {
          const threadId = `thread-migrated-${now}`;
          const firstUser = sess.messages.find((m) => m.role === 'user');
          const title = (firstUser?.displayContent || firstUser?.content || 'Previous Session')
            .replace(/\s+/g, ' ')
            .trim()
            .slice(0, 60);
          this.upsertTutorThread({
            id: threadId,
            title: title || 'Previous Session',
            skillId: null,
            soul: map['lumina_tutor_soul_v1'] || 'antigravity',
            mode: sess.mode || 'socratic',
            createdAt: now,
            updatedAt: now,
          });
          sess.messages.forEach((m, idx) => {
            this.upsertTutorMessage({
              id: m.id || `msg-mig-${idx}`,
              threadId,
              role: m.role,
              content: m.content,
              displayContent: m.displayContent ?? null,
              soul: m.soul ?? null,
              pinned: m.pinned ?? null,
              error: m.error ?? null,
              createdAt: now + idx,
            });
          });
          if (sess.activeCanvas && typeof sess.activeCanvas === 'object') {
            this.saveWhiteboard({
              id: `wb-migrated-${now}`,
              title: sess.activeCanvas.title || 'Saved Whiteboard',
              subtitle: sess.activeCanvas.subtitle ?? null,
              skillId: null,
              threadId,
              specJson: JSON.stringify(sess.activeCanvas),
              strokesJson: null,
              createdAt: now,
              updatedAt: now,
            });
          }
        }
      }

      this.setKv('migrated_from_json', '1');
      return true;
    } catch {
      // Do NOT set migrated_from_json on failure so a transient error doesn't permanently skip migration
      return false;
    }
  }

  /* ------------------------------ KV Settings ------------------------------ */

  getKv(key: string): string | null {
    const row = this.db.prepare('SELECT value FROM kv_settings WHERE key = ?').get(key);
    return typeof row?.value === 'string' ? row.value : null;
  }

  setKv(key: string, value: string): void {
    this.db
      .prepare(
        `INSERT INTO kv_settings (key, value, updated_at)
         VALUES (?, ?, ?)
         ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`
      )
      .run(key, value, Date.now());
  }

  /* -------------------------- Progress & Mistakes -------------------------- */

  loadProgress(): DbProgressSnapshot | null {
    const metaRaw = this.getKv('progress_meta');
    const skillRows = this.db.prepare('SELECT * FROM skill_progress').all();
    const mistakeRows = this.db
      .prepare('SELECT * FROM mistakes ORDER BY timestamp DESC LIMIT 200')
      .all();

    if (!metaRaw && skillRows.length === 0 && mistakeRows.length === 0) {
      return null;
    }

    const meta = safeParseJson<{
      dailyStreak?: number;
      lastActiveDate?: string | null;
      totalMinutes?: number;
      totalAnswered?: number;
      placementCompleted?: boolean;
      recommendedTierId?: string;
    }>(metaRaw, {});

    const skills: Record<string, DbSkillProgress> = {};
    for (const r of skillRows) {
      const skillId = String(r.skill_id);
      skills[skillId] = {
        skillId,
        smartScore: Number(r.smart_score ?? 0),
        attempts: Number(r.attempts ?? 0),
        correct: Number(r.correct ?? 0),
        streak: Number(r.streak ?? 0),
        bestStreak: Number(r.best_streak ?? 0),
        lastPracticedAt: r.last_practiced_at === null ? null : Number(r.last_practiced_at),
        nextReviewAt: r.next_review_at === null ? null : Number(r.next_review_at),
        srsStage: Number(r.srs_stage ?? 0),
        completedChallenges: safeParseJson<number[]>(r.completed_challenges_json, []),
        ahaNote: String(r.aha_note ?? ''),
      };
    }

    const mistakes: DbMistakeEntry[] = mistakeRows.map((r) => ({
      id: String(r.id),
      skillId: String(r.skill_id),
      prompt: String(r.prompt),
      promptLatex: r.prompt_latex ? String(r.prompt_latex) : undefined,
      userAnswer: String(r.user_answer),
      correctAnswer: String(r.correct_answer),
      walkthroughSteps: safeParseJson<string[]>(r.walkthrough_json, []),
      timestamp: Number(r.timestamp),
      resolved: Number(r.resolved) === 1,
    }));

    return {
      version: 1,
      skills,
      mistakes,
      dailyStreak: Number(meta.dailyStreak ?? 0),
      lastActiveDate: meta.lastActiveDate ?? null,
      totalMinutes: Number(meta.totalMinutes ?? 0),
      totalAnswered: Number(meta.totalAnswered ?? 0),
      placementCompleted: Boolean(meta.placementCompleted),
      recommendedTierId: meta.recommendedTierId ?? 'tier-foundations',
    };
  }

  saveFullProgress(snapshot: DbProgressSnapshot): void {
    const now = Date.now();
    this.db.exec('BEGIN');
    try {
      this.setKv(
        'progress_meta',
        JSON.stringify({
          dailyStreak: snapshot.dailyStreak,
          lastActiveDate: snapshot.lastActiveDate,
          totalMinutes: snapshot.totalMinutes,
          totalAnswered: snapshot.totalAnswered,
          placementCompleted: snapshot.placementCompleted,
          recommendedTierId: snapshot.recommendedTierId,
        })
      );

      // Upsert skills atomically without truncating existing rows unnecessarily
      const upsertSkill = this.db.prepare(`
        INSERT INTO skill_progress (
          skill_id, smart_score, attempts, correct, streak, best_streak,
          last_practiced_at, next_review_at, srs_stage, completed_challenges_json,
          aha_note, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(skill_id) DO UPDATE SET
          smart_score = excluded.smart_score,
          attempts = excluded.attempts,
          correct = excluded.correct,
          streak = excluded.streak,
          best_streak = excluded.best_streak,
          last_practiced_at = excluded.last_practiced_at,
          next_review_at = excluded.next_review_at,
          srs_stage = excluded.srs_stage,
          completed_challenges_json = excluded.completed_challenges_json,
          aha_note = excluded.aha_note,
          updated_at = excluded.updated_at
      `);

      for (const s of Object.values(snapshot.skills ?? {})) {
        if (!s || typeof s.skillId !== 'string') continue;
        upsertSkill.run(
          s.skillId,
          Number(s.smartScore ?? 0),
          Number(s.attempts ?? 0),
          Number(s.correct ?? 0),
          Number(s.streak ?? 0),
          Number(s.bestStreak ?? 0),
          s.lastPracticedAt ?? null,
          s.nextReviewAt ?? null,
          Number(s.srsStage ?? 0),
          JSON.stringify(Array.isArray(s.completedChallenges) ? s.completedChallenges : []),
          String(s.ahaNote ?? ''),
          now
        );
      }

      // Upsert mistakes (preserves older SQLite mistakes beyond in-memory UI slice)
      const upsertMistake = this.db.prepare(`
        INSERT INTO mistakes (
          id, skill_id, prompt, prompt_latex, user_answer, correct_answer,
          walkthrough_json, timestamp, resolved
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(id) DO UPDATE SET
          resolved = excluded.resolved,
          user_answer = excluded.user_answer,
          walkthrough_json = excluded.walkthrough_json
      `);

      for (const m of Array.isArray(snapshot.mistakes) ? snapshot.mistakes : []) {
        if (!m || typeof m.id !== 'string') continue;
        upsertMistake.run(
          m.id,
          String(m.skillId ?? ''),
          String(m.prompt ?? ''),
          m.promptLatex ?? null,
          String(m.userAnswer ?? ''),
          String(m.correctAnswer ?? ''),
          JSON.stringify(Array.isArray(m.walkthroughSteps) ? m.walkthroughSteps : []),
          Number(m.timestamp ?? now),
          m.resolved ? 1 : 0
        );
      }

      this.db.exec('COMMIT');
    } catch (err) {
      try {
        this.db.exec('ROLLBACK');
      } catch {
        // ignore rollback error
      }
      throw err;
    }
  }

  deleteMistake(mistakeId: string): void {
    this.db.prepare('DELETE FROM mistakes WHERE id = ?').run(mistakeId);
  }

  resetAllProgress(): void {
    this.db.exec('BEGIN');
    try {
      this.db.prepare('DELETE FROM skill_progress').run();
      this.db.prepare('DELETE FROM mistakes').run();
      this.db.prepare('DELETE FROM practice_attempts').run();
      this.db.prepare('DELETE FROM study_days').run();
      this.setKv(
        'progress_meta',
        JSON.stringify({
          dailyStreak: 0,
          lastActiveDate: null,
          totalMinutes: 0,
          totalAnswered: 0,
          placementCompleted: false,
          recommendedTierId: 'tier-foundations',
        })
      );
      this.db.exec('COMMIT');
    } catch (err) {
      try {
        this.db.exec('ROLLBACK');
      } catch {
        // ignore rollback error
      }
      throw err;
    }
  }

  recordAttempt(attempt: DbPracticeAttempt, dateKey: string): void {
    this.db.exec('BEGIN');
    try {
      const res = this.db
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
        this.db
          .prepare(
            `INSERT INTO study_days (date_key, minutes, answered, correct)
             VALUES (?, 0, 1, ?)
             ON CONFLICT(date_key) DO UPDATE SET
               answered = answered + 1,
               correct = correct + excluded.correct`
          )
          .run(dateKey, attempt.isCorrect ? 1 : 0);
      }

      this.db.exec('COMMIT');
    } catch (err) {
      try {
        this.db.exec('ROLLBACK');
      } catch {
        // ignore rollback error
      }
      throw err;
    }
  }

  recordStudyMinute(dateKey: string): void {
    this.db
      .prepare(
        `INSERT INTO study_days (date_key, minutes, answered, correct)
         VALUES (?, 1, 0, 0)
         ON CONFLICT(date_key) DO UPDATE SET minutes = minutes + 1`
      )
      .run(dateKey);
  }

  listStudyDays(limit = 90): DbStudyDay[] {
    const rows = this.db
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

  listRecentAttempts(skillId?: string, limit = 50): DbPracticeAttempt[] {
    const rows = skillId
      ? this.db
          .prepare(
            'SELECT * FROM practice_attempts WHERE skill_id = ? ORDER BY created_at DESC LIMIT ?'
          )
          .all(skillId, limit)
      : this.db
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

  /* ----------------------- Multi-Thread Tutor History ---------------------- */

  listTutorThreads(limit = 40): DbTutorThread[] {
    const rows = this.db
      .prepare(
        `SELECT t.*, COUNT(m.id) AS message_count
         FROM tutor_threads t
         LEFT JOIN tutor_messages m ON m.thread_id = t.id
         GROUP BY t.id
         ORDER BY t.updated_at DESC
         LIMIT ?`
      )
      .all(limit);

    return rows.map((r) => ({
      id: String(r.id),
      title: String(r.title),
      skillId: r.skill_id ? String(r.skill_id) : null,
      soul: String(r.soul),
      mode: String(r.mode),
      createdAt: Number(r.created_at),
      updatedAt: Number(r.updated_at),
      messageCount: Number(r.message_count ?? 0),
    }));
  }

  upsertTutorThread(thread: DbTutorThread): void {
    this.db
      .prepare(
        `INSERT INTO tutor_threads (id, title, skill_id, soul, mode, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET
           title = excluded.title,
           skill_id = excluded.skill_id,
           soul = excluded.soul,
           mode = excluded.mode,
           updated_at = excluded.updated_at`
      )
      .run(
        thread.id,
        thread.title,
        thread.skillId,
        thread.soul,
        thread.mode,
        thread.createdAt,
        thread.updatedAt
      );
  }

  deleteTutorThread(threadId: string): void {
    this.db.prepare('DELETE FROM tutor_threads WHERE id = ?').run(threadId);
  }

  getTutorMessages(threadId: string): DbTutorMessage[] {
    const rows = this.db
      .prepare('SELECT * FROM tutor_messages WHERE thread_id = ? ORDER BY created_at ASC')
      .all(threadId);

    return rows.map((r) => ({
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
  }

  upsertTutorMessage(msg: DbTutorMessage): void {
    this.db
      .prepare(
        `INSERT INTO tutor_messages (
          id, thread_id, role, content, display_content, soul, pinned_json, error, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(id) DO UPDATE SET
          content = excluded.content,
          display_content = excluded.display_content,
          soul = excluded.soul,
          pinned_json = excluded.pinned_json,
          error = excluded.error`
      )
      .run(
        msg.id,
        msg.threadId,
        msg.role,
        msg.content,
        msg.displayContent ?? null,
        msg.soul ?? null,
        msg.pinned ? JSON.stringify(msg.pinned) : null,
        msg.error ?? null,
        msg.createdAt
      );
  }

  /* --------------------------- Saved Whiteboards --------------------------- */

  listWhiteboards(limit = 50): DbSavedWhiteboard[] {
    const rows = this.db
      .prepare('SELECT * FROM saved_whiteboards ORDER BY updated_at DESC LIMIT ?')
      .all(limit);

    return rows.map((r) => ({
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
  }

  saveWhiteboard(wb: DbSavedWhiteboard): void {
    this.db
      .prepare(
        `INSERT INTO saved_whiteboards (
          id, title, subtitle, skill_id, thread_id, spec_json, strokes_json, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(id) DO UPDATE SET
          title = excluded.title,
          subtitle = excluded.subtitle,
          spec_json = excluded.spec_json,
          strokes_json = excluded.strokes_json,
          updated_at = excluded.updated_at`
      )
      .run(
        wb.id,
        wb.title,
        wb.subtitle ?? null,
        wb.skillId ?? null,
        wb.threadId ?? null,
        wb.specJson,
        wb.strokesJson ?? null,
        wb.createdAt,
        wb.updatedAt
      );
  }

  deleteWhiteboard(id: string): void {
    this.db.prepare('DELETE FROM saved_whiteboards WHERE id = ?').run(id);
  }

  getStats(): DbStatsSummary {
    const attempts = Number(
      this.db.prepare('SELECT COUNT(*) AS c FROM practice_attempts').get()?.c ?? 0
    );
    const threads = Number(
      this.db.prepare('SELECT COUNT(*) AS c FROM tutor_threads').get()?.c ?? 0
    );
    const whiteboards = Number(
      this.db.prepare('SELECT COUNT(*) AS c FROM saved_whiteboards').get()?.c ?? 0
    );
    const studyDays = Number(
      this.db.prepare('SELECT COUNT(*) AS c FROM study_days').get()?.c ?? 0
    );
    return {
      dbPath: this.dbPath,
      totalAttempts: attempts,
      totalThreads: threads,
      totalWhiteboards: whiteboards,
      studyDaysCount: studyDays,
    };
  }

  close(): void {
    this.db.close();
  }
}
