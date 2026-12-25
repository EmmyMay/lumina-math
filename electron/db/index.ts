import type {
  DbFullBackup,
  DbMistakeEntry,
  DbPracticeAttempt,
  DbProgressSnapshot,
  DbSavedWhiteboard,
  DbSkillProgress,
  DbStatsSummary,
  DbStudyDay,
  DbTutorMessage,
  DbTutorThread,
} from '../../shared/ipcTypes';
import {
  createRollingBackup,
  exportFullBackup,
  getStats,
  importFullBackup,
  listRecentAttempts,
  listStudyDays,
  recordAttempt,
  recordStudyMinute,
} from './analyticsRepo';
import { migrateFromLegacyJson } from './migrations';
import {
  deleteMistake,
  getKv,
  loadProgress,
  resetAllProgress,
  saveFullProgress,
  setKv,
} from './progressRepo';
import { initSchema, openSqliteDatabase, type SqliteDatabase } from './schema';
import {
  deleteTutorThread,
  deleteWhiteboard,
  getTutorMessages,
  listTutorThreads,
  listWhiteboards,
  saveThreadMessages,
  saveWhiteboard,
  upsertTutorMessage,
  upsertTutorThread,
} from './tutorRepo';

export type {
  DbFullBackup,
  DbMistakeEntry,
  DbPracticeAttempt,
  DbProgressSnapshot,
  DbSavedWhiteboard,
  DbSkillProgress,
  DbStatsSummary,
  DbStudyDay,
  DbTutorMessage,
  DbTutorThread,
};

export { RESERVED_INTERNAL_KV_KEYS } from './schema';

export class LuminaDatabase {
  private db: SqliteDatabase;
  readonly dbPath: string;
  private closed = false;

  constructor(dbPath: string) {
    this.dbPath = dbPath;
    this.db = openSqliteDatabase(dbPath);
    initSchema(this.db);
  }

  migrateFromLegacyJson(legacyJsonPath?: string): boolean {
    return migrateFromLegacyJson(this.db, this.dbPath, legacyJsonPath);
  }

  /* ------------------------------ KV Settings ------------------------------ */

  getKv(key: string): string | null {
    return getKv(this.db, key);
  }

  setKv(key: string, value: string): void {
    setKv(this.db, key, value);
  }

  /* -------------------------- Progress & Mistakes -------------------------- */

  loadProgress(): DbProgressSnapshot | null {
    return loadProgress(this.db);
  }

  saveFullProgress(snapshot: DbProgressSnapshot, replaceAll = false): void {
    saveFullProgress(this.db, snapshot, replaceAll);
  }

  deleteMistake(mistakeId: string): void {
    deleteMistake(this.db, mistakeId);
  }

  resetAllProgress(): void {
    resetAllProgress(this.db);
  }

  /* ------------------------------- Analytics ------------------------------- */

  recordAttempt(attempt: DbPracticeAttempt, dateKey: string): void {
    recordAttempt(this.db, attempt, dateKey);
  }

  recordStudyMinute(dateKey: string): void {
    recordStudyMinute(this.db, dateKey);
  }

  listStudyDays(limit = 90): DbStudyDay[] {
    return listStudyDays(this.db, limit);
  }

  listRecentAttempts(skillId?: string, limit = 50): DbPracticeAttempt[] {
    return listRecentAttempts(this.db, skillId, limit);
  }

  /* ----------------------- Multi-Thread Tutor History ---------------------- */

  listTutorThreads(limit = 40): DbTutorThread[] {
    return listTutorThreads(this.db, limit);
  }

  upsertTutorThread(thread: DbTutorThread): void {
    upsertTutorThread(this.db, thread);
  }

  deleteTutorThread(threadId: string): void {
    deleteTutorThread(this.db, threadId);
  }

  getTutorMessages(threadId: string): DbTutorMessage[] {
    return getTutorMessages(this.db, threadId);
  }

  upsertTutorMessage(msg: DbTutorMessage): void {
    upsertTutorMessage(this.db, msg);
  }

  saveThreadMessages(thread: DbTutorThread, messages: DbTutorMessage[]): void {
    saveThreadMessages(this.db, thread, messages);
  }

  /* --------------------------- Saved Whiteboards --------------------------- */

  listWhiteboards(limit = 50): DbSavedWhiteboard[] {
    return listWhiteboards(this.db, limit);
  }

  saveWhiteboard(wb: DbSavedWhiteboard): void {
    saveWhiteboard(this.db, wb);
  }

  deleteWhiteboard(id: string): void {
    deleteWhiteboard(this.db, id);
  }

  /* --------------------------- Backup & Statistics ------------------------- */

  exportFullBackup(): DbFullBackup {
    return exportFullBackup(this.db);
  }

  importFullBackup(backup: DbFullBackup): void {
    importFullBackup(this.db, backup);
  }

  createRollingBackup(backupDir: string, maxBackups = 5): string | null {
    return createRollingBackup(this.db, this.dbPath, backupDir, maxBackups);
  }

  getStats(): DbStatsSummary {
    return getStats(this.db, this.dbPath);
  }

  close(): void {
    if (this.closed) return;
    this.closed = true;
    try {
      if (this.dbPath !== ':memory:') {
        this.db.exec('PRAGMA wal_checkpoint(TRUNCATE);');
      }
    } catch {
      // ignore checkpoint errors on shutdown
    }
    this.db.close();
  }
}
