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

  it('persists multi-thread tutor conversations with cascade delete and saved whiteboards', () => {
    const db = new LuminaDatabase(':memory:');
    const now = Date.now();

    db.upsertTutorThread({
      id: 't-1',
      title: 'Rounding intuition',
      skillId: 'tf-place-rounding',
      soul: 'claude',
      mode: 'explain',
      createdAt: now,
      updatedAt: now,
    });

    db.upsertTutorMessage({
      id: 'msg-1',
      threadId: 't-1',
      role: 'user',
      content: 'Why does 67 round to 70?',
      displayContent: 'Why does 67 round to 70?',
      createdAt: now,
    });
    db.upsertTutorMessage({
      id: 'msg-2',
      threadId: 't-1',
      role: 'assistant',
      content: 'Because 67 is only 3 away from 70.',
      soul: 'claude',
      createdAt: now + 10,
    });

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
});
