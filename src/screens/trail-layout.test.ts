import type { Lesson } from '@/modules/content/api';

import { layoutTrail } from './trail-layout';

const ids = ['u1-l1-dukkha', 'u1-l2-samudaya', 'u1-l3-nirodha', 'u1-l4-magga', 'u1-l5-revisao'];
const lessons = ids.map((id, i) => ({ id, unitId: 'unit-1', order: i + 1 }) as Lesson);

describe('trail layout', () => {
  it('alternates sides and gives the current lesson a taller row', () => {
    const statuses = { 'u1-l1-dukkha': 'completed', 'u1-l2-samudaya': 'completed', 'u1-l3-nirodha': 'available' } as const;
    const { rows, height, path, length, currentId } = layoutTrail(lessons, statuses, 390);
    expect(currentId).toBe('u1-l3-nirodha');
    expect(rows.map((r) => r.x > 195)).toEqual([false, true, false, true, false]);
    expect(rows.map((r) => r.status)).toEqual(['completed', 'completed', 'available', 'locked', 'locked']);
    expect(height).toBe(112 * 4 + 200);
    expect(path.startsWith('M ')).toBe(true);
    expect(path.match(/C /g)).toHaveLength(4);
    // Longer than the straight vertical distance between the first and last node.
    expect(length).toBeGreaterThan(rows[4].y - rows[0].y);
    expect(length).toBeLessThan(2 * height);
  });

  it('has no current lesson once the unit is done', () => {
    const all = Object.fromEntries(lessons.map((l) => [l.id, 'completed' as const]));
    expect(layoutTrail(lessons, all, 390).currentId).toBeUndefined();
  });
});
