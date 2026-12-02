import { createTestClock, createTestDatabase } from '../../../../test/sqlite';
import { createProgressService, progressSchema } from '../../progress/impl';

import { createMeditationService, createTimer, meditationSchema } from './index';

describe('meditation timer', () => {
  it('counts down by wall clock, with pause and resume', () => {
    const timer = createTimer(60);
    expect(timer.snapshot(0)).toMatchObject({ status: 'ready', remainingSeconds: 60 });
    timer.start(1_000);
    expect(timer.snapshot(11_000)).toMatchObject({ status: 'running', elapsedSeconds: 10, remainingSeconds: 50 });
    timer.pause(11_000);
    expect(timer.snapshot(100_000)).toMatchObject({ status: 'paused', remainingSeconds: 50 });
    timer.resume(100_000);
    expect(timer.snapshot(150_000)).toMatchObject({ status: 'finished', elapsedSeconds: 60, remainingSeconds: 0 });
  });

  it('can end early', () => {
    const timer = createTimer(300);
    timer.start(0);
    timer.stop(42_000);
    expect(timer.snapshot(999_000)).toMatchObject({ status: 'finished', elapsedSeconds: 42 });
  });
});

describe('meditation service', () => {
  async function setup() {
    const db = createTestDatabase();
    await db.execAsync(progressSchema + meditationSchema);
    const clock = createTestClock('2026-12-02T07:00:00');
    const progress = createProgressService(db, clock);
    return { progress, meditation: createMeditationService(db, progress) };
  }

  it('records a practice day for a finished session and remembers the choice', async () => {
    const { progress, meditation } = await setup();
    expect(await meditation.getLastChoice()).toEqual({ minutes: 3, sound: 'silence' });
    const counted = await meditation.saveSession({
      startedAt: new Date('2026-12-02T07:00:00'),
      plannedSeconds: 300,
      elapsedSeconds: 300,
      sound: 'rain',
    });
    expect(counted).toBe(true);
    expect(await meditation.getLastChoice()).toEqual({ minutes: 5, sound: 'rain' });
    expect((await progress.getPracticeSummary()).practicedToday).toBe(true);
  });

  it('does not count a session stopped in the first seconds', async () => {
    const { progress, meditation } = await setup();
    const counted = await meditation.saveSession({
      startedAt: new Date(),
      plannedSeconds: 600,
      elapsedSeconds: 5,
      sound: 'silence',
    });
    expect(counted).toBe(false);
    expect((await progress.getPracticeSummary()).totalDays).toBe(0);
  });
});
