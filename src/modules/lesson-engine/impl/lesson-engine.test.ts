import { rawLessons, rawUnits } from '../../../../content';
import { createTestClock, createTestDatabase } from '../../../../test/sqlite';
import { createContentService } from '../../content/impl';
import { createJournalService, journalSchema } from '../../journal/impl';
import { createProgressService, progressSchema } from '../../progress/impl';
import type { Exercise } from '@/modules/content/api';
import type { Answer } from '@/modules/lesson-engine/api';

import { createLessonEngine } from './index';

async function setup() {
  const db = createTestDatabase();
  await db.execAsync(progressSchema + journalSchema);
  const clock = createTestClock('2026-12-02T10:00:00');
  const content = createContentService(rawUnits, rawLessons);
  const progress = createProgressService(db, clock);
  const journal = createJournalService(db, clock);
  return { content, progress, journal, engine: createLessonEngine({ content, progress, journal }) };
}

function rightAnswer(exercise: Exercise): Answer {
  switch (exercise.type) {
    case 'multiple-choice':
      return { type: 'multiple-choice', option: exercise.options[exercise.answerIndex] };
    case 'match':
      return { type: 'match', pairs: Object.fromEntries(exercise.pairs.map((p) => [p.term, p.meaning])) };
    case 'order':
      return { type: 'order', items: exercise.items };
    default:
      throw new Error('not gradable');
  }
}

describe('lesson engine', () => {
  it('runs all 5 lessons of unit 1 in sequence, unlocking the next each time', async () => {
    const { engine, content, progress, journal } = await setup();
    const ids = content.listAllLessons().map((l) => l.id);

    for (const [i, id] of ids.entries()) {
      const statuses = await progress.getLessonStatuses(ids);
      expect(statuses[id]).toBe('available');
      const run = engine.start(id);
      let step = run.step();
      while (step.kind === 'exercise') {
        const { exercise } = step;
        if (exercise.type === 'reflection') await run.saveReflection(`Reflexão ${exercise.id}`);
        else if (exercise.type !== 'reading') expect(run.answer(rightAnswer(exercise)).correct).toBe(true);
        run.next();
        step = run.step();
      }
      expect(step).toEqual({ kind: 'practice', practice: run.lesson.practice });
      await run.finishPractice(run.lesson.practice.durationSeconds);
      expect(run.step()).toEqual({ kind: 'done', nextLessonId: ids[i + 1] ?? null });
    }

    expect(Object.values(await progress.getLessonStatuses(ids))).toEqual(Array(5).fill('completed'));
    expect(await journal.listEntries()).toHaveLength(5);
    expect((await progress.getPracticeSummary()).totalDays).toBe(1);
  });

  it('gives gentle feedback on a wrong answer and lets the lesson go on', async () => {
    const { engine } = await setup();
    const run = engine.start('u1-l1-dukkha');
    run.next();
    run.next();
    const step = run.step();
    if (step.kind !== 'exercise' || step.exercise.type !== 'multiple-choice') throw new Error('unexpected step');
    expect(() => run.next()).toThrow('Answer exercise');
    const feedback = run.answer({ type: 'multiple-choice', option: 'Ter amigos por perto' });
    expect(feedback).toMatchObject({ correct: false, correctAnswer: 'Não conseguir o que se deseja' });
    expect(feedback.explanation.length).toBeGreaterThan(0);
    run.next();
    expect(run.step()).toMatchObject({ kind: 'exercise', index: 3 });
  });

  it('checks match and order answers', async () => {
    const { engine, content } = await setup();
    const order = content.getLesson('u1-l4-magga')!.exercises.find((e) => e.type === 'order')!;
    const swapped = [...(order as Extract<Exercise, { type: 'order' }>).items].reverse();
    expect(engine.evaluate(order, { type: 'order', items: swapped }).correct).toBe(false);
    const match = content.getLesson('u1-l2-samudaya')!.exercises.find((e) => e.type === 'match')!;
    expect(engine.evaluate(match, { type: 'match', pairs: { taṇhā: 'sede, anseio' } }).correct).toBe(false);
    expect(engine.evaluate(match, rightAnswer(match)).correct).toBe(true);
  });

  it('skips a blank reflection', async () => {
    const { engine, journal } = await setup();
    const run = engine.start('u1-l1-dukkha');
    for (let i = 0; i < 5; i++) {
      const step = run.step();
      if (step.kind === 'exercise' && step.exercise.type !== 'reading' && step.exercise.type !== 'reflection') {
        run.answer(rightAnswer(step.exercise));
      }
      run.next();
    }
    await run.saveReflection('   ');
    expect(await journal.listEntries()).toEqual([]);
  });
});
