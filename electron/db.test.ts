import { existsSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { LuminaDatabase } from './db';

describe('LuminaDatabase (SQLite durability layer)', () => {
  it('stores and reloads normalized skill progress, mistakes, and practice attempts', () => {
    const db = new LuminaDatabase(':memory:');
    const now = Date.now();

    db.saveFullProgress({
      version: 1,
      skills: {
        'tf-place-rounding': {
          skillId: 'tf-place-rounding',
          smartScore: 84,
          attempts: 10,
          correct: 9,
          streak: 5,
          bestStreak: 6,
          lastPracticedAt: now,
          nextReviewAt: now + 86_400_000,
          srsStage: 2,
          completedChallenges: [0, 1],
          ahaNote: '5 or higher rounds up.',
        },
      },
      mistakes: [
        {
          id: 'm-1',
          skillId: 'tf-place-rounding',
          prompt: 'Round 67 to nearest ten',
          userAnswer: '60',
          correctAnswer: '70',
          walkthroughSteps: ['67 is past midpoint 65'],
          timestamp: now,
          resolved: false,
        },
      ],
      dailyStreak: 4,
      lastActiveDate: '2026-12-05',
      totalMinutes: 32,
      totalAnswered: 10,
      placementCompleted: true,
      recommendedTierId: 'tier-0',
    });

    db.recordAttempt(
      {
        id: 'att-1',
        skillId: 'tf-place-rounding',
        tier: 1,
        kind: 'numeric',
        prompt: 'Round 67 to nearest ten',
        userAnswer: '70',
        correctAnswer: '70',
        isCorrect: true,
        createdAt: now,
      },
      '2026-12-05'
    );
    db.recordStudyMinute('2026-12-05');

    const loaded = db.loadProgress();
    expect(loaded).not.toBeNull();
    expect(loaded?.dailyStreak).toBe(4);
    expect(loaded?.skills['tf-place-rounding'].smartScore).toBe(84);
    expect(loaded?.skills['tf-place-rounding'].ahaNote).toBe('5 or higher rounds up.');
    expect(loaded?.mistakes).toHaveLength(1);

    const attempts = db.listRecentAttempts('tf-place-rounding');
    expect(attempts).toHaveLength(1);
    expect(attempts[0].isCorrect).toBe(true);

    const stats = db.getStats();
    expect(stats.totalAttempts).toBe(1);
    expect(stats.studyDaysCount).toBe(1);
    db.close();
  });

  it('persists multi-thread tutor conversations with cascade delete, batched saveThreadMessages, and whiteboards', () => {
    const db = new LuminaDatabase(':memory:');
    const now = Date.now();

    db.saveThreadMessages(
      {
        id: 't-1',
        title: 'Rounding intuition',
        skillId: 'tf-place-rounding',
        soul: 'claude',
        mode: 'explain',
        createdAt: now,
        updatedAt: now,
      },
      [
        {
          id: 'msg-1',
          threadId: 't-1',
          role: 'user',
          content: 'Why does 67 round to 70?',
          displayContent: 'Why does 67 round to 70?',
          createdAt: now,
        },
        {
          id: 'msg-2',
          threadId: 't-1',
          role: 'assistant',
          content: 'Because 67 is only 3 away from 70.',
          soul: 'claude',
          createdAt: now + 10,
        },
      ]
    );

    db.saveWhiteboard({
      id: 'wb-1',
      title: 'Rounding 67',
      subtitle: 'Nearest ten',
      skillId: 'tf-place-rounding',
      threadId: 't-1',
      specJson: JSON.stringify({ title: 'Rounding 67', steps: [] }),
      createdAt: now,
      updatedAt: now,
    });

    const threads = db.listTutorThreads();
    expect(threads).toHaveLength(1);
    expect(threads[0].messageCount).toBe(2);

    expect(db.getTutorMessages('t-1')).toHaveLength(2);
    expect(db.listWhiteboards()).toHaveLength(1);

    // Deleting a thread cascades to its messages cleanly
    db.deleteTutorThread('t-1');
    expect(db.listTutorThreads()).toHaveLength(0);
    expect(db.getTutorMessages('t-1')).toHaveLength(0);
    db.close();
  });

  it('preserves historical mistakes on normal upsert, removes stale rows on replaceAll, deduplicates attempts, and clears on reset', () => {
    const db = new LuminaDatabase(':memory:');
    const now = Date.now();

    db.saveFullProgress({
      version: 1,
      skills: {
        'stale-skill': {
          skillId: 'stale-skill',
          smartScore: 50,
          attempts: 3,
          correct: 2,
          streak: 1,
          bestStreak: 2,
          lastPracticedAt: now - 2000,
          nextReviewAt: null,
          srsStage: 0,
          completedChallenges: [],
          ahaNote: '',
        },
      },
      mistakes: [
        {
          id: 'm-older',
          skillId: 't0-negatives',
          prompt: '-3 + 5',
          userAnswer: '-2',
          correctAnswer: '2',
          walkthroughSteps: ['Move 5 right'],
          timestamp: now - 1000,
          resolved: false,
        },
      ],
      dailyStreak: 2,
      lastActiveDate: '2026-12-05',
      totalMinutes: 15,
      totalAnswered: 5,
      placementCompleted: false,
      recommendedTierId: 'tier-foundations',
    });

    // Upserting a newer snapshot with only m-newer preserves m-older until explicitly deleted
    db.saveFullProgress({
      version: 1,
      skills: {},
      mistakes: [
        {
          id: 'm-newer',
          skillId: 't0-negatives',
          prompt: '-4 + 1',
          userAnswer: '-5',
          correctAnswer: '-3',
          walkthroughSteps: ['Move 1 right'],
          timestamp: now,
          resolved: false,
        },
      ],
      dailyStreak: 2,
      lastActiveDate: '2026-12-05',
      totalMinutes: 16,
      totalAnswered: 6,
      placementCompleted: false,
      recommendedTierId: 'tier-foundations',
    });

    expect(db.loadProgress()?.mistakes.map((m) => m.id).sort()).toEqual(['m-newer', 'm-older']);
    expect(Object.keys(db.loadProgress()?.skills ?? {})).toEqual(['stale-skill']);

    // replaceAll=true deletes stale skills & mistakes so backup imports never resurrect deleted rows
    db.saveFullProgress(
      {
        version: 1,
        skills: {
          'fresh-skill': {
            skillId: 'fresh-skill',
            smartScore: 95,
            attempts: 8,
            correct: 8,
            streak: 8,
            bestStreak: 8,
            lastPracticedAt: now,
            nextReviewAt: null,
            srsStage: 3,
            completedChallenges: [0],
            ahaNote: 'Clean import',
          },
        },
        mistakes: [
          {
            id: 'm-imported',
            skillId: 'fresh-skill',
            prompt: '2 + 2',
            userAnswer: '5',
            correctAnswer: '4',
            walkthroughSteps: ['Count by twos'],
            timestamp: now,
            resolved: true,
          },
        ],
        dailyStreak: 1,
        lastActiveDate: '2026-12-06',
        totalMinutes: 5,
        totalAnswered: 8,
        placementCompleted: true,
        recommendedTierId: 'tier-1',
      },
      true
    );

    const replaced = db.loadProgress();
    expect(Object.keys(replaced?.skills ?? {})).toEqual(['fresh-skill']);
    expect(replaced?.mistakes.map((m) => m.id)).toEqual(['m-imported']);

    // Explicit mistake delete removes only the targeted entry
    db.deleteMistake('m-imported');
    expect(db.loadProgress()?.mistakes).toEqual([]);

    // Duplicate recordAttempt with same id must not double-count study_days or attempts
    const att = {
      id: 'att-dup',
      skillId: 't0-negatives',
      tier: 1,
      kind: 'number',
      prompt: '-3 + 5',
      userAnswer: '2',
      correctAnswer: '2',
      isCorrect: true,
      createdAt: now,
    };
    db.recordAttempt(att, '2026-12-05');
    db.recordAttempt(att, '2026-12-05');
    db.recordStudyMinute('2026-12-05');
    expect(db.getStats().totalAttempts).toBe(1);
    expect(db.getStats().studyDaysCount).toBe(1);
    expect(db.listStudyDays(30)).toEqual([
      { dateKey: '2026-12-05', minutes: 1, answered: 1, correct: 1 },
    ]);

    // resetAllProgress wipes progress, mistakes, attempts, and study_days cleanly
    db.resetAllProgress();
    const afterReset = db.loadProgress();
    expect(afterReset?.skills).toEqual({});
    expect(afterReset?.mistakes).toEqual([]);
    expect(afterReset?.totalAnswered).toBe(0);
    expect(db.getStats().totalAttempts).toBe(0);
    expect(db.getStats().studyDaysCount).toBe(0);
    db.close();
  });

  it('exports and imports a complete backup across all tables atomically', () => {
    const src = new LuminaDatabase(':memory:');
    const now = Date.now();

    src.setKv('lumina-workspace-prefs-v1', JSON.stringify({ sidebarOpen: false, tutorOpen: true }));
    src.saveFullProgress({
      version: 1,
      skills: {
        't3-pythagoras': {
          skillId: 't3-pythagoras',
          smartScore: 92,
          attempts: 12,
          correct: 11,
          streak: 6,
          bestStreak: 6,
          lastPracticedAt: now,
          nextReviewAt: now + 86_400_000,
          srsStage: 3,
          completedChallenges: [0, 1, 2],
          ahaNote: 'a^2 + b^2 = c^2',
        },
      },
      mistakes: [
        {
          id: 'm-pyth',
          skillId: 't3-pythagoras',
          prompt: 'Find hypotenuse for legs 3 and 4',
          userAnswer: '7',
          correctAnswer: '5',
          walkthroughSteps: ['sqrt(9+16) = 5'],
          timestamp: now,
          resolved: false,
        },
      ],
      dailyStreak: 5,
      lastActiveDate: '2026-12-07',
      totalMinutes: 45,
      totalAnswered: 12,
      placementCompleted: true,
      recommendedTierId: 'tier-3',
    });
    src.recordAttempt(
      {
        id: 'att-pyth-1',
        skillId: 't3-pythagoras',
        tier: 2,
        kind: 'number',
        prompt: 'Legs 6 and 8',
        userAnswer: '10',
        correctAnswer: '10',
        isCorrect: true,
        createdAt: now,
      },
      '2026-12-07'
    );
    src.recordStudyMinute('2026-12-07');
    src.saveThreadMessages(
      {
        id: 'thread-pyth',
        title: 'Right triangle geometry',
        skillId: 't3-pythagoras',
        soul: 'antigravity',
        mode: 'socratic',
        createdAt: now,
        updatedAt: now,
      },
      [
        {
          id: 'm-u1',
          threadId: 'thread-pyth',
          role: 'user',
          content: 'Why does square area work?',
          createdAt: now,
        },
      ]
    );
    src.saveWhiteboard({
      id: 'wb-pyth',
      title: '3-4-5 Triangle',
      skillId: 't3-pythagoras',
      threadId: 'thread-pyth',
      specJson: '{"title":"3-4-5"}',
      createdAt: now,
      updatedAt: now,
    });

    const backup = src.exportFullBackup();
    expect(backup.format).toBe('lumina-full-backup-v1');
    expect(backup.attempts).toHaveLength(1);
    expect(backup.studyDays).toHaveLength(1);
    expect(backup.threads).toHaveLength(1);
    expect(backup.messages).toHaveLength(1);
    expect(backup.whiteboards).toHaveLength(1);
    expect(backup.kvSettings['lumina-workspace-prefs-v1']).toContain('sidebarOpen');

    // Import into a destination DB that already has stale data and verify clean replacement
    const dst = new LuminaDatabase(':memory:');
    dst.saveFullProgress({
      version: 1,
      skills: {
        'old-skill': {
          skillId: 'old-skill',
          smartScore: 10,
          attempts: 1,
          correct: 0,
          streak: 0,
          bestStreak: 0,
          lastPracticedAt: now,
          nextReviewAt: null,
          srsStage: 0,
          completedChallenges: [],
          ahaNote: '',
        },
      },
      mistakes: [],
      dailyStreak: 0,
      lastActiveDate: null,
      totalMinutes: 0,
      totalAnswered: 1,
      placementCompleted: false,
      recommendedTierId: 'tier-foundations',
    });

    dst.importFullBackup(backup);

    const restored = dst.loadProgress();
    expect(Object.keys(restored?.skills ?? {})).toEqual(['t3-pythagoras']);
    expect(restored?.mistakes.map((m) => m.id)).toEqual(['m-pyth']);
    expect(dst.listRecentAttempts()).toHaveLength(1);
    expect(dst.listStudyDays()).toHaveLength(1);
    expect(dst.listTutorThreads()).toHaveLength(1);
    expect(dst.getTutorMessages('thread-pyth')).toHaveLength(1);
    expect(dst.listWhiteboards()).toHaveLength(1);
    expect(dst.getKv('lumina-workspace-prefs-v1')).toContain('sidebarOpen');

    src.close();
    dst.close();
  });

  it('creates rolling backups via VACUUM INTO and prunes old snapshots safely', () => {
    const tmpDir = mkdtempSync(join(tmpdir(), 'lumina-db-test-'));
    try {
      const dbPath = join(tmpDir, 'lumina.db');
      const backupDir = join(tmpDir, 'backups');
      const db = new LuminaDatabase(dbPath);
      db.setKv('theme_source', 'dark');

      // Seed 5 older backup files to test rolling retention (maxBackups = 5)
      const oldNames = [
        'lumina-backup-2026-01-01.db',
        'lumina-backup-2026-01-02.db',
        'lumina-backup-2026-01-03.db',
        'lumina-backup-2026-01-04.db',
        'lumina-backup-2026-01-05.db',
      ];
      db.createRollingBackup(backupDir, 5);
      // Verify today's snapshot was created and is readable
      const filesAfterFirst = readdirSync(backupDir).filter((f) => f.endsWith('.db'));
      expect(filesAfterFirst).toHaveLength(1);

      // Remove today's snapshot, seed 5 older ones, and run again to verify pruning keeps 5 total
      rmSync(join(backupDir, filesAfterFirst[0]));
      for (const name of oldNames) {
        writeFileSync(join(backupDir, name), 'dummy');
      }
      const created = db.createRollingBackup(backupDir, 5);
      expect(created).not.toBeNull();
      expect(existsSync(created!)).toBe(true);

      const remaining = readdirSync(backupDir)
        .filter((f) => f.endsWith('.db'))
        .sort();
      expect(remaining).toHaveLength(5);
      expect(remaining).not.toContain('lumina-backup-2026-01-01.db');

      // Verify the generated VACUUM INTO backup is a valid SQLite database containing our data
      const backupDb = new LuminaDatabase(created!);
      expect(backupDb.getKv('theme_source')).toBe('dark');
      backupDb.close();
      db.close();
    } finally {
      rmSync(tmpDir, { recursive: true, force: true });
    }
  });
});
