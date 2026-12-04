import { rawChapters, rawHistoryParts, rawLessons, rawUnits } from '../../../../content';

import { createContentService } from './index';

const source = {
  ref: 'SN 56.11',
  segments: 'sn56.11:4.1',
  translator: 'Bhikkhu Sujato',
  license: 'CC0-1.0',
  url: 'https://suttacentral.net/sn56.11/en/sujato',
};

function chapter(over: Record<string, unknown> = {}) {
  return {
    id: 'x1',
    partId: 'p1',
    order: 1,
    title: 'Título',
    summary: 'Resumo',
    review: 'pending',
    sources: ['Gethin, The Foundations of Buddhism'],
    paragraphs: [{ text: 'Um.' }, { text: 'Dois.' }, { text: 'Três.' }],
    ...over,
  };
}
const part = { id: 'p1', order: 1, title: 'Parte', chapterIds: ['x1'] };

describe('history content', () => {
  it('lists the bundled parts and chapters in order', () => {
    const content = createContentService(rawUnits, rawLessons, rawHistoryParts, rawChapters);
    expect(content.listHistoryParts()).toHaveLength(5);
    const chapters = content.listChapters();
    expect(chapters).toHaveLength(24);
    expect(chapters[0].id).toBe('01-india-antiga');
    expect(chapters.every((c) => c.review === 'pending')).toBe(true);
    expect(content.getChapter('01-india-antiga')?.title).toBe('A Índia do século V a.C.');
  });

  it('rejects a chapter quote without source', () => {
    const broken = chapter({ paragraphs: [{ text: 'a', quote: { text: 'q' } }] });
    expect(() => createContentService([], [], [part], [broken])).toThrow('every quote needs a "source"');
  });

  it('accepts a sourced quote', () => {
    const ok = chapter({ paragraphs: [{ text: 'a', quote: { text: 'q', source } }] });
    expect(createContentService([], [], [part], [ok]).getChapter('x1')?.paragraphs[0].quote?.source.ref).toBe('SN 56.11');
  });

  it('rejects timings that do not increase', () => {
    const broken = chapter({
      audio: 'history-01',
      durationMs: 900,
      paragraphs: [
        { text: 'a', startMs: 0 },
        { text: 'b', startMs: 500 },
        { text: 'c', startMs: 400 },
      ],
    });
    expect(() => createContentService([], [], [part], [broken])).toThrow('startMs must increase');
  });

  it('rejects a narrated chapter whose duration is not after the last paragraph', () => {
    const broken = chapter({
      audio: 'history-01',
      durationMs: 400,
      paragraphs: [
        { text: 'a', startMs: 0 },
        { text: 'b', startMs: 500 },
      ],
    });
    expect(() => createContentService([], [], [part], [broken])).toThrow('durationMs');
  });

  it('rejects a narrated chapter without timings', () => {
    expect(() => createContentService([], [], [part], [chapter({ audio: 'history-01', durationMs: 900 })])).toThrow(
      'startMs',
    );
  });

  it('accepts a not-yet-narrated stub with no paragraphs', () => {
    const stub = chapter({ paragraphs: [] });
    expect(createContentService([], [], [part], [stub]).getChapter('x1')?.audio).toBeUndefined();
  });

  it('rejects a part pointing to a missing chapter', () => {
    expect(() => createContentService([], [], [{ ...part, chapterIds: ['nope'] }], [])).toThrow('not found');
  });
});
