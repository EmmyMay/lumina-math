import type {
  DbMistakeEntry,
  DbProgressSnapshot,
  DbSkillProgress,
} from '../../shared/ipcTypes';
import { safeParseJson, withTransaction, type SqliteDatabase } from './schema';

export function getKv(db: SqliteDatabase, key: string): string | null {
  const row = db.prepare('SELECT value FROM kv_settings WHERE key = ?').get(key);
  return typeof row?.value === 'string' ? row.value : null;
}

export function setKv(db: SqliteDatabase, key: string, value: string): void {
  db.prepare(
    `INSERT INTO kv_settings (key, value, updated_at)
     VALUES (?, ?, ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`
  ).run(key, value, Date.now());
}

export function listAllKv(db: SqliteDatabase): Record<string, string> {
  const rows = db.prepare('SELECT key, value FROM kv_settings').all();
  const out: Record<string, string> = {};
  for (const r of rows) {
    if (typeof r.key === 'string' && typeof r.value === 'string') {
      out[r.key] = r.value;
    }
  }
  return out;
}

export function loadProgress(db: SqliteDatabase): DbProgressSnapshot | null {
  const metaRaw = getKv(db, 'progress_meta');
  const skillRows = db.prepare('SELECT * FROM skill_progress').all();
  const mistakeRows = db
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

export function saveFullProgress(
  db: SqliteDatabase,
  snapshot: DbProgressSnapshot,
  replaceAll = false
): void {
  const now = Date.now();
  withTransaction(db, () => {
    setKv(
      db,
      'progress_meta',
      JSON.stringify({
        dailyStreak: Number(snapshot.dailyStreak ?? 0),
        lastActiveDate: snapshot.lastActiveDate ?? null,
        totalMinutes: Number(snapshot.totalMinutes ?? 0),
        totalAnswered: Number(snapshot.totalAnswered ?? 0),
        placementCompleted: Boolean(snapshot.placementCompleted),
        recommendedTierId: snapshot.recommendedTierId ?? 'tier-foundations',
      })
    );

    if (replaceAll) {
      db.prepare('DELETE FROM skill_progress').run();
      db.prepare('DELETE FROM mistakes').run();
    }

    const upsertSkill = db.prepare(`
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

    const upsertMistake = db.prepare(`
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
  });
}

export function deleteMistake(db: SqliteDatabase, mistakeId: string): void {
  db.prepare('DELETE FROM mistakes WHERE id = ?').run(mistakeId);
}

export function resetAllProgress(db: SqliteDatabase): void {
  withTransaction(db, () => {
    db.prepare('DELETE FROM skill_progress').run();
    db.prepare('DELETE FROM mistakes').run();
    db.prepare('DELETE FROM practice_attempts').run();
    db.prepare('DELETE FROM study_days').run();
    setKv(
      db,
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
  });
}
