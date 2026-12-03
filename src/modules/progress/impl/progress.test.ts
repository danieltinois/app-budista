import { createTestClock, createTestDatabase } from '../../../../test/sqlite';

import { createProgressService, progressSchema } from './index';

async function setup(start = '2026-12-02T10:00:00') {
  const db = createTestDatabase();
  await db.execAsync(progressSchema);
  const clock = createTestClock(start);
  return { db, clock, progress: createProgressService(db, clock) };
}

const path = ['a', 'b', 'c'];

describe('progress', () => {
  it('unlocks lessons in sequence', async () => {
    const { progress } = await setup();
    expect(await progress.getLessonStatuses(path)).toEqual({ a: 'available', b: 'locked', c: 'locked' });
    await progress.completeLesson('a', 60);
    expect(await progress.getLessonStatuses(path)).toEqual({ a: 'completed', b: 'available', c: 'locked' });
  });

  it('allows repeating a lesson', async () => {
    const { progress, db } = await setup();
    await progress.completeLesson('a', 60);
    await progress.completeLesson('a', 60);
    const row = await db.getFirstAsync<{ attempts: number }>('SELECT attempts FROM lesson_progress', []);
    expect(row?.attempts).toBe(2);
    expect(await progress.getCompletedLessonIds()).toEqual(['a']);
  });

  it('derives practice days from the log, without a streak to lose', async () => {
    const { progress, clock } = await setup('2026-12-01T09:00:00');
    await progress.completeLesson('a', 60);
    await progress.recordPractice('meditation', 180);
    clock.set('2026-12-02T21:00:00');
    await progress.recordPractice('meditation', 300);
    // A pause of several days keeps everything that was practiced.
    clock.set('2026-12-10T08:00:00');
    const summary = await progress.getPracticeSummary();
    expect(summary).toMatchObject({
      totalDays: 2,
      daysThisWeek: 0,
      totalMinutes: 9,
      practicedToday: false,
      lastPracticeDate: '2026-12-02',
    });
    expect(summary.week).toHaveLength(7);
    expect(summary.week[6]).toEqual({ date: '2026-12-10', practiced: false });
    expect(summary).not.toHaveProperty('streak');
  });

  it('shows the current week', async () => {
    const { progress, clock } = await setup('2026-12-01T09:00:00');
    await progress.recordPractice('lesson', 60);
    clock.set('2026-12-03T09:00:00');
    await progress.recordPractice('lesson', 60);
    const summary = await progress.getPracticeSummary();
    expect(summary.practicedToday).toBe(true);
    expect(summary.daysThisWeek).toBe(2);
    expect(summary.week.filter((d) => d.practiced).map((d) => d.date)).toEqual(['2026-12-01', '2026-12-03']);
  });

  it('stores settings', async () => {
    const { progress } = await setup();
    expect(await progress.getSettings()).toEqual({ onboardingDone: false, theme: 'system' });
    await progress.updateSettings({ onboardingDone: true, theme: 'dark' });
    expect(await progress.getSettings()).toEqual({ onboardingDone: true, theme: 'dark' });
  });
});
