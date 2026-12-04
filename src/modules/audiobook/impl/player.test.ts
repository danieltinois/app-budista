import type { AudioPort, ChapterProgress, ListeningProgress, Rate } from '@/modules/audiobook/api';
import type { ContentService, HistoryChapter } from '@/modules/content/api';

import { createAudiobookPlayer } from './player';

class FakeAudioPort implements AudioPort {
  calls: string[] = [];
  position = 0;
  duration = 100_000;
  rate: Rate = 1;
  playing = false;
  private listener: ((p: number, f: boolean, playing: boolean) => void) | null = null;
  open(source: number) {
    this.calls.push(`open:${source}`);
  }
  play() {
    this.playing = true;
    this.calls.push('play');
  }
  pause() {
    this.playing = false;
    this.calls.push('pause');
  }
  seekTo(ms: number) {
    this.position = ms;
    this.calls.push(`seek:${ms}`);
  }
  setRate(r: Rate) {
    this.rate = r;
  }
  positionMs() {
    return this.position;
  }
  durationMs() {
    return this.duration;
  }
  onTick(fn: (p: number, f: boolean, playing: boolean) => void) {
    this.listener = fn;
    return () => {
      this.listener = null;
    };
  }
  release() {
    this.calls.push('release');
  }
  /** A native status update; `playing` defaults to what the app last asked for. */
  tick(ms: number, finished = false, playing = this.playing && !finished) {
    this.position = ms;
    this.listener?.(ms, finished, playing);
  }
}

class FakeListening implements ListeningProgress {
  saved: [string, number][] = [];
  heard: string[] = [];
  positions = new Map<string, number>();
  async getChapterProgress(id: string): Promise<ChapterProgress | null> {
    const p = this.positions.get(id);
    return p === undefined ? null : { chapterId: id, positionMs: p, heardAt: null, updatedAt: '' };
  }
  async listProgress() {
    return [];
  }
  async savePosition(id: string, ms: number) {
    this.saved.push([id, ms]);
    this.positions.set(id, ms);
  }
  async markHeard(id: string) {
    if (this.heard.includes(id)) return false;
    this.heard.push(id);
    return true;
  }
  async lastInProgress() {
    return null;
  }
}

const chapter = (id: string, audio?: string): HistoryChapter => ({
  id,
  partId: 'p',
  order: 1,
  title: `Capítulo ${id}`,
  summary: 's',
  review: 'pending',
  sources: ['x'],
  paragraphs: audio ? [{ text: 'a', startMs: 0 }, { text: 'b', startMs: 40_000 }, { text: 'c', startMs: 80_000 }] : [],
  durationMs: audio ? 100_000 : undefined,
  audio,
});

function setup() {
  const chapters = { a: chapter('a', 'history-a'), b: chapter('b', 'history-b'), stub: chapter('stub') };
  const content = { getChapter: (id: string) => chapters[id as keyof typeof chapters] } as unknown as ContentService;
  const port = new FakeAudioPort();
  const listening = new FakeListening();
  let now = 1_000_000;
  const clock = { now: () => new Date(now) };
  const player = createAudiobookPlayer({
    content,
    listening,
    port,
    audioSource: (key) => ({ 'history-a': 11, 'history-b': 22 })[key],
    clock,
  });
  return { player, port, listening, advance: (ms: number) => (now += ms) };
}

const flush = () => new Promise((r) => setImmediate(r));

