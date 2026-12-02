/**
 * Lesson engine API: runs a lesson step by step and evaluates answers.
 *
 * Feedback is gentle: a wrong answer shows the explanation and the lesson
 * moves on. There are no lives, retries or penalties.
 */

// Declared exception in module-rules.json: the engine speaks in content types.
import type { Exercise, Lesson, Practice } from '@/modules/content/api';

export type Answer =
  /** The text of the chosen option (the UI shuffles options). */
  | { type: 'multiple-choice'; option: string }
  /** term -> meaning */
  | { type: 'match'; pairs: Record<string, string> }
  | { type: 'order'; items: string[] };

export type Feedback = {
  correct: boolean;
  explanation: string;
  /** The right answer written out, shown when the answer was wrong. */
  correctAnswer: string;
};

export type LessonStep =
  | { kind: 'exercise'; exercise: Exercise; index: number; total: number; feedback: Feedback | null }
  | { kind: 'practice'; practice: Practice }
  | { kind: 'done'; nextLessonId: string | null };

export interface LessonRun {
  readonly lesson: Lesson;
  step(): LessonStep;
  /** Evaluates the current exercise. Only for multiple-choice, match and order. */
  answer(answer: Answer): Feedback;
  /** Saves the reflection of the current step in the journal. Blank text is skipped. */
  saveReflection(text: string): Promise<void>;
  /** Goes to the next exercise, or to the final practice after the last one. */
  next(): void;
  /** Ends the final practice, records progress and moves to "done". */
  finishPractice(elapsedSeconds: number): Promise<void>;
}

export interface LessonEngine {
  start(lessonId: string): LessonRun;
  evaluate(exercise: Exercise, answer: Answer): Feedback;
}
