/**
 * Audiobook module API: listening progress for the narrated history of
 * Buddhism (and, in player.ts terms, the player itself).
 */

export type ChapterProgress = {
  chapterId: string;
  positionMs: number;
  /** ISO timestamp of the first time the chapter was heard to the end, or null. */
  heardAt: string | null;
  updatedAt: string;
};

export interface ListeningProgress {
  getChapterProgress(chapterId: string): Promise<ChapterProgress | null>;
  listProgress(): Promise<ChapterProgress[]>;
  savePosition(chapterId: string, positionMs: number): Promise<void>;
  /** Marks the chapter heard and records a practice. Returns true only the first time. */
  markHeard(chapterId: string, listenedSeconds: number): Promise<boolean>;
  /** Most recently played chapter that was not heard to the end yet. */
  lastInProgress(): Promise<ChapterProgress | null>;
}

export type PlayerStatus = 'idle' | 'loading' | 'playing' | 'paused' | 'ended';

export type Rate = 0.8 | 1 | 1.25 | 1.5;

export type PlayerSnapshot = {
  chapterId: string | null;
  status: PlayerStatus;
  positionMs: number;
  durationMs: number;
  /** Paragraph being read, from the chapter timings. */
  paragraphIndex: number;
  rate: Rate;
  /** When the sleep timer pauses playback (epoch ms), or null. */
  sleepEndsAt: number | null;
  /** The sleep timer the listener chose, while it is armed. */
  sleepMinutes: 15 | 30 | null;
};

/** Plays one chapter at a time, keeps its position and counts it as heard at 95%. */
export interface AudiobookPlayer {
  /** Rejects when the chapter has no narration yet. Saves the current chapter first. */
  load(chapterId: string, opts: { resume: boolean }): Promise<void>;
  play(): void;
  pause(): void;
  seekBy(ms: number): void;
  seekToParagraph(index: number): void;
  setRate(rate: Rate): void;
  setSleepTimer(minutes: 15 | 30 | null): void;
  close(): Promise<void>;
  snapshot(): PlayerSnapshot;
  subscribe(listener: (snapshot: PlayerSnapshot) => void): () => void;
  /** Saves the position when the app goes to the background. */
  onAppBackground(): Promise<void>;
}

/** The sound itself (expo-audio in the app, a fake in tests). */
export interface AudioPort {
  open(source: number, meta: { title: string; artist: string }): void;
  play(): void;
  pause(): void;
  seekTo(positionMs: number): void;
  setRate(rate: Rate): void;
  positionMs(): number;
  durationMs(): number;
  /** Called on every status update while a sound is open; `playing` is the native state. */
  onTick(listener: (positionMs: number, finished: boolean, playing: boolean) => void): () => void;
  release(): void;
}
