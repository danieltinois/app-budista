import type { SqlDatabase } from '@/lib/db';
import type { BackgroundSound, MeditationService, SoundOption } from '@/modules/meditation/api';
import type { ProgressService } from '@/modules/progress/api';

import { createTimer } from './timer';

export { createTimer } from './timer';

export const meditationSchema = `
CREATE TABLE IF NOT EXISTS meditation_session (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  started_at TEXT NOT NULL,
  planned_seconds INTEGER NOT NULL,
  elapsed_seconds INTEGER NOT NULL,
  sound TEXT NOT NULL
);
`;

const durations = [1, 3, 5, 10];

const sounds: SoundOption[] = [
  { id: 'silence', label: 'Silêncio' },
  { id: 'rain', label: 'Chuva' },
  { id: 'fire', label: 'Fogueira' },
];

const minimumCountedSeconds = 30;

export function createMeditationService(db: SqlDatabase, progress: ProgressService): MeditationService {
  return {
    durationOptionsMinutes: () => durations,
    soundOptions: () => sounds,
    createTimer,

    async saveSession({ startedAt, plannedSeconds, elapsedSeconds, sound }) {
      const elapsed = Math.max(0, Math.min(plannedSeconds, Math.round(elapsedSeconds)));
      await db.runAsync(
        'INSERT INTO meditation_session (started_at, planned_seconds, elapsed_seconds, sound) VALUES (?, ?, ?, ?)',
        [startedAt.toISOString(), plannedSeconds, elapsed, sound],
      );
      const counted = elapsed >= minimumCountedSeconds || elapsed >= plannedSeconds;
      if (counted) await progress.recordPractice('meditation', elapsed);
      return counted;
    },

    async getLastChoice() {
      const row = await db.getFirstAsync<{ planned_seconds: number; sound: string }>(
        'SELECT planned_seconds, sound FROM meditation_session ORDER BY id DESC LIMIT 1',
        [],
      );
      const minutes = row ? Math.round(row.planned_seconds / 60) : 3;
      const sound = sounds.find((s) => s.id === row?.sound)?.id ?? ('silence' as BackgroundSound);
      return { minutes: durations.includes(minutes) ? minutes : 3, sound };
    },
  };
}
