import type {
  DbSavedWhiteboard,
  DbTutorMessage,
  DbTutorThread,
} from '../../shared/ipcTypes';
import { safeParseJson, withTransaction, type SqliteDatabase } from './schema';

export function listTutorThreads(db: SqliteDatabase, limit = 40): DbTutorThread[] {
  const rows = db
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

export function upsertTutorThread(db: SqliteDatabase, thread: DbTutorThread): void {
  db.prepare(
    `INSERT INTO tutor_threads (id, title, skill_id, soul, mode, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET
       title = excluded.title,
       skill_id = excluded.skill_id,
       soul = excluded.soul,
       mode = excluded.mode,
       updated_at = excluded.updated_at`
  ).run(
    thread.id,
    thread.title,
    thread.skillId,
    thread.soul,
    thread.mode,
    thread.createdAt,
    thread.updatedAt
  );
}

export function deleteTutorThread(db: SqliteDatabase, threadId: string): void {
  db.prepare('DELETE FROM tutor_threads WHERE id = ?').run(threadId);
}

export function getTutorMessages(db: SqliteDatabase, threadId: string): DbTutorMessage[] {
  const rows = db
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

export function upsertTutorMessage(db: SqliteDatabase, msg: DbTutorMessage): void {
  db.prepare(
    `INSERT INTO tutor_messages (
      id, thread_id, role, content, display_content, soul, pinned_json, error, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      content = excluded.content,
      display_content = excluded.display_content,
      soul = excluded.soul,
      pinned_json = excluded.pinned_json,
      error = excluded.error`
  ).run(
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

/**
 * Atomically upserts a tutor thread and all of its messages in a single transaction,
 * eliminating N+1 IPC & SQLite writes.
 */
export function saveThreadMessages(
  db: SqliteDatabase,
  thread: DbTutorThread,
  messages: DbTutorMessage[]
): void {
  withTransaction(db, () => {
    upsertTutorThread(db, thread);
    const stmt = db.prepare(
      `INSERT INTO tutor_messages (
        id, thread_id, role, content, display_content, soul, pinned_json, error, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        content = excluded.content,
        display_content = excluded.display_content,
        soul = excluded.soul,
        pinned_json = excluded.pinned_json,
        error = excluded.error`
    );

    for (const msg of messages) {
      if (!msg || typeof msg.id !== 'string') continue;
      stmt.run(
        msg.id,
        msg.threadId || thread.id,
        msg.role === 'user' ? 'user' : 'assistant',
        String(msg.content ?? ''),
        msg.displayContent ?? null,
        msg.soul ?? null,
        msg.pinned ? JSON.stringify(msg.pinned) : null,
        msg.error ?? null,
        Number(msg.createdAt ?? thread.updatedAt)
      );
    }
  });
}

export function listWhiteboards(db: SqliteDatabase, limit = 50): DbSavedWhiteboard[] {
  const rows = db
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

export function saveWhiteboard(db: SqliteDatabase, wb: DbSavedWhiteboard): void {
  db.prepare(
    `INSERT INTO saved_whiteboards (
      id, title, subtitle, skill_id, thread_id, spec_json, strokes_json, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      title = excluded.title,
      subtitle = excluded.subtitle,
      spec_json = excluded.spec_json,
      strokes_json = excluded.strokes_json,
      updated_at = excluded.updated_at`
  ).run(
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

export function deleteWhiteboard(db: SqliteDatabase, id: string): void {
  db.prepare('DELETE FROM saved_whiteboards WHERE id = ?').run(id);
}
