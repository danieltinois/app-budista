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
