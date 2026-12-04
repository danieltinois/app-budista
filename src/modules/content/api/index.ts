/**
 * Content module API: read-only access to units, lessons and exercises
 * bundled with the app (see `content/`).
 */

export type License = 'CC0-1.0';

/** Where a canonical passage comes from. Every quote must carry one. */
export type Source = {
  /** Human reference shown in the UI, e.g. "SN 56.11". */
  ref: string;
  /** SuttaCentral segment ids, e.g. "sn56.11:4.1–4.2". */
  segments: string;
  translator: string;
  license: License;
  url: string;
};

/** A canonical passage, always shown together with its source. */
export type Quote = {
  text: string;
  source: Source;
};

export type ReadingExercise = {
  id: string;
  type: 'reading';
  title: string;
  /** Explanation in the app's own voice (never attributed to the Buddha). */
  body: string;
  quote?: Quote;
};

export type MultipleChoiceExercise = {
  id: string;
  type: 'multiple-choice';
  prompt: string;
  quote?: Quote;
  options: string[];
  answerIndex: number;
  /** Shown after answering, right or wrong. */
  explanation: string;
};

export type MatchPair = { term: string; meaning: string };

export type MatchExercise = {
  id: string;
  type: 'match';
  prompt: string;
  pairs: MatchPair[];
  explanation: string;
};

export type OrderExercise = {
  id: string;
  type: 'order';
  prompt: string;
  /** Items in the correct order. The UI shuffles them. */
  items: string[];
  quote?: Quote;
  explanation: string;
};

export type ReflectionExercise = {
  id: string;
  type: 'reflection';
  prompt: string;
  hint?: string;
};

export type Exercise =
  | ReadingExercise
  | MultipleChoiceExercise
  | MatchExercise
  | OrderExercise
  | ReflectionExercise;

export type ExerciseType = Exercise['type'];

export type PracticeKind = 'breathing' | 'reflection' | 'meditation';

/** Short guided practice that closes every lesson. */
export type Practice = {
  kind: PracticeKind;
  title: string;
  steps: string[];
  durationSeconds: number;
};

export type ReviewStatus = 'pending' | 'approved';

export type Lesson = {
  id: string;
  unitId: string;
  order: number;
  title: string;
  /** Pāli keyword shown next to the title, e.g. "dukkha". */
  keyword: string;
  summary: string;
  estimatedMinutes: number;
  /** "pending" while an AI translation has not been reviewed by a person. */
  review: ReviewStatus;
  /** How the canonical passages were translated, shown with the sources. */
  translationNote?: string;
  exercises: Exercise[];
  practice: Practice;
};

export type Unit = {
  id: string;
  order: number;
  title: string;
  description: string;
  lessonIds: string[];
};

/** A part of the narrated history of Buddhism (e.g. "Origens"). */
export type HistoryPart = {
  id: string;
  order: number;
  title: string;
  chapterIds: string[];
};

export type HistoryParagraph = {
  text: string;
  /** Canonical passage read in this paragraph (Sujato, CC0). */
  quote?: Quote;
  /** Where this paragraph starts in the chapter audio; written by the narration script. */
  startMs?: number;
};

/** One narrated chapter of the history. Not narrated yet when `audio` is absent. */
export type HistoryChapter = {
  id: string;
  partId: string;
  order: number;
  title: string;
  summary: string;
  review: ReviewStatus;
  /** Bibliography lines shown in the player. */
  sources: string[];
  paragraphs: HistoryParagraph[];
  durationMs?: number;
  /** Asset key of the narration, e.g. "history-01". */
  audio?: string;
};

export interface ContentService {
  listHistoryParts(): HistoryPart[];
  /** All chapters, by part order then chapter order. */
  listChapters(): HistoryChapter[];
  getChapter(chapterId: string): HistoryChapter | undefined;
  listUnits(): Unit[];
  getUnit(unitId: string): Unit | undefined;
  /** Lessons of a unit, in path order. */
  listLessons(unitId: string): Lesson[];
  getLesson(lessonId: string): Lesson | undefined;
  /** All lessons of all units, in path order. */
  listAllLessons(): Lesson[];
}
