import { createTestClock, createTestDatabase } from '../../../../test/sqlite';
import { createProgressService, progressSchema } from '../../progress/impl';

import { createListeningProgress, listeningSchema } from './listening-progress';

async function setup() {
  const db = createTestDatabase();
  await db.execAsync(progressSchema + listeningSchema);
  const clock = createTestClock('2026-12-03T10:00:00Z');
  const progress = createProgressService(db, clock);
  return { clock, progress, listening: createListeningProgress(db, clock, progress) };
}

describe('listening progress', () => {
  it('saves and resumes the position', async () => {
    const { listening } = await setup();
    expect(await listening.getChapterProgress('a')).toBeNull();
    await listening.savePosition('a', 42_000);
    await listening.savePosition('a', 61_500);
    expect(await listening.getChapterProgress('a')).toMatchObject({ chapterId: 'a', positionMs: 61_500, heardAt: null });
  });

  it('marks heard once and records one practice', async () => {
    const { listening, progress } = await setup();
    expect(await listening.markHeard('a', 600)).toBe(true);
    expect(await listening.markHeard('a', 600)).toBe(false);
    const summary = await progress.getPracticeSummary();
    expect(summary.totalDays).toBe(1);
    expect(summary.totalMinutes).toBe(10);
    expect((await listening.getChapterProgress('a'))?.heardAt).toBe('2026-12-03T10:00:00.000Z');
  });

  it('lastInProgress ignores heard chapters', async () => {
    const { listening, clock } = await setup();
    await listening.savePosition('a', 1000);
    await listening.markHeard('a', 60);
    clock.set('2026-12-03T11:00:00Z');
    await listening.savePosition('b', 2000);
    expect((await listening.lastInProgress())?.chapterId).toBe('b');
  });

  it('keeps heardAt when the chapter is played again', async () => {
    const { listening, clock } = await setup();
    await listening.markHeard('a', 60);
    clock.set('2026-12-04T10:00:00Z');
    await listening.savePosition('a', 5000);
    const p = await listening.getChapterProgress('a');
    expect(p?.heardAt).toBe('2026-12-03T10:00:00.000Z');
    expect(p?.positionMs).toBe(5000);
  });

  it('lists all progress', async () => {
    const { listening } = await setup();
    await listening.savePosition('a', 1);
    await listening.savePosition('b', 2);
    expect((await listening.listProgress()).map((p) => p.chapterId).sort()).toEqual(['a', 'b']);
  });
});
