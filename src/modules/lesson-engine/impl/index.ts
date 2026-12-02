import type { ContentService, Exercise } from '@/modules/content/api';
import type { JournalService } from '@/modules/journal/api';
import type { Answer, Feedback, LessonEngine, LessonRun, LessonStep } from '@/modules/lesson-engine/api';
import type { ProgressService } from '@/modules/progress/api';

type Deps = {
  content: ContentService;
  progress: ProgressService;
  journal: JournalService;
};

const gradable = new Set<Exercise['type']>(['multiple-choice', 'match', 'order']);

export function evaluate(exercise: Exercise, answer: Answer): Feedback {
  if (exercise.type !== answer.type) {
    throw new Error(`Answer of type "${answer.type}" does not fit exercise "${exercise.id}" (${exercise.type})`);
  }
  switch (exercise.type) {
    case 'multiple-choice': {
      const right = exercise.options[exercise.answerIndex];
      const chosen = (answer as Extract<Answer, { type: 'multiple-choice' }>).option;
      return { correct: chosen === right, explanation: exercise.explanation, correctAnswer: right };
    }
    case 'match': {
      const given = (answer as Extract<Answer, { type: 'match' }>).pairs;
      const correct = exercise.pairs.every((p) => given[p.term] === p.meaning);
      return {
        correct,
        explanation: exercise.explanation,
        correctAnswer: exercise.pairs.map((p) => `${p.term}: ${p.meaning}`).join('\n'),
      };
    }
    case 'order': {
      const given = (answer as Extract<Answer, { type: 'order' }>).items;
      const correct = given.length === exercise.items.length && exercise.items.every((item, i) => given[i] === item);
      return {
        correct,
        explanation: exercise.explanation,
        correctAnswer: exercise.items.map((item, i) => `${i + 1}. ${item}`).join('\n'),
      };
    }
  }
}

export function createLessonEngine({ content, progress, journal }: Deps): LessonEngine {
  function nextLessonIdAfter(lessonId: string): string | null {
    const all = content.listAllLessons();
    const index = all.findIndex((l) => l.id === lessonId);
    return index >= 0 && index + 1 < all.length ? all[index + 1].id : null;
  }

  return {
    evaluate,

    start(lessonId): LessonRun {
      const lesson = content.getLesson(lessonId);
      if (!lesson) throw new Error(`Lesson "${lessonId}" not found`);
      const total = lesson.exercises.length;
      let index = 0;
      let phase: 'exercises' | 'practice' | 'done' = 'exercises';
      let feedback: Feedback | null = null;

      function currentExercise(): Exercise {
        if (phase !== 'exercises') throw new Error('The lesson is not on an exercise step');
        return lesson!.exercises[index];
      }

      return {
        lesson,

        step(): LessonStep {
          if (phase === 'exercises') {
            return { kind: 'exercise', exercise: lesson.exercises[index], index, total, feedback };
          }
          if (phase === 'practice') return { kind: 'practice', practice: lesson.practice };
          return { kind: 'done', nextLessonId: nextLessonIdAfter(lesson.id) };
        },

        answer(answer) {
          const exercise = currentExercise();
          if (feedback) return feedback;
          feedback = evaluate(exercise, answer);
          return feedback;
        },

        async saveReflection(text) {
          const exercise = currentExercise();
          if (exercise.type !== 'reflection') throw new Error(`Exercise "${exercise.id}" is not a reflection`);
          await journal.addEntry({ lessonId: lesson.id, prompt: exercise.prompt, text });
        },

        next() {
          const exercise = currentExercise();
          if (gradable.has(exercise.type) && !feedback) {
            throw new Error(`Answer exercise "${exercise.id}" before moving on`);
          }
          feedback = null;
          if (index + 1 < total) index += 1;
          else phase = 'practice';
        },

        async finishPractice(elapsedSeconds) {
          if (phase !== 'practice') throw new Error('The lesson is not on the practice step');
          await progress.completeLesson(lesson.id, elapsedSeconds);
          phase = 'done';
        },
      };
    },
  };
}
