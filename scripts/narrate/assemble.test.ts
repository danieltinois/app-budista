import type { HistoryChapter } from '@/modules/content/api';

import { assemble, charCount, pronounce } from './assemble';

const RATE = 48_000;
const second = () => new Int16Array(RATE).fill(1000);

describe('narration assembly', () => {
  it('puts 0.6 s between paragraphs', () => {
    const out = assemble([{ pcm: second(), kind: 'paragraph' }, { pcm: second(), kind: 'paragraph' }], RATE);
    expect(out.startsMs).toEqual([0, 1600]);
    expect(out.durationMs).toBe(2600);
    expect(out.pcm.length).toBe(Math.round(2.6 * RATE));
  });

  it('puts 1.2 s around quotes', () => {
    const out = assemble(
      [
        { pcm: second(), kind: 'paragraph' },
        { pcm: second(), kind: 'quote' },
        { pcm: second(), kind: 'paragraph' },
      ],
      RATE,
    );
    expect(out.startsMs).toEqual([0, 2200, 4400]);
    expect(out.durationMs).toBe(5400);
  });

  it('rewrites only whole words for the voice', () => {
    const dict = { dukkha: 'dúka', taṇhā: 'tânha' };
    expect(pronounce('Dukkha e taṇhā; dukkhas não', dict)).toBe('dúka e tânha; dukkhas não');
  });

  it('counts the characters sent to the voice', () => {
    const chapter = {
      paragraphs: [{ text: 'abc' }, { text: 'de', quote: { text: 'fgh', source: {} } }],
    } as unknown as HistoryChapter;
    expect(charCount([chapter])).toBe(8);
  });
});
