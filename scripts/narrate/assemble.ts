// Pure parts of the narration pipeline: tested without calling the TTS API.
import type { HistoryChapter } from '@/modules/content/api';

export type Segment = { pcm: Int16Array; kind: 'paragraph' | 'quote' };

const PAUSE_MS = 600;
const QUOTE_PAUSE_MS = 1200;

/** Joins segments with pauses (longer around quotes) and returns where each segment starts. */
export function assemble(segments: Segment[], sampleRate: number): { pcm: Int16Array; startsMs: number[]; durationMs: number } {
  const samplesFor = (ms: number) => Math.round((ms / 1000) * sampleRate);
  const gaps = segments.map((s, i) => {
    if (i === 0) return 0;
    return s.kind === 'quote' || segments[i - 1].kind === 'quote' ? QUOTE_PAUSE_MS : PAUSE_MS;
  });
  const total = segments.reduce((sum, s, i) => sum + samplesFor(gaps[i]) + s.pcm.length, 0);
  const pcm = new Int16Array(total);
  const startsMs: number[] = [];
  let cursor = 0;
  segments.forEach((s, i) => {
    cursor += samplesFor(gaps[i]);
    startsMs.push(Math.round((cursor / sampleRate) * 1000));
    pcm.set(s.pcm, cursor);
    cursor += s.pcm.length;
  });
  return { pcm, startsMs, durationMs: Math.round((total / sampleRate) * 1000) };
}

/** Replaces whole words (case-insensitive) so the voice pronounces Pāli terms well; the screen text is unchanged. */
export function pronounce(text: string, dict: Record<string, string>): string {
  return Object.entries(dict).reduce((out, [word, spoken]) => {
    const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return out.replace(new RegExp(`(?<![\\p{L}])${escaped}(?![\\p{L}])`, 'giu'), spoken);
  }, text);
}

/** Characters billed by the TTS provider for these chapters. */
export function charCount(chapters: HistoryChapter[]): number {
  return chapters.reduce(
    (sum, c) => sum + c.paragraphs.reduce((s, p) => s + p.text.length + (p.quote?.text.length ?? 0), 0),
    0,
  );
}
