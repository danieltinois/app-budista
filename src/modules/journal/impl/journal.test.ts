import { createTestClock, createTestDatabase } from '../../../../test/sqlite';

import { createJournalService, journalSchema } from './index';

describe('journal', () => {
  it('saves reflections and lists the newest first, skipping blank text', async () => {
    const db = createTestDatabase();
    await db.execAsync(journalSchema);
    const clock = createTestClock('2026-12-01T10:00:00Z');
    const journal = createJournalService(db, clock);

    expect(await journal.addEntry({ prompt: 'p', text: '   ' })).toBeNull();
    await journal.addEntry({ lessonId: 'l1', prompt: 'Primeira', text: ' algo ' });
    clock.set('2026-12-02T10:00:00Z');
    await journal.addEntry({ prompt: 'Segunda', text: 'outra coisa' });

    const entries = await journal.listEntries();
    expect(entries.map((e) => [e.prompt, e.text, e.lessonId])).toEqual([
      ['Segunda', 'outra coisa', null],
      ['Primeira', 'algo', 'l1'],
    ]);
  });
});
