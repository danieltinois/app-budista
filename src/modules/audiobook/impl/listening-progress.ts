import type { Clock } from '@/lib/clock';
import type { SqlDatabase } from '@/lib/db';
import type { ChapterProgress, ListeningProgress } from '@/modules/audiobook/api';
import type { ProgressService } from '@/modules/progress/api';

export const listeningSchema = `
CREATE TABLE IF NOT EXISTS listening_progress (
  chapter_id TEXT PRIMARY KEY NOT NULL,
  position_ms INTEGER NOT NULL,
  heard_at TEXT,
  updated_at TEXT NOT NULL
);
`;

type Row = { chapter_id: string; position_ms: number; heard_at: string | null; updated_at: string };

function toProgress(row: Row): ChapterProgress {
  return { chapterId: row.chapter_id, positionMs: row.position_ms, heardAt: row.heard_at, updatedAt: row.updated_at };
}

export function createListeningProgress(db: SqlDatabase, clock: Clock, progress: ProgressService): ListeningProgress {
  const get = async (chapterId: string) => {
    const row = await db.getFirstAsync<Row>('SELECT * FROM listening_progress WHERE chapter_id = ?', [chapterId]);
    return row ? toProgress(row) : null;
  };

  return {
    getChapterProgress: get,

    async listProgress() {
      const rows = await db.getAllAsync<Row>('SELECT * FROM listening_progress ORDER BY updated_at DESC', []);
      return rows.map(toProgress);
    },

    async savePosition(chapterId, positionMs) {
      await db.runAsync(
        `INSERT INTO listening_progress (chapter_id, position_ms, heard_at, updated_at) VALUES (?, ?, NULL, ?)
         ON CONFLICT(chapter_id) DO UPDATE SET position_ms = excluded.position_ms, updated_at = excluded.updated_at`,
        [chapterId, Math.max(0, Math.round(positionMs)), clock.now().toISOString()],
      );
    },

    async markHeard(chapterId, listenedSeconds) {
      const current = await get(chapterId);
      if (current?.heardAt) return false;
      const now = clock.now().toISOString();
      await db.runAsync(
        `INSERT INTO listening_progress (chapter_id, position_ms, heard_at, updated_at) VALUES (?, 0, ?, ?)
         ON CONFLICT(chapter_id) DO UPDATE SET heard_at = excluded.heard_at, updated_at = excluded.updated_at`,
        [chapterId, now, now],
      );
      await progress.recordPractice('listening', listenedSeconds);
      return true;
    },

    async lastInProgress() {
      const row = await db.getFirstAsync<Row>(
        'SELECT * FROM listening_progress WHERE heard_at IS NULL ORDER BY updated_at DESC LIMIT 1',
        [],
      );
      return row ? toProgress(row) : null;
    },
  };
}
