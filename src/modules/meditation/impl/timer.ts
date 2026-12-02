import type { MeditationTimer, TimerSnapshot, TimerStatus } from '@/modules/meditation/api';

export function createTimer(durationSeconds: number): MeditationTimer {
  if (!(durationSeconds > 0)) throw new Error('durationSeconds must be positive');
  const durationMs = durationSeconds * 1000;
  let status: TimerStatus = 'ready';
  let elapsedBeforeRunMs = 0;
  let runningSinceMs = 0;
  let stoppedAtElapsedMs: number | null = null;

  function elapsedMs(nowMs: number): number {
    if (stoppedAtElapsedMs !== null) return stoppedAtElapsedMs;
    const running = status === 'running' ? Math.max(0, nowMs - runningSinceMs) : 0;
    return Math.min(durationMs, elapsedBeforeRunMs + running);
  }

  function settle(nowMs: number): void {
    if (status === 'running' && elapsedMs(nowMs) >= durationMs) {
      status = 'finished';
      stoppedAtElapsedMs = durationMs;
    }
  }

  return {
    start(nowMs) {
      if (status !== 'ready') return;
      status = 'running';
      runningSinceMs = nowMs;
    },
    pause(nowMs) {
      settle(nowMs);
      if (status !== 'running') return;
      elapsedBeforeRunMs = elapsedMs(nowMs);
      status = 'paused';
    },
    resume(nowMs) {
      if (status !== 'paused') return;
      runningSinceMs = nowMs;
      status = 'running';
    },
    stop(nowMs) {
      settle(nowMs);
      if (status === 'finished') return;
      stoppedAtElapsedMs = elapsedMs(nowMs);
      status = 'finished';
    },
    snapshot(nowMs): TimerSnapshot {
      settle(nowMs);
      const elapsed = elapsedMs(nowMs);
      return {
        status,
        durationSeconds,
        elapsedSeconds: Math.floor(elapsed / 1000),
        remainingSeconds: Math.ceil((durationMs - elapsed) / 1000),
      };
    },
  };
}