describe('audiobook player', () => {
  it('loads at the saved position when resume is true', async () => {
    const { player, port, listening } = setup();
    listening.positions.set('a', 42_000);
    await player.load('a', { resume: true });
    expect(port.calls).toContain('open:11');
    expect(player.snapshot()).toMatchObject({ chapterId: 'a', status: 'paused', positionMs: 42_000, paragraphIndex: 1 });
  });

  it('starts at 0 when resume is false', async () => {
    const { player, listening } = setup();
    listening.positions.set('a', 42_000);
    await player.load('a', { resume: false });
    expect(player.snapshot().positionMs).toBe(0);
  });

  it('seekBy clamps to the chapter', async () => {
    const { player } = setup();
    await player.load('a', { resume: false });
    player.seekBy(-15_000);
    expect(player.snapshot().positionMs).toBe(0);
    player.seekBy(150_000);
    expect(player.snapshot().positionMs).toBe(100_000);
  });

  it('seekToParagraph seeks to the paragraph start', async () => {
    const { player, port } = setup();
    await player.load('a', { resume: false });
    player.seekToParagraph(2);
    expect(port.position).toBe(80_000);
    expect(player.snapshot().paragraphIndex).toBe(2);
  });

  it('saves the position every 5 s of playback and on pause', async () => {
    const { player, port, listening } = setup();
    await player.load('a', { resume: false });
    player.play();
    for (let s = 0; s <= 12; s++) port.tick(s * 1000);
    await flush();
    expect(listening.saved.map(([, ms]) => ms)).toEqual([5000, 10_000]);
    player.pause();
    await flush();
    expect(listening.saved.at(-1)).toEqual(['a', 12_000]);
    expect(player.snapshot().status).toBe('paused');
  });

  it('marks heard once when crossing 95% and ends on finish', async () => {
    const { player, port, listening } = setup();
    await player.load('a', { resume: false });
    player.play();
    port.tick(95_000);
    port.tick(99_000);
    port.tick(100_000, true);
    await flush();
    expect(listening.heard).toEqual(['a']);
    expect(player.snapshot().status).toBe('ended');
  });

  it('saves the current chapter before loading another', async () => {
    const { player, port, listening } = setup();
    await player.load('a', { resume: false });
    player.play();
    port.tick(3000);
    await player.load('b', { resume: true });
    expect(listening.saved).toContainEqual(['a', 3000]);
    expect(player.snapshot()).toMatchObject({ chapterId: 'b', positionMs: 0 });
    expect(port.calls.filter((c) => c === 'release')).toHaveLength(1);
  });

  it('pauses at the sleep deadline and clears the timer', async () => {
    const { player, port, advance } = setup();
    await player.load('a', { resume: false });
    player.play();
    player.setSleepTimer(15);
    expect(player.snapshot().sleepEndsAt).toBe(1_000_000 + 15 * 60_000);
    advance(15 * 60_000);
    port.tick(20_000);
    expect(player.snapshot()).toMatchObject({ status: 'paused', sleepEndsAt: null });
  });

  it('only clears the timer when the deadline passes while paused', async () => {
    const { player, port, advance } = setup();
    await player.load('a', { resume: false });
    player.setSleepTimer(15);
    advance(16 * 60_000);
    const before = port.calls.length;
    port.tick(0);
    expect(port.calls.slice(before)).toEqual([]);
    expect(player.snapshot()).toMatchObject({ status: 'paused', sleepEndsAt: null });
  });

  it('refuses to load a chapter that is not narrated', async () => {
    const { player } = setup();
    await expect(player.load('stub', { resume: false })).rejects.toThrow('not narrated');
    expect(player.snapshot().status).toBe('idle');
  });

  it('saves the position when the app goes to the background', async () => {
    const { player, port, listening } = setup();
    await player.load('a', { resume: false });
    player.play();
    port.tick(2500);
    await player.onAppBackground();
    expect(listening.saved.at(-1)).toEqual(['a', 2500]);
  });

  it('notifies subscribers and stops after unsubscribe', async () => {
    const { player } = setup();
    const seen: string[] = [];
    const off = player.subscribe((s) => seen.push(s.status));
    await player.load('a', { resume: false });
    off();
    player.play();
    expect(seen).toContain('paused');
    expect(seen).not.toContain('playing');
  });

  it('follows play and pause from the lock screen or headphones', async () => {
    const { player, port, listening, advance } = setup();
    await player.load('a', { resume: false });
    player.play();
    advance(2000);
    port.tick(10_000, false, false);
    expect(player.snapshot().status).toBe('paused');
    expect(listening.positions.get('a')).toBe(10_000);
    advance(2000);
    port.tick(12_000, false, true);
    expect(player.snapshot().status).toBe('playing');
  });

  it('ignores a stale status right after the app asks to play', async () => {
    const { player, port } = setup();
    await player.load('a', { resume: false });
    player.play();
    port.tick(0, false, false);
    expect(player.snapshot().status).toBe('playing');
  });

  it('saves the position when seeking back, so a restart resumes there', async () => {
    const { player, port, listening, advance } = setup();
    await player.load('a', { resume: false });
    player.play();
    advance(2000);
    port.tick(30_000);
    player.seekBy(-15_000);
    await flush();
    expect(listening.positions.get('a')).toBe(15_000);
  });

  it('clears a sleep timer that expired while paused when playing again', async () => {
    const { player, port, advance } = setup();
    await player.load('a', { resume: false });
    player.setSleepTimer(15);
    advance(20 * 60_000);
    player.play();
    expect(player.snapshot().sleepEndsAt).toBeNull();
    advance(2000);
    port.tick(1000);
    expect(player.snapshot().status).toBe('playing');
  });

  it('keeps the chosen sleep minutes in the snapshot until the timer fires', async () => {
    const { player, port, advance } = setup();
    await player.load('a', { resume: false });
    player.play();
    player.setSleepTimer(30);
    expect(player.snapshot().sleepMinutes).toBe(30);
    advance(31 * 60_000);
    port.tick(5000);
    expect(player.snapshot()).toMatchObject({ sleepMinutes: null, sleepEndsAt: null, status: 'paused' });
  });

  it('ignores a stale position reported right after a seek', async () => {
    const { player, port, advance } = setup();
    await player.load('a', { resume: false });
    player.play();
    advance(2000);
    port.tick(10_000);
    player.seekToParagraph(2);
    port.tick(10_500);
    expect(player.snapshot()).toMatchObject({ positionMs: 80_000, paragraphIndex: 2 });
    advance(1500);
    port.tick(81_000);
    expect(player.snapshot().positionMs).toBe(81_000);
  });

  it('never shows the previous position of a chapter while it loads again', async () => {
    const { player, port, advance } = setup();
    await player.load('a', { resume: false });
    player.play();
    advance(2000);
    port.tick(100_000, true);
    const seen: number[] = [];
    player.subscribe((s) => seen.push(s.positionMs));
    await player.load('a', { resume: true });
    expect(seen.every((p) => p === 0)).toBe(true);
  });
});
