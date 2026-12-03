/**
 * Progress module API: completed lessons, practice days and user settings.
 *
 * Practice days are always derived from the practice log. There is no saved
 * streak counter and nothing is "lost" after a pause.
 */

export type LessonStatus = 'locked' | 'available' | 'completed';

export type PracticeOrigin = 'lesson' | 'meditation' | 'listening';

export type PracticeDay = {
  /** Local calendar day, "YYYY-MM-DD". */
  date: string;
  practiced: boolean;
};

export type PracticeSummary = {
  /** Distinct days with any practice, ever. */
  totalDays: number;
  /** Distinct days with practice in the last 7 days, today included. */
  daysThisWeek: number;
  totalMinutes: number;
  practicedToday: boolean;
  lastPracticeDate: string | null;
  /** The last 7 days, oldest first, for the week view. */
  week: PracticeDay[];
};

export type ThemePreference = 'system' | 'light' | 'dark';

export type Settings = {
  onboardingDone: boolean;
  theme: ThemePreference;
};

export interface ProgressService {
  /** Status of each lesson, given the full path order. Lessons unlock in sequence. */
  getLessonStatuses(orderedLessonIds: string[]): Promise<Record<string, LessonStatus>>;
  getCompletedLessonIds(): Promise<string[]>;
  /** Marks the lesson completed and logs a practice day. Repeating a lesson is fine. */
  completeLesson(lessonId: string, practiceSeconds: number): Promise<void>;
  /** Logs practice time for today (lessons and meditation both count). */
  recordPractice(origin: PracticeOrigin, seconds: number): Promise<void>;
  getPracticeSummary(): Promise<PracticeSummary>;
  getSettings(): Promise<Settings>;
  updateSettings(patch: Partial<Settings>): Promise<Settings>;
}
