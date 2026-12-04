import { clampPosition, isHeard, paragraphAt, sleepDeadline } from './timing';

describe('player timing', () => {
  it('finds the paragraph being read', () => {
    const starts = [0, 1000, 5000];
    expect(paragraphAt(starts, 999)).toBe(0);
    expect(paragraphAt(starts, 1000)).toBe(1);
    expect(paragraphAt(starts, 99_999)).toBe(2);
    expect(paragraphAt(starts, -5)).toBe(0);
    expect(paragraphAt([], 10)).toBe(0);
  });

  it('clamps positions to the chapter', () => {
    expect(clampPosition(-10, 100)).toBe(0);
    expect(clampPosition(150, 100)).toBe(100);
    expect(clampPosition(40, 100)).toBe(40);
  });

  it('treats 95% as heard', () => {
    expect(isHeard(95, 100)).toBe(true);
    expect(isHeard(94, 100)).toBe(false);
    expect(isHeard(0, 0)).toBe(false);
  });

  it('computes the sleep deadline', () => {
    expect(sleepDeadline(1000, 15)).toBe(901_000);
    expect(sleepDeadline(1000, 30)).toBe(1_801_000);
    expect(sleepDeadline(1000, null)).toBeNull();
  });
});
