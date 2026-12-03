import { rawLessons, rawUnits } from '../../../../content';

import { ContentError, createContentService } from './index';

const content = createContentService(rawUnits, rawLessons);

describe('bundled content', () => {
  it('has unit 1 with the 5 lessons in order', () => {
    const [unit] = content.listUnits();
    expect(unit.title).toBe('As Quatro Nobres Verdades');
    expect(content.listLessons(unit.id).map((l) => l.keyword)).toEqual([
      'dukkha',
      'samudaya',
      'nirodha',
      'magga',
      'ariya sacca',
    ]);
  });

  it('covers every exercise type and ends each lesson with a practice', () => {
    const types = new Set(content.listAllLessons().flatMap((l) => l.exercises.map((e) => e.type)));
    expect([...types].sort()).toEqual(['match', 'multiple-choice', 'order', 'reading', 'reflection']);
    for (const lesson of content.listAllLessons()) {
      expect(lesson.practice.durationSeconds).toBeGreaterThanOrEqual(60);
      expect(lesson.practice.durationSeconds).toBeLessThanOrEqual(600);
      expect(lesson.estimatedMinutes).toBeGreaterThanOrEqual(3);
      expect(lesson.estimatedMinutes).toBeLessThanOrEqual(7);
    }
  });

  it('keeps every quote sourced from Sujato (CC0) and AI translations marked for review', () => {
    for (const lesson of content.listAllLessons()) {
      expect(lesson.review).toBe('pending');
      for (const exercise of lesson.exercises) {
        if ('quote' in exercise && exercise.quote) {
          expect(exercise.quote.source.translator).toBe('Bhikkhu Sujato');
          expect(exercise.quote.source.license).toBe('CC0-1.0');
          expect(exercise.quote.source.ref).toMatch(/^SN \d+\.\d+$/);
          expect(exercise.quote.source.url).toMatch(/^https:\/\/suttacentral\.net\/sn\d+\.\d+\/en\/sujato$/);
        }
      }
    }
  });
});

describe('content validation', () => {
  const lesson = rawLessons[0] as Record<string, unknown>;

  it('rejects a quote without source', () => {
    const broken = {
      ...lesson,
      exercises: [{ id: 'x', type: 'reading', title: 't', body: 'b', quote: { text: 'q' } }],
    };
    expect(() => createContentService(rawUnits, [broken])).toThrow('every quote needs a "source"');
  });

  it('rejects licenses other than CC0', () => {
    const source = { ref: 'SN 1.1', segments: 's', translator: 'Bodhi', license: 'CC-BY-NC-ND', url: 'u' };
    const broken = {
      ...lesson,
      exercises: [{ id: 'x', type: 'reading', title: 't', body: 'b', quote: { text: 'q', source } }],
    };
    expect(() => createContentService(rawUnits, [broken])).toThrow(ContentError);
  });

  it('rejects a lesson without review status', () => {
    expect(() => createContentService([], [{ ...lesson, review: undefined }])).toThrow('"review"');
  });

  it('rejects a unit that points to a missing lesson', () => {
    expect(() => createContentService(rawUnits, [lesson])).toThrow('not found');
  });
});
