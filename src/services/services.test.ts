import { createTestClock, createTestDatabase } from '../../test/sqlite';

import { createServices } from './index';

describe('composition root', () => {
  it('creates the schema and wires every service', async () => {
    const services = await createServices(createTestDatabase(), createTestClock('2026-12-02T10:00:00'));
    expect(services.content.listAllLessons()).toHaveLength(5);
    expect(await services.progress.getSettings()).toEqual({ onboardingDone: false, theme: 'system' });
    expect(await services.journal.listEntries()).toEqual([]);
    expect(services.meditation.durationOptionsMinutes()).toEqual([1, 3, 5, 10]);
  });

  it('wires listening progress and the history content', async () => {
    const services = await createServices(createTestDatabase(), createTestClock('2026-12-03T10:00:00Z'));
    expect(await services.listening.listProgress()).toEqual([]);
    expect(services.content.listChapters()).toHaveLength(24);
  });
});
