import type { Clock } from '@/lib/clock';
import type {
  AudiobookPlayer,
  AudioPort,
  ListeningProgress,
  PlayerSnapshot,
  PlayerStatus,
  Rate,
} from '@/modules/audiobook/api';
import type { ContentService, HistoryChapter } from '@/modules/content/api';

import { clampPosition, isHeard, paragraphAt, sleepDeadline } from './timing';

const SAVE_EVERY_MS = 5000;
/** Status updates this soon after the app's own play/pause may predate it. */
const SETTLE_MS = 1000;
const ARTIST = 'A história do budismo';

type Deps = {
  content: ContentService;
  listening: ListeningProgress;
  port: AudioPort;
  /** Resolves a chapter's audio key to the bundled asset (static require). */
  audioSource: (key: string) => number | undefined;
  clock: Clock;
};

export function createAudiobookPlayer({ content, listening, port, audioSource, clock }: Deps): AudiobookPlayer {
  let chapter: HistoryChapter | null = null;
  let status: PlayerStatus = 'idle';
  let positionMs = 0;
  let durationMs = 0;
  let rate: Rate = 1;
  let sleepEndsAt: number | null = null;
  let sleepMinutes: 15 | 30 | null = null;
  let commandAt = 0;
  let seek: { at: number; targetMs: number } | null = null;
  let lastSavedMs = 0;
  let heardReported = false;
  let offTick: (() => void) | null = null;
  const listeners = new Set<(s: PlayerSnapshot) => void>();

  const starts = () => (chapter ? chapter.paragraphs.map((p) => p.startMs ?? 0) : []);

  function snapshot(): PlayerSnapshot {
    return {
      chapterId: chapter?.id ?? null,
      status,
      positionMs,
      durationMs,
      paragraphIndex: paragraphAt(starts(), positionMs),
      rate,
      sleepEndsAt,
      sleepMinutes,
    };
  }

  function emit() {
    const s = snapshot();
    for (const l of listeners) l(s);
  }

  async function save() {
    if (!chapter) return;
    lastSavedMs = positionMs;
    await listening.savePosition(chapter.id, positionMs);
  }

  function reportHeardIfNeeded() {
    if (!chapter || heardReported || !isHeard(positionMs, durationMs)) return;
    heardReported = true;
    void listening.markHeard(chapter.id, Math.round(durationMs / 1000));
  }

  function clearSleep() {
    sleepEndsAt = null;
    sleepMinutes = null;
  }

  function checkSleep() {
    if (sleepEndsAt === null || clock.now().getTime() < sleepEndsAt) return;
    clearSleep();
    if (status === 'playing') {
      port.pause();
      status = 'paused';
      void save();
    }
  }

  /** Play/pause can also come from the lock screen, headphones or a call. */
  function followNative(playing: boolean) {
    if (clock.now().getTime() - commandAt < SETTLE_MS) return;
    if (playing && status === 'paused') status = 'playing';
    else if (!playing && status === 'playing') {
      status = 'paused';
      void save();
    }
  }

  /** Right after a seek the native player may still report the old position. */
  function staleAfterSeek(ms: number): boolean {
    if (!seek || clock.now().getTime() - seek.at >= SETTLE_MS) return false;
    return Math.abs(ms - seek.targetMs) > 2000;
  }

  function onTick(ms: number, finished: boolean, playing: boolean) {
    if (!finished && staleAfterSeek(ms)) return;
    positionMs = clampPosition(ms, durationMs);
    if (!finished) followNative(playing);
    if (status === 'playing' && Math.abs(positionMs - lastSavedMs) >= SAVE_EVERY_MS) void save();
    reportHeardIfNeeded();
    if (finished && status === 'playing') {
      status = 'ended';
      positionMs = durationMs;
      // Next time the chapter opens from the start.
      if (chapter) void listening.savePosition(chapter.id, 0);
    }
    checkSleep();
    emit();
  }

  function seekTo(ms: number) {
    positionMs = clampPosition(ms, durationMs);
    seek = { at: clock.now().getTime(), targetMs: positionMs };
    port.seekTo(positionMs);
    reportHeardIfNeeded();
    // A restart resumes where the listener jumped to, even backwards.
    if (status !== 'ended') void save();
    emit();
  }

  async function unload() {
    if (!chapter) return;
    if (status !== 'ended') await save();
    offTick?.();
    offTick = null;
    port.release();
    chapter = null;
  }

  return {
    snapshot,

    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },

    async load(chapterId, { resume }) {
      const next = content.getChapter(chapterId);
      const source = next?.audio ? audioSource(next.audio) : undefined;
      if (!next || !next.audio || source === undefined) {
        throw new Error(`Chapter "${chapterId}" is not narrated yet`);
      }
      await unload();
      chapter = next;
      status = 'loading';
      positionMs = 0;
      emit();
      port.open(source, { title: next.title, artist: ARTIST });
      port.setRate(rate);
      offTick = port.onTick(onTick);
      durationMs = next.durationMs ?? port.durationMs();
      const saved = resume ? await listening.getChapterProgress(chapterId) : null;
      heardReported = false;
      positionMs = clampPosition(saved?.positionMs ?? 0, durationMs);
      lastSavedMs = positionMs;
      port.seekTo(positionMs);
      status = 'paused';
      emit();
    },

    play() {
      if (!chapter || status === 'playing') return;
      if (status === 'ended') {
        heardReported = false;
        positionMs = 0;
        port.seekTo(0);
      }
      // A timer that ran out while paused must not stop this new listening.
      if (sleepEndsAt !== null && clock.now().getTime() >= sleepEndsAt) clearSleep();
      commandAt = clock.now().getTime();
      port.play();
      status = 'playing';
      emit();
    },

    pause() {
      if (status !== 'playing') return;
      commandAt = clock.now().getTime();
      port.pause();
      status = 'paused';
      void save();
      emit();
    },

    seekBy(ms) {
      if (!chapter) return;
      seekTo(positionMs + ms);
    },

    seekToParagraph(index) {
      const startsMs = starts();
      if (!chapter || index < 0 || index >= startsMs.length) return;
      seekTo(startsMs[index]);
    },

    setRate(next) {
      rate = next;
      port.setRate(next);
      emit();
    },

    setSleepTimer(minutes) {
      sleepEndsAt = sleepDeadline(clock.now().getTime(), minutes);
      sleepMinutes = minutes;
      emit();
    },

    async close() {
      await unload();
      status = 'idle';
      positionMs = 0;
      durationMs = 0;
      clearSleep();
      emit();
    },

    async onAppBackground() {
      if (chapter && status !== 'ended') await save();
    },
  };
}
