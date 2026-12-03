// Pure helpers for the audiobook player.

const HEARD_RATIO = 0.95;

/** Index of the paragraph being read: the last one whose start is at or before the position. */
export function paragraphAt(startsMs: number[], positionMs: number): number {
  let index = 0;
  for (let i = 0; i < startsMs.length; i++) {
    if (startsMs[i] <= positionMs) index = i;
    else break;
  }
  return index;
}

export function clampPosition(positionMs: number, durationMs: number): number {
  return Math.min(Math.max(0, positionMs), Math.max(0, durationMs));
}

/** A chapter counts as heard once 95% of it has played. */
export function isHeard(positionMs: number, durationMs: number): boolean {
  return durationMs > 0 && positionMs >= durationMs * HEARD_RATIO;
}

export function sleepDeadline(nowMs: number, minutes: 15 | 30 | null): number | null {
  return minutes === null ? null : nowMs + minutes * 60_000;
}
