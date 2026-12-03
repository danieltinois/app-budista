import { addLocalDays, type Clock, toLocalDateKey } from '@/lib/clock';
import type { SqlDatabase } from '@/lib/db';
import type {
  LessonStatus,
  PracticeOrigin,
  PracticeSummary,
  ProgressService,
  Settings,
  ThemePreference,
} from '@/modules/progress/api';

export const progressSchema = `
CREATE TABLE IF NOT EXISTS lesson_progress (
  lesson_id TEXT PRIMARY KEY NOT NULL,
  status TEXT NOT NULL,
  completed_at TEXT NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 1
);
CREATE TABLE IF NOT EXISTS practice_day (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  date TEXT NOT NULL,
  seconds INTEGER NOT NULL,
  origin TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS practice_day_date ON practice_day (date);
CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY NOT NULL,
  value TEXT NOT NULL
);
`;

const defaultSettings: Settings = { onboardingDone: false, theme: 'system' };

const themes: ThemePreference[] = ['system', 'light', 'dark'];

export function createProgressService(db: SqlDatabase, clock: Clock): ProgressService {
  async function getCompletedLessonIds(): Promise<string[]> {
    const rows = await db.getAllAsync<{ lesson_id: string }>(
      "SELECT lesson_id FROM lesson_progress WHERE status = 'completed'",
      [],
    );
    return rows.map((r) => r.lesson_id);
  }

  async function recordPractice(origin: PracticeOrigin, seconds: number): Promise<void> {
    const now = clock.now();
    await db.runAsync('INSERT INTO practice_day (date, seconds, origin, created_at) VALUES (?, ?, ?, ?)', [
      toLocalDateKey(now),
      Math.max(0, Math.round(seconds)),
      origin,
      now.toISOString(),
    ]);
  }

  async function getSettings(): Promise<Settings> {
    const rows = await db.getAllAsync<{ key: string; value: string }>('SELECT key, value FROM settings', []);
    const settings = { ...defaultSettings };
    for (const row of rows) {
      if (row.key === 'onboardingDone') settings.onboardingDone = row.value === 'true';
      if (row.key === 'theme' && themes.includes(row.value as ThemePreference)) {
        settings.theme = row.value as ThemePreference;
      }
    }
    return settings;
  }

  return {
    getCompletedLessonIds,
    recordPractice,
    getSettings,

    async getLessonStatuses(orderedLessonIds) {
      const completed = new Set(await getCompletedLessonIds());
      const statuses: Record<string, LessonStatus> = {};
      let previousDone = true;
      for (const id of orderedLessonIds) {
        if (completed.has(id)) statuses[id] = 'completed';
        else statuses[id] = previousDone ? 'available' : 'locked';
        previousDone = completed.has(id);
      }
      return statuses;
    },

    async completeLesson(lessonId, practiceSeconds) {
      await db.runAsync(
        `INSERT INTO lesson_progress (lesson_id, status, completed_at, attempts)
         VALUES (?, 'completed', ?, 1)
         ON CONFLICT(lesson_id) DO UPDATE SET status = 'completed', completed_at = excluded.completed_at,
           attempts = lesson_progress.attempts + 1`,
        [lessonId, clock.now().toISOString()],
      );
      await recordPractice('lesson', practiceSeconds);
    },

    async getPracticeSummary(): Promise<PracticeSummary> {
      const rows = await db.getAllAsync<{ date: string; seconds: number }>(
        'SELECT date, SUM(seconds) AS seconds FROM practice_day GROUP BY date ORDER BY date',
        [],
      );
      const days = new Set(rows.map((r) => r.date));
      const today = clock.now();
      const week = Array.from({ length: 7 }, (_, i) => {
        const date = toLocalDateKey(addLocalDays(today, i - 6));
        return { date, practiced: days.has(date) };
      });
      const totalSeconds = rows.reduce((sum, r) => sum + r.seconds, 0);
      return {
        totalDays: days.size,
        daysThisWeek: week.filter((d) => d.practiced).length,
        totalMinutes: Math.floor(totalSeconds / 60),
        practicedToday: days.has(toLocalDateKey(today)),
        lastPracticeDate: rows.length > 0 ? rows[rows.length - 1].date : null,
        week,
      };
    },

    async updateSettings(patch) {
      const entries = Object.entries(patch).filter(([, v]) => v !== undefined);
      for (const [key, value] of entries) {
        await db.runAsync(
          'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
          [key, String(value)],
        );
      }
      return getSettings();
    },
  };
}
