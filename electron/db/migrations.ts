import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import type { DbProgressSnapshot } from '../../shared/ipcTypes';
import { getKv, saveFullProgress, setKv } from './progressRepo';
import { safeParseJson, withTransaction, type SqliteDatabase } from './schema';
import { saveThreadMessages, saveWhiteboard } from './tutorRepo';

/**
 * One-time automatic migration from the earlier flat lumina-state.json file
 * into normalized SQLite tables inside a single atomic transaction so partial
 * migration can never duplicate threads or whiteboards.
 */
export function migrateFromLegacyJson(
  db: SqliteDatabase,
  dbPath: string,
  legacyJsonPath?: string
): boolean {
  if (getKv(db, 'migrated_from_json') === '1') return false;
  const target =
    legacyJsonPath ??
    (dbPath === ':memory:' ? '' : join(dirname(dbPath), 'lumina-state.json'));
  if (!target || !existsSync(target)) {
    setKv(db, 'migrated_from_json', '1');
    return false;
  }

  try {
    const raw = readFileSync(target, 'utf8');
    const map = JSON.parse(raw) as Record<string, string>;
    if (!map || typeof map !== 'object') return false;
    const now = Date.now();

    withTransaction(db, () => {
      for (const [k, v] of Object.entries(map)) {
        if (typeof v === 'string' && k !== 'migrated_from_json') {
          setKv(db, k, v);
        }
      }

      // Import normalized progress
      if (typeof map['lumina-math-progress-v1'] === 'string') {
        const prog = safeParseJson<Partial<DbProgressSnapshot>>(
          map['lumina-math-progress-v1'],
          {}
        );
        if (prog.skills && typeof prog.skills === 'object') {
          saveFullProgress(db, {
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

          saveThreadMessages(
            db,
            {
              id: threadId,
              title: title || 'Previous Session',
              skillId: null,
              soul: map['lumina_tutor_soul_v1'] || 'antigravity',
              mode: sess.mode || 'socratic',
              createdAt: now,
              updatedAt: now,
            },
            sess.messages.map((m, idx) => ({
              id: m.id || `msg-mig-${idx}`,
              threadId,
              role: m.role,
              content: m.content,
              displayContent: m.displayContent ?? null,
              soul: m.soul ?? null,
              pinned: m.pinned ?? null,
              error: m.error ?? null,
              createdAt: now + idx,
            }))
          );

          if (sess.activeCanvas && typeof sess.activeCanvas === 'object') {
            saveWhiteboard(db, {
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

      setKv(db, 'migrated_from_json', '1');
    });

    return true;
  } catch {
    // Transaction rolled back automatically; do not set migrated_from_json on failure
    return false;
  }
}
