import type { Clock } from '@/lib/clock';
import type { SqlDatabase } from '@/lib/db';
import type { JournalEntry, JournalService } from '@/modules/journal/api';

export const journalSchema = `
CREATE TABLE IF NOT EXISTS journal_entry (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  lesson_id TEXT,
  prompt TEXT NOT NULL,
  text TEXT NOT NULL,
  created_at TEXT NOT NULL
);
`;

type Row = { id: number; lesson_id: string | null; prompt: string; text: string; created_at: string };

function toEntry(row: Row): JournalEntry {
  return { id: row.id, lessonId: row.lesson_id, prompt: row.prompt, text: row.text, createdAt: row.created_at };
}

export function createJournalService(db: SqlDatabase, clock: Clock): JournalService {
  return {
    async addEntry({ lessonId, prompt, text }) {
      const trimmed = text.trim();
      if (trimmed === '') return null;
      const createdAt = clock.now().toISOString();
      const result = await db.runAsync(
        'INSERT INTO journal_entry (lesson_id, prompt, text, created_at) VALUES (?, ?, ?, ?)',
        [lessonId ?? null, prompt, trimmed, createdAt],
      );
      return { id: result.lastInsertRowId, lessonId: lessonId ?? null, prompt, text: trimmed, createdAt };
    },

    async listEntries() {
      const rows = await db.getAllAsync<Row>('SELECT * FROM journal_entry ORDER BY created_at DESC, id DESC', []);
      return rows.map(toEntry);
    },
  };
}
