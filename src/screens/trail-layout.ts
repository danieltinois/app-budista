import type { Lesson } from '@/modules/content/api';
import type { LessonStatus } from '@/modules/progress/api';

export type TrailRow = { lesson: Lesson; status: LessonStatus; current: boolean; x: number; y: number };

const ROW = 112;
const CURRENT_ROW = 200;

/**
 * Places the lessons on a winding trail: alternating left/right, with a taller
 * row for the current lesson (the breathing orb). Returns rows, total height and
 * the SVG path that links the node centers.
 */
export function layoutTrail(lessons: Lesson[], statuses: Record<string, LessonStatus>, width: number) {
  const currentId = lessons.find((l) => statuses[l.id] === 'available')?.id;
  const left = width * 0.28;
  const right = width * 0.69;
  const heights = lessons.map((l) => (l.id === currentId ? CURRENT_ROW : ROW));
  const rows: TrailRow[] = lessons.map((lesson, i) => {
    const top = heights.slice(0, i).reduce((a, b) => a + b, 0);
    return {
      lesson,
      status: statuses[lesson.id] ?? 'locked',
      current: lesson.id === currentId,
      x: i % 2 === 0 ? left : right,
      y: top + heights[i] / 2,
    };
  });
  const height = heights.reduce((a, b) => a + b, 0);
  const length = rows.slice(1).reduce((total, r, i) => total + cubicLength(rows[i], r), 0);
  const path = rows
    .map((r, i) => {
      if (i === 0) return `M ${r.x} ${r.y}`;
      const p = rows[i - 1];
      const mid = (r.y - p.y) / 2;
      return `C ${p.x} ${p.y + mid}, ${r.x} ${r.y - mid}, ${r.x} ${r.y}`;
    })
    .join(' ');
  return { rows, height, path, length, currentId };
}

type Point = { x: number; y: number };

/** Approximate length of the vertical-tangent cubic used between two nodes. */
function cubicLength(p: Point, r: Point): number {
  const mid = (r.y - p.y) / 2;
  const c1 = { x: p.x, y: p.y + mid };
  const c2 = { x: r.x, y: r.y - mid };
  const at = (t: number, a: number, b: number, c: number, d: number) =>
    (1 - t) ** 3 * a + 3 * (1 - t) ** 2 * t * b + 3 * (1 - t) * t ** 2 * c + t ** 3 * d;
  let total = 0;
  let prev = p;
  for (let i = 1; i <= 24; i++) {
    const t = i / 24;
    const point = { x: at(t, p.x, c1.x, c2.x, r.x), y: at(t, p.y, c1.y, c2.y, r.y) };
    total += Math.hypot(point.x - prev.x, point.y - prev.y);
    prev = point;
  }
  return total;
}
