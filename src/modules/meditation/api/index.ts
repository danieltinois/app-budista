/** Meditation module API: timer, background sounds and bells. */

export type BackgroundSound = 'silence' | 'rain' | 'fire';

export type SoundOption = { id: BackgroundSound; label: string };

export type TimerStatus = 'ready' | 'running' | 'paused' | 'finished';

export type TimerSnapshot = {
  status: TimerStatus;
  durationSeconds: number;
  elapsedSeconds: number;
  remainingSeconds: number;
};

/**
 * Wall-clock based timer: it keeps the right time even if the JS thread
 * sleeps (app in background), because it only compares timestamps.
 */
export interface MeditationTimer {
  start(nowMs: number): void;
  pause(nowMs: number): void;
  resume(nowMs: number): void;
  /** Ends the session early. */
  stop(nowMs: number): void;
  snapshot(nowMs: number): TimerSnapshot;
}

export type FinishedSession = {
  startedAt: Date;
  plannedSeconds: number;
  elapsedSeconds: number;
  sound: BackgroundSound;
};

/**
 * Plays the bells and the background loop. Implemented on top of expo-audio.
 * Bells and loops play even on silent mode, but only between the first bell
 * and endSession(); outside a session the app follows the silent switch.
 */
export interface MeditationAudio {
  playBell(): void;
  startBackground(sound: BackgroundSound): void;
  stopBackground(): void;
  endSession(): void;
}

export interface MeditationService {
  durationOptionsMinutes(): number[];
  soundOptions(): SoundOption[];
  createTimer(durationSeconds: number): MeditationTimer;
  /**
   * Saves the session. It counts as a practice day when the person sat for at
   * least 30 seconds or reached the end. Returns whether it counted.
   */
  saveSession(session: FinishedSession): Promise<boolean>;
  getLastChoice(): Promise<{ minutes: number; sound: BackgroundSound }>;
}
